import { requestJson } from "@deskmvc/mvc";
import { Theme } from "@deskmvc/ui";
import { useEffect, useRef, useState, type PointerEvent, type CSSProperties } from "react";
import { duration, emptyProject, locate, split, insertFreeze, fitNarration, changeClipSpeed, putNarration, reorderClip, moveTimelineItem, resizeTimelineItem, type Asset, type AudioClip, type Clip, type TimelineItem, type Track, type Project } from "../../models/timeline.ts";

const id = () => crypto.randomUUID();
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
function format(time: number) {
  const rounded = Math.round(time * 10) / 10;
  return `${Math.floor(rounded / 60).toString().padStart(2, "0")}:${(rounded % 60).toFixed(1).padStart(4, "0")}`;
}
const voices = ["alloy", "ash", "ballad", "coral", "echo", "fable", "nova", "onyx", "sage", "shimmer", "verse"];
type ExportStatus = { status: string; progress: number; error?: string; output?: string };
type Selection = { track: Track; id: string };

function mediaSync(element: HTMLMediaElement, time: number, speed: number, playing: boolean) {
  element.playbackRate = speed;
  if (Math.abs(element.currentTime - time) > (playing ? 0.25 : 0.02)) element.currentTime = time;
  if (playing && element.paused) void element.play().catch(() => {});
  else if (!playing && !element.paused) element.pause();
}

function AudioPreview({ clip, time, playing }: { clip: AudioClip; time: number; playing: boolean }) {
  const ref = useRef<HTMLAudioElement>(null);
  const active = time >= clip.position && time < clip.position + clip.duration;
  useEffect(() => {
    if (ref.current) mediaSync(ref.current, clamp(clip.start + (time - clip.position) * clip.speed, clip.start, clip.asset.duration), clip.speed, active && playing);
  }, [clip, time, playing, active]);
  return <audio ref={ref} src={clip.asset.url} preload="auto" />;
}

function Waveform({ clip }: { clip: Clip }) {
  const peaks = clip.asset.waveform;
  if (!peaks?.length) return null;
  const start = Math.floor(clip.start / clip.asset.duration * peaks.length);
  const end = Math.ceil((clip.start + clip.duration * clip.speed) / clip.asset.duration * peaks.length);
  return <div className="waveform" aria-hidden="true">{peaks.slice(start, end).map((peak, index) => <i key={index} style={{ height: `${Math.max(4, peak * 100)}%` }} />)}</div>;
}

