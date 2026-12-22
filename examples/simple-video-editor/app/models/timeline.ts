export type Asset = {
  id: string; path: string; url: string; name: string;
  kind: "video" | "image" | "audio"; duration: number; audio: boolean;
  thumbnail?: string; waveform?: number[]; width?: number; height?: number;
};
export type Clip = {
  id: string; asset: Asset; start: number; duration: number; speed: number;
};
export type AudioClip = Clip & { position: number; text?: string; voice?: string };
export type Overlay = { id: string; text: string; position: number; duration: number };
export type Project = { name: string; video: Clip[]; audio: AudioClip[]; overlays: Overlay[] };
export const emptyProject = (): Project => ({ name: "Untitled", video: [], audio: [], overlays: [] });
export const duration = (project: Project) => project.video.reduce((sum, clip) => sum + clip.duration, 0);
export function locate(project: Project, time: number) {
  let position = 0;
  for (const clip of project.video) {
    if (time < position + clip.duration) return { clip, position };
    position += clip.duration;
  }
  const clip = project.video.at(-1);
  return clip ? { clip, position: position - clip.duration } : undefined;
}
export function split(project: Project, time: number, id: string): Project {
  const found = locate(project, time);
  if (!found) return project;
  const { clip, position } = found;
  const offset = time - position;
  if (offset < 0.05 || clip.duration - offset < 0.05) return project;
  return { ...project, video: project.video.flatMap(item => item.id === clip.id ? [
    { ...clip, duration: offset },
    { ...clip, id, start: clip.asset.kind === "image" ? 0 : clip.start + offset * clip.speed, duration: clip.duration - offset },
  ] : [item]) };
}

export function insertFreeze(project: Project, time: number, still: Clip, cutId: string): Project {
  const found = locate(project, time);
  if (!found) return project;
  const next = split(project, time, cutId);
  const index = next.video.findIndex(c => c.id === cutId);
  const originalIndex = next.video.findIndex(c => c.id === found.clip.id);
  const insertAt = index >= 0 ? index : originalIndex + (time - found.position < 0.05 ? 0 : 1);
  return { ...next, video: [...next.video.slice(0, insertAt), still, ...next.video.slice(insertAt)] };
}

export function fitNarration(project: Project, clipId: string): Project {
  const index = project.video.findIndex(c => c.id === clipId);
  const clip = project.video[index];
  if (!clip || clip.asset.kind !== "image") return project;
  const position = project.video.slice(0, index).reduce((sum, c) => sum + c.duration, 0);
  const narration = project.audio.find(c => c.text && c.position <= position + 0.1 && c.position + c.duration > position);
  if (!narration) return project;
  return { ...project, video: project.video.map(c => c.id === clipId ? {
    ...c, duration: Math.max(0.05, narration.position + narration.duration - position),
  } : c) };
}

export function changeClipSpeed(project: Project, clipId: string, speed: number): Project {
  if (!Number.isFinite(speed) || speed < 0.25 || speed > 4) throw new Error("Invalid speed.");
  return { ...project, video: project.video.map(clip => clip.id === clipId && clip.asset.kind !== "image" ? {
    ...clip, speed, duration: clip.duration * clip.speed / speed,
  } : clip) };
}

export function putNarration(project: Project, asset: Asset, text: string, voice: string, position: number, id: string, existingId?: string): Project {
  const existing = project.audio.find(c => c.id === existingId && c.text !== undefined);
  const clip: AudioClip = {
    id: existing?.id ?? id, asset, start: 0, duration: asset.duration, speed: 1,
    position: existing?.position ?? position, text, voice,
  };
  return { ...project, audio: existing ? project.audio.map(c => c.id === existing.id ? clip : c) : [...project.audio, clip] };
}

export type Track = "video" | "audio" | "overlays";
export type TimelineItem = Clip | AudioClip | Overlay;

export function reorderClip(project: Project, clipId: string, destination: number): Project {
  const video = [...project.video];
  const index = video.findIndex(clip => clip.id === clipId);
  if (index < 0 || destination < 0 || destination >= video.length || destination === index) return project;
  const [clip] = video.splice(index, 1);
  video.splice(destination, 0, clip);
  return { ...project, video };
}

export function moveTimelineItem(project: Project, track: Track, item: TimelineItem, delta: number): Project {
  if (track === "video") {
    const index = project.video.findIndex(clip => clip.id === item.id);
    const position = project.video.slice(0, index).reduce((sum, clip) => sum + clip.duration, 0);
    const target = locate(project, Math.max(0, position + item.duration / 2 + delta));
    return reorderClip(project, item.id, target ? project.video.indexOf(target.clip) : index);
  }
  if (!("position" in item)) return project;
  const changed = { ...item, position: Math.max(0, item.position + delta) };
  return { ...project, [track]: project[track].map(clip => clip.id === item.id ? changed : clip) };
}

export function resizeTimelineItem(project: Project, track: Track, item: TimelineItem, edge: "left" | "right", delta: number): Project {
  const changed = { ...item };
  const hasSource = "asset" in changed && changed.asset.kind !== "image";
  if (edge === "right") {
    const maximum = hasSource ? (changed.asset.duration - changed.start) / changed.speed : 3600;
    changed.duration = Math.max(0.05, Math.min(maximum, changed.duration + delta));
  } else {
    let minimum = hasSource ? -changed.start / changed.speed : -3600;
    if ("position" in changed) minimum = Math.max(minimum, -changed.position);
    const shift = Math.max(minimum, Math.min(changed.duration - 0.05, delta));
    changed.duration -= shift;
    if (hasSource) changed.start += shift * changed.speed;
    if ("position" in changed) changed.position += shift;
  }
  return { ...project, [track]: project[track].map(clip => clip.id === item.id ? changed : clip) };
}
