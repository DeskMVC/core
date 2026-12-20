# Simple Video Editor

A desktop editor for screen recordings, narrated demos, and tutorials. The timeline stores edit decisions and references to your original media. Video and audio are rendered together only when you export. Imports may create browser-compatible preview copies when necessary.

## Run

From the DeskMVC Core repository with Node.js 26:

```sh
pnpm install
pnpm --filter @deskmvc/simple-video-editor dev
```

You can also choose `simple-video-editor` from `pnpm cli example`.

The FFmpeg plugin requires working FFmpeg and FFprobe executables. The bundled binaries are preferred. If pnpm reports ignored build scripts, approve the scripts for `electron` and `ffmpeg-static` using `pnpm approve-builds`, then run `pnpm rebuild electron ffmpeg-static`. Alternatively, install FFmpeg and FFprobe on PATH. Use an FFmpeg build with H.264, AAC, and the drawtext filter.

## Edit a recording

1. Click **Import** and choose videos, images, or audio files. Video and images are appended to the video track. Audio is placed at the playhead.
2. Play or scrub using the preview controls or drag the timeline ruler. Split at the playhead, select a clip and delete it, or drag clip edges to trim. Drag the center of a video clip to reorder.
3. Select a video clip and change its speed. Click **Freeze** at the playhead to insert a still frame. Drag either edge of a still to adjust its duration.
4. Position the playhead at the start of a freeze frame, type your narration, select a voice, and click **Generate**. On first use, DeskMVC prompts for the OpenAI API key and stores it in the system keychain. The narration text is sent to OpenAI and the resulting AI-generated voice audio is stored locally.
5. Select a narration clip to edit its text or voice. **Regenerate** replaces its audio at the same timeline position. Drag its body to reposition it or edges to trim. Select the corresponding freeze frame and click **Fit narration** to match its duration.
6. Add a text overlay at the playhead. Drag its edges to adjust how long the text appears. Select it to edit the text.
7. Give your project a name and click **Save**. Select a saved project in **Open** to reopen it.
8. Click **Export MP4**, choose an output file, and watch the progress in the status bar. Cancel if necessary. The export is H.264/AAC at 30 fps, with the first clip's resolution and aspect ratio. Other clips are letterboxed to fit. Audio and text are included for the duration of the video track. Extend a freeze frame if narration continues beyond the video.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| Space | Play/pause |
| S | Split at playhead |
| Delete / Backspace | Delete selected clip |
| Left / Right | Move playhead one frame |
| Cmd/Ctrl+Z | Undo |
| Cmd/Ctrl+Shift+Z | Redo |
| Cmd/Ctrl+S | Save |

## Project files

The Workspace plugin stores named project JSON files in `workspace/projects/`, generated narration, frames, preview copies and thumbnails in `workspace/assets/`, and temporary render files in job-specific folders that are removed after export.

Project files keep absolute paths to the source media. Keep the source files in their original locations and back up the workspace when moving an editor project. Saving with an existing name updates that project. Saving with a different name creates another project.

## Architecture

- `app/models/timeline.ts` defines the non-destructive timeline and editing operations.
- `app/models/editor.ts` handles import, assets, project storage, OpenAI speech generation, and FFmpeg export.
- `app/controllers/index/index.controller.ts` handles file pickers and JSON actions.
- `app/controllers/index/index.tsx` renders the native browser media preview, independent tracks, editing controls, narration, and progress.

## Verify

```sh
pnpm --filter @deskmvc/simple-video-editor build
node --experimental-import-meta-resolve --experimental-test-module-mocks --test tests/simple-video-editor.test.mjs tests/ffmpeg.test.mjs
```

The tests generate real video and audio, exercise the editing and persistence workflow, export an MP4, probe its codecs and duration, and decode all video and audio to verify playback. Automated narration tests mock the hosted OpenAI response with valid MP3 data. To test live narration, launch the example and generate narration with a valid OpenAI key.
