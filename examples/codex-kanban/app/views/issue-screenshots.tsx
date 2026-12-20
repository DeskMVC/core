import { useEffect, useState } from "react";
import type { IssueScreenshot } from "../models/screenshots.ts";
import { projectRequest } from "./project-route.ts";
import EditorDialog from "./editor-dialog.tsx";

/** The captured page evidence associated with an issue or conversation. */
export default function IssueScreenshots({ projectId, issueId, screenshots }: {
  projectId: string;
  issueId: string;
  screenshots?: IssueScreenshot[];
}) {
  if (!screenshots?.length) return null;
  return <div className="issue-screenshots" role="group" aria-label="Captured page evidence">
    {screenshots.map(screenshot => <ScreenshotPreview key={screenshot.id}
      projectId={projectId} issueId={issueId} screenshot={screenshot} />)}
  </div>;
}

/** A single screenshot thumbnail, caption, and expanded evidence viewer. */
function ScreenshotPreview({ projectId, issueId, screenshot }: {
  projectId: string;
  issueId: string;
  screenshot: IssueScreenshot;
}) {
  const [capture, setCapture] = useState<{ image: string; text: string; html: string }>();
  const [error, setError] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let active = true;
    setCapture(undefined);
    setError(false);
    void projectRequest<{ image: string; text: string; html: string }>(projectId,
      `/testing/screenshot?issueId=${encodeURIComponent(issueId)}&id=${encodeURIComponent(screenshot.id)}`).then(
      data => { if (active) setCapture(data); },
      () => { if (active) setError(true); },
    );
    return () => { active = false; };
  }, [projectId, issueId, screenshot.id]);

  return <figure className="issue-screenshot">
    {capture ? <button className="screenshot-thumbnail" onClick={() => setExpanded(true)} aria-label={`View ${screenshot.caption}`}>
      <img src={capture.image} alt={screenshot.caption} />
    </button> : <small role="status">{error ? "Screenshot unavailable" : "Loading screenshot…"}</small>}
    <figcaption title={`${screenshot.url} · ${new Date(screenshot.capturedAt).toLocaleString()}`}>
      {screenshot.caption}<small>{screenshot.path}</small>
    </figcaption>
    {capture && <CaptureText text={capture.text} html={capture.html} />}
    {capture && expanded && <EditorDialog className="screenshot-preview-dialog" title={screenshot.caption} onDismiss={() => setExpanded(false)}>
      <img src={capture.image} alt={screenshot.caption} />
      <small>{screenshot.url} · {new Date(screenshot.capturedAt).toLocaleString()}</small>
      <CaptureText text={capture.text} html={capture.html} />
    </EditorDialog>}
  </figure>;
}

/** Expandable rendered text and HTML evidence. */
function CaptureText({ text, html }: { text: string; html: string }) {
  return <>
    <details className="screenshot-text"><summary>Rendered text</summary><pre>{text || "No visible text."}</pre></details>
    <details className="screenshot-text"><summary>Rendered HTML</summary><pre>{html || "No HTML."}</pre></details>
  </>;
}
