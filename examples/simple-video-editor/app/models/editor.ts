import { randomUUID, createHash } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { basename, dirname, extname, isAbsolute, join, resolve } from "node:path";
import { copyFile, rename, rm, stat } from "node:fs/promises";
import { createWorkspace } from "@deskmvc/workspace";
import { resolveWorkspaceRoot } from "@deskmvc/workspace/settings";
import { connect } from "@deskmvc/openai";
import { metadata, extractFrame, thumbnail, waveform, processMedia, tempoFilter, textOverlay } from "@deskmvc/ffmpeg";
import { duration, emptyProject, type Asset, type Project } from "./timeline.ts";
import config from "../../app.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const workspace = () => createWorkspace(resolveWorkspaceRoot(root, config.settings.workspace));
const voices = ["alloy", "ash", "ballad", "coral", "echo", "fable", "nova", "onyx", "sage", "shimmer", "verse"] as const;
type Voice = typeof voices[number];

async function assetPath(extension: string) {
  const ws = await workspace();
  await ws.mkdir("assets", { recursive: true });
  const relative = `assets/${randomUUID()}.${extension}`;
  return { ws, relative, path: await ws.resolveFilePath(relative) };
}

export async function importMedia(path: string): Promise<Asset> {
  if (typeof path !== "string" || !isAbsolute(path)) throw new Error("Choose a local media file.");
  const info = await metadata(path);
  const videoStream = info.streams.find(s => s.codec_type === "video" && !s.disposition?.attached_pic);
  const video = Boolean(videoStream);
  const audio = info.streams.some(s => s.codec_type === "audio");
  const image = video && /\.(png|jpe?g|webp|bmp|gif)$/i.test(extname(path)) && !audio;
  const length = image ? 3 : Number(info.format.duration);
  if ((!video && !audio) || !Number.isFinite(length) || length <= 0) throw new Error("Unsupported media.");
  const asset: Asset = { id: randomUUID(), path, url: pathToFileURL(path).href, name: basename(path),
    kind: image ? "image" : video ? "video" : "audio", duration: length, audio };
  if (videoStream?.width && videoStream.height) { asset.width = videoStream.width; asset.height = videoStream.height; }
  if (video) {
    const target = await assetPath("jpg");
    await thumbnail(path, target.path);
    asset.thumbnail = pathToFileURL(target.path).href;
  }
  if (audio) asset.waveform = await waveform(path);
  // Browser playback supports common web codecs. Create a separate preview
  // file for other formats while keeping the original as the export source.
  if (asset.kind === "video" && (!/\.(mp4|mov|webm)$/i.test(path) ||
    !["h264", "vp8", "vp9", "av1"].includes(videoStream?.codec_name ?? "") ||
    (audio && !info.streams.some(s => s.codec_type === "audio" && ["aac", "opus", "vorbis", "mp3"].includes(s.codec_name ?? ""))))) {
    const preview = await assetPath("mp4");
    await processMedia(["-i", path, "-map", "0:v:0", "-map", "0:a:0?", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2",
      "-c:v", "libx264", "-preset", "fast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-movflags", "+faststart", preview.path]);
    asset.url = pathToFileURL(preview.path).href;
  } else if (asset.kind === "audio" && !/\.(mp3|wav|m4a|aac|ogg|flac)$/i.test(path)) {
    const preview = await assetPath("mp3");
    await processMedia(["-i", path, "-vn", "-c:a", "libmp3lame", preview.path]);
    asset.url = pathToFileURL(preview.path).href;
  }
  return asset;
}

export async function freeze(path: string, time: number) {
  if (typeof path !== "string" || !isAbsolute(path) || !Number.isFinite(time) || time < 0) throw new Error("Invalid frame.");
  const target = await assetPath("png");
  await extractFrame(path, time, target.path);
  return { ...await importMedia(target.path), name: "Freeze frame" };
}

export async function narrate(text: string, voice: Voice) {
  if (typeof text !== "string" || !text.trim() || text.length > 4096 || !voices.includes(voice)) throw new Error("Enter narration and select a voice.");
  const client = await connect();
  const response = await client.audio.speech.create({ model: "gpt-4o-mini-tts", voice, input: text, response_format: "mp3" });
  const target = await assetPath("mp3");
  await target.ws.writeFile(target.relative, new Uint8Array(await response.arrayBuffer()));
  return importMedia(target.path);
}

