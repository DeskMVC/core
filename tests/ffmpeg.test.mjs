import assert from "node:assert/strict";
import { test, before, after } from "node:test";
import { mkdtemp, rm, writeFile, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { metadata, transcode, processMedia, extractFrame, thumbnail, waveform, trim, changeSpeed, concatenate, mixAudio, tempoFilter, textOverlay } from "../packages/plugins/ffmpeg/src/index.ts";

let directory;
let source;
let audio;
before(async () => {
  directory = await mkdtemp(join(tmpdir(), "deskmvc-ffmpeg-"));
  source = join(directory, "source.mp4");
  audio = join(directory, "audio.wav");
  await processMedia(["-f", "lavfi", "-i", "testsrc2=size=320x180:rate=30", "-f", "lavfi", "-i", "sine=frequency=440:sample_rate=48000", "-t", "2", "-c:v", "libx264", "-c:a", "aac", source]);
  await processMedia(["-f", "lavfi", "-i", "sine=frequency=660:sample_rate=48000", "-t", "1", audio]);
});
after(async () => { if (directory) await rm(directory, { recursive: true, force: true }); });

test("probe reports actual media streams and duration", async () => {
  assert.match((await transcode(["-version"])).stdout, /ffmpeg version/);
  const info = await metadata(source);
  assert.equal(Number(info.format.duration), 2);
  assert.equal(info.streams.find(s => s.codec_type === "video").width, 320);
  assert.ok(info.streams.some(s => s.codec_type === "audio"));
});

test("extracts a frame and a resized thumbnail", async () => {
  const frame = join(directory, "frame.png");
  const thumb = join(directory, "thumbnail.jpg");
  await extractFrame(source, 1, frame);
  await thumbnail(source, thumb);
  assert.equal((await metadata(frame)).streams[0].width, 320);
  assert.equal((await metadata(thumb)).streams[0].width, 240);
});

test("generates normalized audio peaks", async () => {
  const peaks = await waveform(audio, 24);
  assert.equal(peaks.length, 24);
  assert.ok(peaks.every(p => p > 0 && p <= 1));
  await assert.rejects(waveform(audio, 0), /Invalid waveform size/);
});

test("trims and changes playback speed", async () => {
  const output = join(directory, "trim.mp4");
  const fast = join(directory, "fast.mp4");
  await trim(source, output, 0.5, 1);
  await changeSpeed(source, fast, 2);
  assert.ok(Math.abs(Number((await metadata(output)).format.duration) - 1) < 0.1);
  assert.ok(Math.abs(Number((await metadata(fast)).format.duration) - 1) < 0.2);
  assert.equal(tempoFilter(4), "atempo=2,atempo=2");
  assert.equal(tempoFilter(0.25), "atempo=0.5,atempo=0.5");
  assert.throws(() => tempoFilter(0), /Invalid playback speed/);
  const fastAudio = join(directory, "fast.wav");
  await changeSpeed(audio, fastAudio, 2);
  assert.ok(Math.abs(Number((await metadata(fastAudio)).format.duration) - 0.5) < 0.1);
});

test("concatenates and mixes media", async () => {
  const joined = join(directory, "joined.mp4");
  const mixed = join(directory, "mixed.wav");
  await concatenate([source, source], joined);
  await mixAudio([{ path: audio }, { path: audio, delay: 0.5 }], mixed);
  assert.ok(Math.abs(Number((await metadata(joined)).format.duration) - 4) < 0.1);
  assert.ok(Math.abs(Number((await metadata(mixed)).format.duration) - 1.5) < 0.1);
  await assert.rejects(concatenate([], joined));
  assert.throws(() => mixAudio([], mixed));
  const audioJoined = join(directory, "audio-joined.wav");
  await concatenate([audio, audio], audioJoined);
  assert.equal(Number((await metadata(audioJoined)).format.duration), 2);
  await assert.rejects(concatenate([audio, source], joined), /matching video and audio/);
  const silent = join(directory, "silent.mp4");
  const fastSilent = join(directory, "fast-silent.mp4");
  const silentJoined = join(directory, "silent-joined.mp4");
  await processMedia(["-i", source, "-an", "-c:v", "copy", silent]);
  await changeSpeed(silent, fastSilent, 2);
  await concatenate([silent, silent], silentJoined);
  assert.equal((await metadata(silentJoined)).streams.length, 1);
  assert.ok(Math.abs(Number((await metadata(silentJoined)).format.duration) - 4) < 0.1);
});

test("renders a literal text overlay and reports progress", async () => {
  const caption = join(directory, "caption's [text].txt");
  await writeFile(caption, "A caption: 100% complete");
  const output = join(directory, "overlay.mp4");
  const progress = [];
  await processMedia(["-i", source, "-vf", textOverlay(caption, 0.5, 1.5), "-c:a", "copy", output], {
    duration: 2, onProgress: value => progress.push(value),
  });
  assert.ok((await stat(output)).size > 0);
  assert.equal(progress.at(-1), 1);
  assert.ok(progress.length > 1);
  assert.ok(progress.every(value => value >= 0 && value <= 1));
});

test("cancels a running process", async () => {
  const abort = new AbortController();
  const running = processMedia(["-re", "-f", "lavfi", "-i", "testsrc2=size=320x180:rate=30", "-t", "30", "-f", "null", "-"], { signal: abort.signal });
  setTimeout(() => abort.abort(), 100);
  await assert.rejects(running, error => error.isCanceled === true);
});
