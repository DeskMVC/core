import type { Issue } from "../../models/issue.ts";
import type { BoardState } from "../../models/manager.ts";

/** The Workflow toolbar controls for Play, Pause, and Stop. */
export function PlaybackControls({ board, saving, onPlay, onPause, onStop }: {
  board: BoardState;
  saving: boolean;
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
}) {
  return <div className="transport-controls" role="group" aria-label="Codex playback">
    <button aria-label="Play" title="Play" disabled={saving || board.playing} onClick={onPlay}>
      <span className="transport-icon play-icon" aria-hidden="true" />
    </button>
    <button aria-label="Pause" title="Pause after the current Dev card finishes" disabled={saving || !board.playing} onClick={onPause}>
      <span className="transport-icon pause-icon" aria-hidden="true" />
    </button>
    <button aria-label="Stop" title="Stop Dev run" disabled={saving || (!board.playing && board.development.every(run => run.stopping))} onClick={onStop}>
      <span className="transport-icon stop-icon" aria-hidden="true" />
    </button>
  </div>;
}

/** The Workflow footer status summary and project reset control. */
export function BoardStatus({ board, blocked, chatBusy, polling, onReset }: {
  board: BoardState;
  blocked: Issue[];
  chatBusy: boolean;
  polling: boolean;
  onReset: () => void;
}) {
  const idleStatus = Object.keys(board.blockers).length ? "Playing · Waiting for prerequisites"
    : board.issues.some(card => card.stage === "Dev" && !card.clarification)
      ? "Playing · Dev needs attention" : "Playing · No queued cards";
  const devStatus = board.development.length
    ? board.development.map(run => `${run.stopping ? "Stopping" : board.playing ? "Developing" : "Finishing"} ${run.id}`).join("  •  ")
    : board.playing ? idleStatus : "Paused";
  const status = [
    devStatus,
    blocked.length === 1 ? `Waiting for clarification on ${blocked[0].id}`
      : blocked.length > 1 ? `${blocked.length} cards waiting for clarification` : "",
    board.testing.length === 1 ? `Preparing QA for ${board.testing[0]}`
      : board.testing.length > 1 ? `Preparing ${board.testing.length} QA checklists` : "",
    chatBusy ? "Codex is replying" : "",
  ].filter(Boolean).join("  •  ");

  return <>
    <span className="board-status-text" role="status" aria-label="Board status">
      <span className="status-dot" data-active={polling || board.playing} aria-hidden="true" />
      <span>{status}</span>
    </span>
    <button className="reset-example" aria-haspopup="dialog" onClick={onReset}>
      <span aria-hidden="true">↻</span> Reset example
    </button>
  </>;
}