export default function Editor({ initial, projects }: { initial: Project; projects: string[] }) {
  const [savedNames, setSavedNames] = useState(projects);
  const [project, setProject] = useState(initial);
  const [past, setPast] = useState<Project[]>([]);
  const [future, setFuture] = useState<Project[]>([]);
  const [selection, setSelection] = useState<Selection>();
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [zoom, setZoom] = useState(70);
  const [text, setText] = useState("");
  const [voice, setVoice] = useState("coral");
  const [overlayText, setOverlayText] = useState("");
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<ExportStatus | null>(null);
  const [saved, setSaved] = useState(initial);
  const videoRef = useRef<HTMLVideoElement>(null);
  const length = duration(project);
  const firstAsset = project.video[0]?.asset;
  const aspect = (firstAsset?.width ?? 1280) / (firstAsset?.height ?? 720);
  const timelineLength = Math.max(10, length, ...project.audio.map(c => c.position + c.duration), ...project.overlays.map(c => c.position + c.duration));
  const current = locate(project, time);
  const selectedVideo = selection?.track === "video" ? project.video.find(c => c.id === selection.id) : undefined;
  const selectedAudio = selection?.track === "audio" ? project.audio.find(c => c.id === selection.id) : undefined;
  const selectedOverlay = selection?.track === "overlays" ? project.overlays.find(c => c.id === selection.id) : undefined;
  const overlay = project.overlays.filter(c => time >= c.position && time < c.position + c.duration);

  function commit(next: Project) {
    if (next === project) return;
    setPast(items => [...items, project]);
    setFuture([]);
    setProject(next);
    setPlaying(false);
    setTime(value => Math.min(value, duration(next)));
  }
  function undo() {
    if (!past.length) return;
    const previous = past[past.length - 1];
    setFuture(items => [project, ...items]);
    setProject(previous);
    setTime(value => Math.min(value, duration(previous)));
    setPast(items => items.slice(0, -1));
    setPlaying(false);
  }
  function redo() {
    if (!future.length) return;
    setPast(items => [...items, project]);
    setProject(future[0]);
    setTime(value => Math.min(value, duration(future[0])));
    setFuture(items => items.slice(1));
    setPlaying(false);
  }
  function select(track: Selection["track"], clipId: string) {
    setSelection({ track, id: clipId });
    if (track === "audio") {
      const clip = project.audio.find(c => c.id === clipId);
      setText(clip?.text ?? "");
      setVoice(clip?.voice ?? "coral");
    }
    if (track === "overlays") setOverlayText(project.overlays.find(c => c.id === clipId)?.text ?? "");
  }
  function seek(value: number) { setTime(clamp(value, 0, length)); }
  function toggle() {
    if (!length) return;
    if (time >= length) setTime(0);
    setPlaying(value => !value);
  }
  useEffect(() => {
    if (!playing) return;
    let frame: number;
    let previous = performance.now();
    function tick(now: number) {
      const elapsed = (now - previous) / 1000;
      previous = now;
      setTime(value => Math.min(length, value + elapsed));
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, length]);
  useEffect(() => { if (time >= length) setPlaying(false); }, [time, length]);
  useEffect(() => {
    const element = videoRef.current;
    if (!element || !current) return;
    const sync = () => mediaSync(element, clamp(current.clip.start + (time - current.position) * current.clip.speed, current.clip.start, current.clip.asset.duration), current.clip.speed, playing);
    if (element.readyState) sync();
    else element.addEventListener("loadedmetadata", sync, { once: true });
    return () => element.removeEventListener("loadedmetadata", sync);
  }, [current?.clip, current?.position, time, playing]);
  useEffect(() => {
    if (project === saved) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = true; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [project, saved]);

  async function action(label: string, callback: () => Promise<void>) {
    if (busy) return;
    setBusy(label);
    setMessage("");
    setPlaying(false);
    try { await callback(); } catch (error) { setMessage(error instanceof Error ? error.message : String(error)); }
    finally { setBusy(""); }
  }
  function makeClip(asset: Asset): Clip {
    return { id: id(), asset, start: 0, duration: asset.duration, speed: 1 };
  }
  function importFiles() {
    void action("Importing media", async () => {
      const assets = await requestJson<Asset[]>("/index/import");
      if (!assets.length) return;
      commit({ ...project, video: [...project.video, ...assets.filter(a => a.kind !== "audio").map(makeClip)],
        audio: [...project.audio, ...assets.filter(a => a.kind === "audio").map(a => ({ ...makeClip(a), position: time }))] });
    });
  }
  function freezeFrame() {
    if (!current) return;
    void action("Extracting frame", async () => {
      const { clip, position } = current;
      const sourceTime = clip.asset.kind === "image" ? 0 : clamp(clip.start + (time - position) * clip.speed, clip.start, Math.max(clip.start, Math.min(clip.asset.duration, clip.start + clip.duration * clip.speed) - 1 / 30));
      const asset = clip.asset.kind === "image" ? clip.asset : await requestJson<Asset>("/index/freeze", { path: clip.asset.path, time: sourceTime });
      const still = makeClip(asset);
      commit(insertFreeze(project, time, still, id()));
      setSelection({ track: "video", id: still.id });
    });
  }
  function remove() {
    if (!selection) return;
    commit({ ...project, [selection.track]: project[selection.track].filter(c => c.id !== selection.id) });
    setSelection(undefined);
  }
  function reorder(direction: number) {
    if (!selectedVideo) return;
    const index = project.video.indexOf(selectedVideo);
    commit(reorderClip(project, selectedVideo.id, index + direction));
  }
  function generate() {
    if (!text.trim()) return;
    void action("Generating narration", async () => {
      const existing = selectedAudio?.text !== undefined ? selectedAudio : undefined;
      const asset = await requestJson<Asset>("/index/narrate", { text, voice });
      const clipId = existing?.id ?? id();
      commit(putNarration(project, asset, text, voice, time, clipId, existing?.id));
      setSelection({ track: "audio", id: clipId });
      setText(text);
      setVoice(voice);
    });
  }
  function matchNarration() {
    if (!selectedVideo || selectedVideo.asset.kind !== "image") return;
    const next = fitNarration(project, selectedVideo.id);
    if (next === project) { setMessage("Position a narration clip at the start of the freeze frame."); return; }
    commit(next);
  }
  function save() { void action("Saving", async () => { await requestJson("/index/save", { project }); setSaved(project); setSavedNames(await requestJson<string[]>("/index/projects")); setMessage("Project saved"); }); }
  function open(name: string) { void action("Opening project", async () => { const next = await requestJson<Project>("/index/open", { name }); commit(next); setSaved(next); setTime(0); setSelection(undefined); }); }
  function exportVideo() {
    void action("Starting export", async () => {
      if (await requestJson<boolean>("/index/export", { project })) setStatus({ status: "Rendering", progress: 0 });
    });
  }
  useEffect(() => {
    if (status?.status !== "Rendering") return;
    const timer = setInterval(() => {
      void requestJson<ExportStatus>("/index/status").then(setStatus).catch(error => setMessage(String(error)));
    }, 400);
    return () => clearInterval(timer);
  }, [status?.status]);
  useEffect(() => {
    function key(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable || busy) return;
      const mod = event.metaKey || event.ctrlKey;
      if (mod && event.key.toLowerCase() === "z") { event.preventDefault(); event.shiftKey ? redo() : undo(); }
      else if (mod && event.key.toLowerCase() === "s") { event.preventDefault(); save(); }
      else if (event.code === "Space") { event.preventDefault(); toggle(); }
      else if (event.key === "Delete" || event.key === "Backspace") { event.preventDefault(); remove(); }
      else if (event.key.toLowerCase() === "s") commit(split(project, time, id()));
      else if (event.key === "ArrowLeft" || event.key === "ArrowRight") seek(time + (event.key === "ArrowLeft" ? -1 : 1) / 30);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  // Keep the original project for undo while the pointer provides live feedback.
  function drag(event: PointerEvent<HTMLElement>, track: Selection["track"], clipId: string, edge?: "left" | "right") {
    if (busy) return;
    event.stopPropagation();
    event.preventDefault();
    select(track, clipId);
    setPlaying(false);
    const original = project;
    const found = (original[track] as TimelineItem[]).find(c => c.id === clipId);
    if (!found) return;
    const item = found;
    const x = event.clientX;
    let next = original;
    const pointer = event.pointerId;
    const element = event.currentTarget;
    element.setPointerCapture(pointer);
    function move(e: globalThis.PointerEvent) {
      const delta = (e.clientX - x) / zoom;
      if (Math.abs(delta) < 0.02) { next = original; setProject(original); return; }
      next = edge
        ? resizeTimelineItem(original, track, item, edge, delta)
        : moveTimelineItem(original, track, item, delta);
      setProject(next);
    }
    function finish(e: globalThis.PointerEvent) {
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerup", finish);
      element.removeEventListener("pointercancel", cancel);
      if (element.hasPointerCapture(pointer)) element.releasePointerCapture(pointer);
      if (e.type === "pointerup" && next !== original) {
        setPast(items => [...items, original]);
        setFuture([]);
        setTime(value => Math.min(value, duration(next)));
      }
    }
    function cancel(e: globalThis.PointerEvent) { setProject(original); finish(e); }
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerup", finish);
    element.addEventListener("pointercancel", cancel);
  }

  function clipView(clip: Clip, track: "video" | "audio", position: number) {
    const selected = selection?.id === clip.id;
    const audio = track === "audio" ? clip as AudioClip : undefined;
    return <div key={clip.id} className={`clip ${track} ${selected ? "selected" : ""}`} style={{ left: position * zoom, width: Math.max(2, clip.duration * zoom) }}
      role="button" tabIndex={0} aria-label={audio?.text || clip.asset.name} onFocus={() => select(track, clip.id)} onPointerDown={e => drag(e, track, clip.id)}>
      {track === "video" && clip.asset.thumbnail && <img src={clip.asset.thumbnail} alt="" draggable={false} />}
      <Waveform clip={clip} />
      <span>{audio?.text || clip.asset.name}{clip.speed !== 1 ? ` · ${clip.speed}×` : ""}</span>
      <i className="edge left" onPointerDown={e => drag(e, track, clip.id, "left")} /><i className="edge right" onPointerDown={e => drag(e, track, clip.id, "right")} />
    </div>;
  }

  let position = 0;
  const locked = Boolean(busy);
  return <Theme><main className="editor">
    <header className="topbar">
      <strong>Simple Video Editor</strong>
      <input aria-label="Project name" value={project.name} onChange={e => setProject({ ...project, name: e.target.value })} disabled={locked} />
      <div className="spacer" />
      <button onClick={() => { commit(emptyProject()); setSelection(undefined); setTime(0); }} disabled={locked}>New</button>
      <select aria-label="Open saved project" value="" onChange={e => { if (e.target.value) open(e.target.value); }} disabled={locked || !savedNames.length}><option value="">Open…</option>{savedNames.map(name => <option key={name}>{name}</option>)}</select><button onClick={save} disabled={locked || !project.name.trim()}>Save</button>
      <button className="primary" onClick={exportVideo} disabled={locked || !length || status?.status === "Rendering"}>Export MP4</button>
    </header>
    <section className="stage">
      <div className="preview-panel">
        <div className="preview">
          {current ? <div className="picture" style={{ "--aspect": aspect } as CSSProperties}>{current.clip.asset.kind === "image" ? <img src={current.clip.asset.url} alt="Video still" /> :
            <video key={current.clip.asset.id} ref={videoRef} src={current.clip.asset.url} preload="auto" onError={() => { setPlaying(false); setMessage("Video preview could not load. Check that the media file still exists."); }} />}
          {overlay.length > 0 && <div className="preview-overlay">{overlay.map(o => <div key={o.id}>{o.text}</div>)}</div>}</div> :
            <div className="empty"><span>Import a screen recording to begin</span><button className="primary" onClick={importFiles} disabled={locked}>Import media</button></div>}
        </div>
        <div className="transport"><button aria-label="Return to start" title="Return to start" onClick={() => seek(0)} disabled={!length}>⏮</button><button onClick={toggle} disabled={!length}>{playing ? "Pause" : "Play"}</button>
          <input type="range" aria-label="Scrub video" min={0} max={length || 1} step={0.01} value={time} onChange={e => seek(Number(e.target.value))} />
          <output>{format(time)} / {format(length)}</output></div>
      </div>
      <aside className="inspector">
        <div className="inspector-heading">
          <h2>Narration</h2>
          <button aria-label="New narration" title="New narration" disabled={locked} onClick={() => { setSelection(undefined); setText(""); }}>New</button>
        </div>
        <p>{selectedAudio?.text !== undefined ? `Edit narration · ${format(selectedAudio.position)}` : `Insert at ${format(time)}`}</p>
        <textarea aria-label="Narration text" placeholder="Type your narration…" value={text} onChange={e => setText(e.target.value)} disabled={locked} />
        <div className="row"><select aria-label="Voice" value={voice} onChange={e => setVoice(e.target.value)} disabled={locked}>{voices.map(v => <option key={v}>{v}</option>)}</select>
          <button className="primary" disabled={locked || !text.trim()} onClick={generate}>{selectedAudio?.text !== undefined ? "Regenerate" : "Generate"}</button></div>
        <h2>Text overlay</h2><input aria-label="Overlay text" placeholder="Text on video" value={overlayText} onChange={e => setOverlayText(e.target.value)} disabled={locked} />
        <button disabled={locked || !overlayText.trim()} onClick={() => { const item = selectedOverlay ? { ...selectedOverlay, text: overlayText } : { id: id(), text: overlayText, position: time, duration: 3 }; commit({ ...project, overlays: selectedOverlay ? project.overlays.map(o => o.id === item.id ? item : o) : [...project.overlays, item] }); setSelection({ track: "overlays", id: item.id }); }}>{selectedOverlay ? "Update text" : "Add text"}</button>
      </aside>
    </section>
    <section className="editing">
      <div className="toolbar">
        <button onClick={importFiles} disabled={locked}>＋ Import</button><button onClick={() => commit(split(project, time, id()))} disabled={locked || !current} title="Split (S)">Split</button>
        <button onClick={freezeFrame} disabled={locked || !current}>Freeze</button><button onClick={remove} disabled={locked || !selection} title="Delete">Delete</button>
        <button aria-label="Move clip left" title="Move clip left" onClick={() => reorder(-1)} disabled={locked || !selectedVideo}>←</button><button aria-label="Move clip right" title="Move clip right" onClick={() => reorder(1)} disabled={locked || !selectedVideo}>→</button>
        <label>Speed <select value={selectedVideo?.speed ?? 1} disabled={locked || !selectedVideo || selectedVideo.asset.kind === "image"} onChange={e => { if (selectedVideo) { const speed = Number(e.target.value); commit(changeClipSpeed(project, selectedVideo.id, speed)); } }}>{[0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4].map(s => <option key={s} value={s}>{s}×</option>)}</select></label>
        <button onClick={matchNarration} disabled={locked || selectedVideo?.asset.kind !== "image"}>Fit narration</button>
        <div className="spacer" /><button onClick={undo} disabled={locked || !past.length}>Undo</button><button onClick={redo} disabled={locked || !future.length}>Redo</button>
        <label>Zoom <input type="range" min={20} max={180} value={zoom} onChange={e => setZoom(Number(e.target.value))} /></label>
      </div>
      <div className="timeline-scroll">
        <div className="track-labels"><div>Time</div><div>Video</div><div>Narration</div><div>Audio</div><div>Text</div></div>
        <div className="timeline" style={{ width: timelineLength * zoom + 30 }} onPointerDown={e => { if (e.target === e.currentTarget) seek((e.clientX - e.currentTarget.getBoundingClientRect().left) / zoom); }}>
          <div className="ruler" onPointerDown={e => { const element = e.currentTarget; element.setPointerCapture(e.pointerId); seek((e.clientX - element.getBoundingClientRect().left) / zoom); element.onpointermove = move => { if (element.hasPointerCapture(move.pointerId)) seek((move.clientX - element.getBoundingClientRect().left) / zoom); }; element.onpointerup = () => { element.onpointermove = null; }; }}>
            {Array.from({ length: Math.ceil(timelineLength) + 1 }, (_, i) => <span key={i} style={{ left: i * zoom }}>{i % (zoom < 50 ? 5 : 1) === 0 ? format(i) : ""}</span>)}
          </div>
          <div className="track video-track" onPointerDown={e => { if (e.target === e.currentTarget) seek((e.clientX - e.currentTarget.getBoundingClientRect().left) / zoom); }}>{project.video.map(clip => { const at = position; position += clip.duration; return clipView(clip, "video", at); })}</div>
          <div className="track audio-track" onPointerDown={e => { if (e.target === e.currentTarget) { seek((e.clientX - e.currentTarget.getBoundingClientRect().left) / zoom); setSelection(undefined); } }}>{project.audio.filter(c => c.text !== undefined).map(c => clipView(c, "audio", c.position))}</div>
          <div className="track audio-track" onPointerDown={e => { if (e.target === e.currentTarget) seek((e.clientX - e.currentTarget.getBoundingClientRect().left) / zoom); }}>{project.audio.filter(c => c.text === undefined).map(c => clipView(c, "audio", c.position))}</div>
          <div className="track text-track">{project.overlays.map(c => <div key={c.id} role="button" tabIndex={0} onFocus={() => select("overlays", c.id)} className={`clip text ${selection?.id === c.id ? "selected" : ""}`} style={{ left: c.position * zoom, width: c.duration * zoom }} onPointerDown={e => drag(e, "overlays", c.id)}><span>{c.text}</span><i className="edge left" onPointerDown={e => drag(e, "overlays", c.id, "left")} /><i className="edge right" onPointerDown={e => drag(e, "overlays", c.id, "right")} /></div>)}</div>
          <div className="playhead" style={{ left: time * zoom }} />
        </div>
      </div>
    </section>
    <footer role="status">{busy || message || (project === saved ? "Saved" : "Unsaved changes")}<div className="spacer" />
      {status && <><span>{status.status} {status.status === "Rendering" ? `${Math.round(status.progress * 100)}%` : status.error ?? status.output ?? ""}</span>{status.status === "Rendering" && <><progress value={status.progress} max={1} /><button onClick={() => void requestJson("/index/cancel")}>Cancel</button></>}</>}
    </footer>
    {project.audio.map(clip => <AudioPreview key={clip.id} clip={clip} time={time} playing={playing} />)}
  </main></Theme>;
}
