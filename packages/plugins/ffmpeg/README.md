# Audio and Video

FFmpeg decodes, filters, and encodes audio and video files. FFprobe reads the streams and container information from those files. The DeskMVC plugin exposes both command-line tools and typed, reusable media operations for main-process models.

## Why use it

A screen-recording tool can inspect an imported recording, extract thumbnails, display audio peaks on a timeline, and render a final MP4. A batch processor can trim or transcode a folder of recordings and report progress while processing. FFmpeg runs locally and may use substantial CPU, memory, and disk space during encoding. Use an asynchronous controller action or a main-process job to keep the desktop responsive.

## Install

```sh
npm install @deskmvc/ffmpeg
```

The plugin uses the platform binaries from `ffmpeg-static` and `ffprobe-static` when available. Otherwise it finds `ffmpeg` and `ffprobe` on PATH. If your package manager blocks dependency installation scripts, install FFmpeg and FFprobe on PATH or enable the `ffmpeg-static` install script and rebuild it. The commands below require an FFmpeg build with H.264 and AAC encoders, and text overlays require the `drawtext` filter and a usable system font.

## Usage

This model inspects a local recording, generates a 240-pixel-wide thumbnail and selects a five-second excerpt. Pass absolute file paths chosen by the user.

```ts
import { metadata, thumbnail, waveform, trim } from "@deskmvc/ffmpeg";

export async function prepareExcerpt(
  inputPath: string,
  thumbnailPath: string,
  outputPath: string,
  signal: AbortSignal,
) {
  const info = await metadata(inputPath);
  const duration = Number(info.format.duration);
  if (duration < 5) throw new Error("Choose a recording at least five seconds long.");

  await thumbnail(inputPath, thumbnailPath, 1);
  const peaks = info.streams.some(stream => stream.codec_type === "audio")
    ? await waveform(inputPath, 120)
    : [];

  await trim(inputPath, outputPath, 0, 5, {
    signal,
    onProgress: fraction => console.log(Math.round(fraction * 100)),
  });

  return { duration, peaks };
}
```

The output is a five-second media file, a JPEG thumbnail if the supplied thumbnail path ends in `.jpg`, and an array of normalized audio peaks between zero and one. The original media remains available for future edits. Use unique output paths because the processing helpers overwrite their destination files.

## Media operations

| Export | Operation |
| --- | --- |
| `metadata(input)` | FFprobe JSON containing media format, duration and streams |
| `extractFrame(input, seconds, output, width?)` | Save a single decoded frame, optionally resized |
| `thumbnail(input, output, seconds?)` | Generate a 240-pixel-wide image |
| `waveform(input, bins?)` | Read mono audio samples and return normalized peak amplitudes |
| `trim(input, output, start, duration, options?)` | Encode an excerpt using seconds |
| `changeSpeed(input, output, speed, options?)` | Adjust video timestamps and audio tempo |
| `tempoFilter(speed)` | Build an FFmpeg audio tempo filter chain for a positive rate |
| `concatenate(inputs, output, options?)` | Join audio-only, video-only or audio/video inputs with matching stream layouts and compatible video dimensions |
| `mixAudio(inputs, output, options?)` | Mix audio inputs with optional delays in seconds |
| `textOverlay(textFile, start?, end?)` | Generate a timed drawtext filter using a UTF-8 text file |
| `processMedia(args, options?)` | Run an arbitrary encoding or filtering command with progress and cancellation |
| `transcode(args, executable?)` | Run raw FFmpeg arguments using the existing Execa interface |
| `probe(args, executable?)` | Run raw FFprobe arguments using the existing Execa interface |

Media operations use output extensions to select containers and codecs unless explicit FFmpeg arguments are provided. Normalize inputs to a common resolution and stream layout before concatenation. The waveform helper decodes audio at 8 kHz, with a bounded 256 MiB output buffer.

### Encoding, progress and cancellation

Use `processMedia` for custom encoding jobs. Pass the expected output duration in seconds for fractional progress updates. Progress reaches one after successful completion. The promise rejects on a failed or cancelled process.

```ts
import { processMedia, textOverlay } from "@deskmvc/ffmpeg";

const abort = new AbortController();
const render = processMedia([
  "-i", inputPath,
  "-vf", textOverlay(captionTextFile, 0, 5),
  "-c:v", "libx264",
  "-pix_fmt", "yuv420p",
  "-c:a", "aac",
  "-movflags", "+faststart",
  outputPath,
], {
  duration: 10,
  signal: abort.signal,
  onProgress: fraction => console.log(fraction),
});

// Call abort.abort() from a cancellation action while render is running.
await render;
```

Each argument is passed directly to FFmpeg without a shell. Write text overlays into text files so punctuation and percent signs are treated as literal text. For complex jobs, create a temporary output and move it to its final destination after the promise resolves. Remove partial output after errors or cancellation.

See [FFmpeg documentation](https://ffmpeg.org/documentation.html) for filter graphs and codecs. The [Simple Video Editor](../../../examples/simple-video-editor) example uses these operations for timeline-based rendering.

## Tests

From the Core repository, run:

```sh
node --test tests/ffmpeg.test.mjs
```

The integration suite generates actual audio and video files and verifies metadata, thumbnails, waveforms, trimming, speed, mixing, concatenation, text overlays, progress, and cancellation.