export function validateProject(project: Project) {
  if (!project || typeof project.name !== "string" || !project.name.trim() || !Array.isArray(project.video) || !Array.isArray(project.audio) || !Array.isArray(project.overlays)) throw new Error("Invalid project.");
  const ids = new Set<string>();
  for (const item of [...project.video, ...project.audio, ...project.overlays]) {
    if (!item || typeof item.id !== "string" || !item.id || ids.has(item.id)) throw new Error("Invalid or duplicate clip ID.");
    ids.add(item.id);
  }
  if (project.video.some(c => !["video", "image"].includes(c.asset?.kind)) || project.audio.some(c => c.asset?.kind !== "audio")) throw new Error("Media is on the wrong track.");
  for (const clip of [...project.video, ...project.audio]) {
    if (!clip.asset || typeof clip.asset.path !== "string" || !isAbsolute(clip.asset.path) ||
      ![clip.start, clip.duration, clip.speed, clip.asset.duration].every(Number.isFinite) ||
      clip.start < 0 || clip.asset.duration <= 0 || clip.duration <= 0 || clip.speed < 0.25 || clip.speed > 4 ||
      (clip.asset.kind !== "image" && clip.start + clip.duration * clip.speed > clip.asset.duration + 0.05)) throw new Error("Invalid clip.");
  }
  for (const item of [...project.audio, ...project.overlays]) {
    if (!Number.isFinite(item.position) || item.position < 0 || !Number.isFinite(item.duration) || item.duration <= 0) throw new Error("Invalid timeline position.");
  }
  for (const item of project.overlays) if (typeof item.text !== "string") throw new Error("Invalid overlay.");
  return project;
}

export async function saveProject(project: Project) {
  validateProject(project);
  const ws = await workspace();
  await ws.mkdir("projects", { recursive: true });
  const temporary = `project-${randomUUID()}.tmp`;
  const filename = projectFile(project.name);
  try {
    await ws.writeFile(temporary, JSON.stringify(project, null, 2));
    await ws.rename(temporary, filename);
    await ws.writeFile("last-project.txt", project.name);
  } finally { await ws.rm(temporary, { force: true }); }
}
function projectFile(name: string) {
  return `projects/${createHash("sha256").update(name).digest("hex")}.json`;
}

export async function listProjects(): Promise<string[]> {
  const ws = await workspace();
  await ws.mkdir("projects", { recursive: true });
  const names = [];
  for (const file of await ws.readdir("projects")) {
    if (/^[a-f0-9]{64}\.json$/.test(file)) {
      names.push(validateProject(JSON.parse(await ws.readText(`projects/${file}`))).name);
    }
  }
  return names.sort();
}

export async function openProject(name?: string): Promise<Project> {
  const ws = await workspace();
  try {
    const selected = name ?? await ws.readText("last-project.txt");
    return validateProject(JSON.parse(await ws.readText(projectFile(selected))));
  }
  catch (error) {
    if (name === undefined && (error as NodeJS.ErrnoException).code === "ENOENT") return emptyProject();
    throw error;
  }
}

let job: { progress: number; status: string; error?: string; output?: string; abort: AbortController } | undefined;
export function exportStatus() {
  return job && { progress: job.progress, status: job.status, error: job.error ?? null, output: job.output ?? null };
}
export function cancelExport() { job?.abort.abort(); }

