# Audio and Video

FFmpeg converts audio and video files. Its companion tool FFprobe inspects the streams and container metadata in a media file. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop importer can inspect a file before choosing an output format or estimating how much material the user selected. Probing reads metadata without transcoding the media.

## Install

```sh
npm install @deskmvc/ffmpeg
```

## Usage

Set `inputPath` to a local audio or video file. This example asks FFprobe for JSON output and reads the reported duration.

```ts
import { probe } from "@deskmvc/ffmpeg";

const result = await probe(["-v", "error", "-show_format", "-of", "json", inputPath]);
console.log(JSON.parse(result.stdout).format.duration);
```

Pass a media file path. The result is the duration reported by FFprobe. The plugin uses the packaged binaries when available, then falls back to `ffmpeg` and `ffprobe` on PATH. Pass an executable path as the second argument to use a specific binary.
