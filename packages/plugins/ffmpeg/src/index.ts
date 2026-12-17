import { existsSync } from "node:fs";
import { execa } from "execa";
import ffmpegPath from "ffmpeg-static";
import ffprobe from "ffprobe-static";

export function transcode(
  args: string[],
  executable = ffmpegPath && existsSync(ffmpegPath) ? ffmpegPath : "ffmpeg",
) {
  return execa(executable, args);
}

export function probe(
  args: string[],
  executable = ffprobe.path && existsSync(ffprobe.path) ? ffprobe.path : "ffprobe",
) {
  return execa(executable, args);
}