export async function renderProject(project: Project, output: string, signal?: AbortSignal, report = (_fraction: number) => {}) {
  validateProject(project);
  const length = duration(project);
  if (!length) throw new Error("Add video before exporting.");
  if (!isAbsolute(output) || extname(output).toLowerCase() !== ".mp4") throw new Error("Choose an MP4 output path.");
  const existing = await stat(output).catch(error => { if (error.code === "ENOENT") return undefined; throw error; });
  for (const clip of [...project.video, ...project.audio]) {
    if (resolve(clip.asset.path) === resolve(output)) throw new Error("Choose an output different from the source media.");
    if (existing) {
      const source = await stat(clip.asset.path);
      if (source.dev === existing.dev && source.ino === existing.ino) throw new Error("Choose an output different from the source media.");
    }
  }
  signal?.throwIfAborted();
  const first = (await metadata(project.video[0].asset.path)).streams.find(s => s.codec_type === "video");
  const width = Math.max(2, Math.ceil((first?.width ?? 1280) / 2) * 2);
  const height = Math.max(2, Math.ceil((first?.height ?? 720) / 2) * 2);
  const ws = await workspace();
  const folder = `render-${randomUUID()}`;
  await ws.mkdir(folder);
  const path = (file: string) => ws.resolveFilePath(`${folder}/${file}`);
  try {
    const segments: string[] = [];
    for (const [index, clip] of project.video.entries()) {
      const target = await path(`segment-${index}.mp4`);
      const still = clip.asset.kind === "image";
      const args = still ? ["-loop", "1", "-framerate", "30", "-i", clip.asset.path] : ["-ss", String(clip.start), "-i", clip.asset.path];
      if (!clip.asset.audio) args.push("-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo");
      const video = `scale=${width}:${height}:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,setsar=1,setpts=PTS/${still ? 1 : clip.speed},fps=30`;
      await processMedia([...args, "-map", "0:v:0", "-map", clip.asset.audio ? "0:a:0" : "1:a:0",
        "-vf", video, "-af", clip.asset.audio ? `${tempoFilter(clip.speed)},apad` : "anull",
        "-t", String(clip.duration), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-ar", "48000", "-ac", "2", target],
      { signal, duration: clip.duration, onProgress: f => report(0.7 * (index + f) / project.video.length) });
      segments.push(target);
    }
    const list = await path("concat.txt");
    await ws.writeFile(`${folder}/concat.txt`, segments.map((_, i) => `file 'segment-${i}.mp4'`).join("\n"));
    const args = ["-f", "concat", "-safe", "1", "-i", list];
    const activeAudio = project.audio.filter(clip => clip.position < length);
    for (const clip of activeAudio) args.push("-ss", String(clip.start), "-i", clip.asset.path);
    const filters: string[] = [];
    if (activeAudio.length) {
      activeAudio.forEach((clip, index) => filters.push(`[${index + 1}:a]${tempoFilter(clip.speed)},atrim=duration=${clip.duration},asetpts=PTS-STARTPTS,adelay=${Math.round(clip.position * 1000)}:all=1[a${index}]`));
      filters.push(`[0:a]${activeAudio.map((_, i) => `[a${i}]`).join("")}amix=inputs=${activeAudio.length + 1}:duration=first:normalize=0,alimiter=limit=0.95[a]`);
    }
    if (project.overlays.length) {
      const overlays: string[] = [];
      for (const [index, overlay] of project.overlays.entries()) {
        const filename = `text-${index}.txt`;
        await ws.writeFile(`${folder}/${filename}`, overlay.text);
        overlays.push(textOverlay(await path(filename), overlay.position, overlay.position + overlay.duration));
      }
      filters.push(`[0:v]${overlays.join(",")}[v]`);
    }
    if (filters.length) args.push("-filter_complex", filters.join(";"));
    const temporary = await path("output.mp4");
    await processMedia([...args, "-map", project.overlays.length ? "[v]" : "0:v", "-map", activeAudio.length ? "[a]" : "0:a",
      "-t", String(length), "-c:v", project.overlays.length ? "libx264" : "copy", "-c:a", "aac", "-movflags", "+faststart", temporary],
    { signal, duration: length, onProgress: f => report(0.7 + f * 0.29) });
    // Copy only a successfully encoded file to the destination.
    signal?.throwIfAborted();
    const destination = join(dirname(output), `.${randomUUID()}.mp4.tmp`);
    try {
      await copyFile(temporary, destination);
      signal?.throwIfAborted();
      await rename(destination, output);
    } finally {
      await rm(destination, { force: true });
    }
    report(1);
  } finally { await ws.rm(folder, { recursive: true, force: true }); }
}

export function startExport(project: Project, output: string) {
  if (job?.status === "Rendering") throw new Error("Export already running.");
  const current = { progress: 0, status: "Rendering", abort: new AbortController(), output, error: undefined as string | undefined };
  job = current;
  void renderProject(project, output, current.abort.signal, fraction => { current.progress = fraction; })
    .then(() => { current.status = "Complete"; })
    .catch(error => { current.status = current.abort.signal.aborted ? "Cancelled" : "Failed"; current.error = String(error.message ?? error); });
}
