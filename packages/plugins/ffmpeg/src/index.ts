import { existsSync } from "node:fs";
import { execa } from "execa";
import ffmpegPath from "ffmpeg-static";
import ffprobe from "ffprobe-static";

function ffmpegExecutable() {
  return ffmpegPath && existsSync(ffmpegPath) ? ffmpegPath : "ffmpeg";
}

export function transcode(
  args: string[],
  executable = ffmpegExecutable(),
) {
  return execa(executable, args);
}

export function probe(
  args: string[],
  executable = ffprobe.path && existsSync(ffprobe.path) ? ffprobe.path : "ffprobe",
) {
  return execa(executable, args);
}

export type ProcessingOptions = {
  signal?: AbortSignal;
  duration?: number;
  onProgress?: (fraction: number) => void;
  executable?: string;
};

export type MediaMetadata = {
  format: { duration?: string };
  streams: { codec_type: string; width?: number; height?: number; duration?: string; disposition?: { attached_pic?: number }; codec_name?: string }[];
};

export async function metadata(input: string): Promise<MediaMetadata> {
  const result = await probe(["-v", "error", "-show_format", "-show_streams", "-of", "json", input]);
  return JSON.parse(result.stdout);
}

/** Run an FFmpeg command with machine-readable progress and abort support. */
export async function processMedia(args: string[], options: ProcessingOptions = {}) {
  const executable = options.executable ?? ffmpegExecutable();
  const child = execa(executable, ["-hide_banner", "-nostdin", "-y", "-progress", "pipe:1", "-nostats", ...args], {
    cancelSignal: options.signal,
  });
  let pending = "";
  child.stdout?.on("data", chunk => {
    pending += String(chunk);
    const lines = pending.split(/\r?\n/);
    pending = lines.pop() ?? "";
    for (const line of lines) {
      if (line.startsWith("out_time_us=") && options.duration) {
        const fraction = Number(line.slice(12)) / 1e6 / options.duration;
        if (Number.isFinite(fraction)) options.onProgress?.(Math.max(0, Math.min(1, fraction)));
      }
    }
  });
  await child;
  options.onProgress?.(1);
}

export function extractFrame(input: string, seconds: number, output: string, width?: number) {
  return processMedia(["-ss", String(seconds), "-i", input, "-frames:v", "1",
    ...(width ? ["-vf", `scale=${width}:-2`] : []), output]);
}

export function thumbnail(input: string, output: string, seconds = 0) {
  return extractFrame(input, seconds, output, 240);
}

export async function waveform(input: string, bins = 120): Promise<number[]> {
  if (!Number.isInteger(bins) || bins < 1 || bins > 10000) throw new Error("Invalid waveform size.");
  const executable = ffmpegExecutable();
  const { stdout } = await execa(executable, ["-v", "error", "-i", input, "-vn", "-ac", "1",
    "-ar", "8000", "-f", "s16le", "pipe:1"], { encoding: "buffer", maxBuffer: 256 * 1024 * 1024 });
  const samples = Buffer.from(stdout);
  const count = Math.floor(samples.length / 2);
  const peaks = Array<number>(bins).fill(0);
  for (let i = 0; i < count; i++) {
    const index = Math.floor(i * bins / count);
    peaks[index] = Math.max(peaks[index], Math.abs(samples.readInt16LE(i * 2)) / 32768);
  }
  return peaks;
}

export function trim(input: string, output: string, start: number, duration: number, options?: ProcessingOptions) {
  return processMedia(["-ss", String(start), "-i", input, "-t", String(duration), output], { duration, ...options });
}

/** FFmpeg audio tempo filters for any finite positive playback rate. */
export function tempoFilter(speed: number) {
  if (!Number.isFinite(speed) || speed <= 0) throw new Error("Invalid playback speed.");
  const factors: number[] = [];
  while (speed > 2) { factors.push(2); speed /= 2; }
  while (speed < 0.5) { factors.push(0.5); speed *= 2; }
  return [...factors, speed].map(factor => `atempo=${factor}`).join(",");
}

export async function changeSpeed(input: string, output: string, speed: number, options?: ProcessingOptions) {
  const tempo = tempoFilter(speed);
  const { streams } = await metadata(input);
  return processMedia(["-i", input,
    ...(streams.some(s => s.codec_type === "video") ? ["-vf", `setpts=PTS/${speed}`] : []),
    ...(streams.some(s => s.codec_type === "audio") ? ["-af", tempo] : []), output], options);
}

/** Concatenate media with matching stream layouts and video dimensions. */
export async function concatenate(inputs: string[], output: string, options?: ProcessingOptions) {
  if (!inputs.length) throw new Error("Provide media to concatenate.");
  const sources = await Promise.all(inputs.map(metadata));
  const hasVideo = sources[0].streams.some(s => s.codec_type === "video");
  const hasAudio = sources[0].streams.some(s => s.codec_type === "audio");
  if (!hasVideo && !hasAudio) throw new Error("No media streams found.");
  if (sources.some(source => source.streams.some(s => s.codec_type === "video") !== hasVideo ||
    source.streams.some(s => s.codec_type === "audio") !== hasAudio)) {
    throw new Error("Media must have matching video and audio streams.");
  }
  const labels = inputs.map((_, i) => (hasVideo ? `[${i}:v:0]` : "") + (hasAudio ? `[${i}:a:0]` : "")).join("");
  return processMedia([...inputs.flatMap(input => ["-i", input]),
    "-filter_complex", `${labels}concat=n=${inputs.length}:v=${Number(hasVideo)}:a=${Number(hasAudio)}${hasVideo ? "[v]" : ""}${hasAudio ? "[a]" : ""}`,
    ...(hasVideo ? ["-map", "[v]"] : []), ...(hasAudio ? ["-map", "[a]"] : []), output], options);
}

export function mixAudio(inputs: { path: string; delay?: number }[], output: string, options?: ProcessingOptions) {
  if (!inputs.length) throw new Error("Provide audio to mix.");
  return processMedia([...inputs.flatMap(input => ["-i", input.path]),
    "-filter_complex", inputs.map((input, i) => `[${i}:a]adelay=${Math.round((input.delay ?? 0) * 1000)}:all=1[a${i}]`).join(";") +
      ";" + inputs.map((_, i) => `[a${i}]`).join("") + `amix=inputs=${inputs.length}:duration=longest:normalize=0[a]`,
    "-map", "[a]", output], options);
}

/** Escape a literal for FFmpeg's filter option and filter graph parsers. */
export function textOverlay(textFile: string, start = 0, end = 1e9) {
  const escaped = textFile.replace(/([\\':])/g, "\\$1").replace(/([\\',;\[\]])/g, "\\$1");
  return `drawtext=textfile=${escaped}:expansion=none:fontsize=h/20:fontcolor=white:box=1:boxcolor=black@0.65:x=(w-tw)/2:y=h-th-h/15:enable='between(t,${start},${end})'`;
}
