import { randomUUID } from "node:crypto";
import { Issues, type Issue } from "./issue.ts";
import { Dependencies } from "./dependencies.ts";
import { Project } from "./project.ts";
import { Codex } from "./codex.ts";
import { ServerTesting } from "./server-testing.ts";
import type { Servers } from "./servers.ts";
import type { Board } from "./board.ts";
import type { Settings } from "./settings.ts";
import type { Chat } from "./chat.ts";
import type { ProjectInfo } from "./project-info.ts";
import type { ProjectWorkspace } from "./project-workspace.ts";
import type { WorkflowSession } from "./workflow-session.ts";

/** A pending question from the development agent. */
export type Clarification = { id: string; question: string };
/** The development agent's completion status, summary, and optional question. */
export type DevelopmentResult = { completed: boolean; summary: string; question: string | null };

/** An active implementation request and its associated workspace and cancellation state. */
type DevRun = {
  issue: Issue;
  controller: AbortController;
  project: Project;
  task: ReturnType<typeof Codex.developIssue>;
  retry: boolean;
};

/**
 * The project's development workflow.
 *
 * Responsible for issue scheduling, implementation runs, cancellation, and development outcomes.
 */
export class Development {
  /** Whether automatic development scheduling is enabled. */
  private playing = false;
  /** The current implementation run, if any. */
  private development: DevRun | undefined;
  /** Issues eligible for a retry after an implementation conflict. */
  private retries = new Set<string>();
  /** Previously attempted issue queue entries. */
  private attempted = new Set<string>();

  /** The project's issue board. */
  private readonly board: Board;
  /** The project's agent settings. */
  private readonly settings: Settings;
  /** The project workspace. */
  private readonly workspace: ProjectWorkspace;
  /** The project's development server manager. */
  private readonly servers: Awaited<ReturnType<typeof Servers.open>>;
  /** The project's conversation and agent activity model. */
  private readonly chat: Chat;
  /** The shared workflow session. */
  private readonly session: WorkflowSession;
  /** The project metadata. */
  private readonly project: ProjectInfo;
  /** The handler for issues entering Testing. */
  private readonly onTesting: (before: Issue[]) => Promise<void>;

  /** Creates the development workflow for a project. */
  constructor(board: Board, settings: Settings,
    workspace: ProjectWorkspace, servers: Awaited<ReturnType<typeof Servers.open>>,
    chat: Chat, session: WorkflowSession, project: ProjectInfo,
    onTesting: (before: Issue[]) => Promise<void>) {
    this.board = board;
    this.settings = settings;
    this.workspace = workspace;
    this.servers = servers;
    this.chat = chat;
    this.session = session;
    this.project = project;
    this.onTesting = onTesting;
  }

  /** Returns the development playback, queue, and active implementation state. */
  state() {
    return {
      playing: this.playing,
      devQueue: this.readyDevQueue(this.board.read()).map(card => card.id),
      development: this.development ? [{ id: this.development.issue.id, stopping: this.development.controller.signal.aborted }] : [],
    };
  }

  /**
   * Changes automatic development playback.
   *
   * @param playing - Whether development should schedule work.
   * @returns Whether playback was newly enabled.
   * @throws If the playback setting is invalid.
   */
  async setPlaying(playing: unknown) {
    if (typeof playing !== "boolean") throw new Error("Expected a playback setting.");
    if (this.playing === playing) return false;
    this.playing = playing;
    this.session.changed();
    if (playing) {
      this.attempted = new Set();
      await this.startDevelopment();
    }
    return playing;
  }

  /** Stops automatic development and cancels the active implementation. */
  stop() {
    this.playing = false;
    this.development?.controller.abort();
    this.session.changed();
  }

  /** Cancels an active implementation when its issue is moved out of Dev. */
  cancelIssue(issue: Issue) {
    if (issue.stage !== "Dev" && this.development?.issue.id === issue.id) this.development.controller.abort();
  }

  /** Clears active development work and queue history for a project reset. */
  async reset() {
    this.playing = false;
    const running = this.development;
    this.development = undefined;
    if (running) {
      running.controller.abort();
      await running.task.catch(() => {});
      await running.project.dispose();
    }
    this.retries.clear();
    this.attempted.clear();
  }

  /** Returns the ordered collection of issues eligible for development. */
  private readyDevQueue(issues: Issue[]) {
    const blockers = Dependencies.developmentBlockers(issues);
    const active = issues.find(card => card.stage === "Dev" && card.id === this.development?.issue.id);
    const ready = issues.filter(card => card.stage === "Dev" && card !== active &&
      !card.clarification && !blockers[card.id] &&
      (this.retries.has(card.id) || !this.attempted.has(`${card.id}:${card.devOrder ?? 0}`)))
      .sort((a, b) => (a.devOrder ?? 0) - (b.devOrder ?? 0) || Number(a.id.slice(3)) - Number(b.id.slice(3)));
    return active ? [active, ...ready] : ready;
  }

  /** Fills available Dev queue slots and starts the next eligible implementation when playback is enabled. */
  async startDevelopment() {
    while (this.playing) {
      const issues = this.board.read();
      const blockers = Dependencies.developmentBlockers(issues);
      for (const id of this.retries) {
        if (!issues.some(card => card.id === id && card.stage === "Dev")) this.retries.delete(id);
      }
      const queue = this.readyDevQueue(issues);
      const slots = Math.max(0, 3 - queue.length);
      const backlog = issues.filter(card => card.stage === "Backlog" && !blockers[card.id]).slice(0, slots);
      if (backlog.length) {
        const promoted = new Map(backlog.map((card, index) => [
          card.id, Issues.changeStage(card, "Dev", Issues.nextDevOrder(issues) + index),
        ]));
        try {
          await this.board.update(issues.map(card => promoted.get(card.id) ?? card));
          this.session.changed();
        } catch (failure) {
          this.playing = false;
          await this.chat.addMessage("codex", failure instanceof Error ? failure.message : "Could not fill the Dev queue.");
          return;
        }
      }

      if (this.development) return;
      const issue = this.readyDevQueue(this.board.read())[0];
      if (!issue) return;
      const retry = this.retries.has(issue.id);
      this.retries.delete(issue.id);
      this.attempted.add(`${issue.id}:${issue.devOrder ?? 0}`);
      let project: Project;
      try {
        project = await Project.stage(await this.workspace.sourceDirectory());
      } catch (failure) {
        await this.chat.addMessage("codex", `Could not prepare ${issue.id}: ${failure instanceof Error ? failure.message : "Workspace setup failed."}`, issue.id);
        continue;
      }

      const controller = new AbortController();
      const task = Codex.developIssue(issue, this.settings.read().skills.Dev, project.directory, controller.signal, event => {
        if (controller.signal.aborted || this.development?.controller !== controller) return;
        this.chat.recordActivity(issue, event);
      }, this.project, ServerTesting.serverContext(this.servers));
      const run = { issue, controller, project, task, retry: !!retry };
      this.development = run;
      await this.chat.addMessage("codex", `Started ${issue.id} · ${issue.title}`, issue.id);
      void task.then(result => this.finishDevelopment(run, result), failure => this.finishDevelopment(run, {
        completed: false,
        question: null,
        summary: failure instanceof Error ? failure.message : "Codex development failed.",
      }));
      return;
    }
  }

  /**
   * Records the outcome of an implementation run.
   *
   * @param run - The completed development run.
   * @param result - The agent's development outcome.
   */
  private finishDevelopment(run: DevRun, result: DevelopmentResult) {
    return this.session.serialize(async () => {
      const { issue, controller, project } = run;
      if (this.development !== run) return;
      try {
        const issues = this.board.read();
        const latest = issues.find(card => card.id === issue.id);
        const unchanged = latest?.stage === "Dev" && latest.devOrder === issue.devOrder &&
          latest.title === issue.title && latest.details === issue.details;
        if (controller.signal.aborted) {
          if (latest?.stage === "Dev") this.attempted.delete(`${issue.id}:${issue.devOrder ?? 0}`);
          await this.chat.addMessage("codex", `Stopped working on ${issue.id}.`, issue.id);
        } else if (!unchanged || (!result.completed && !result.question)) {
          await this.chat.addMessage("codex", `${issue.id} · ${!unchanged ? "Card changed during development. " : ""}${result.summary}`, issue.id);
        } else if (result.question) {
          const clarification = { id: randomUUID(), question: result.question.trim() };
          await this.board.update(issues.map(card => card === latest ? { ...card, clarification } : card));
          await this.chat.appendMessage(this.chat.questionMessage(issue.id, clarification));
        } else {
          const conflicts = await project.apply();
          if (conflicts.length) {
            if (!run.retry) this.retries.add(issue.id);
            await this.chat.addMessage("codex", `${issue.id} overlaps changes in ${conflicts.join(", ")}. ${run.retry
              ? "The card stays in Dev." : "It will retry on the updated project."}`, issue.id);
            return;
          }
          try {
            await this.board.update(issues.map(card => card === latest ? {
              ...Issues.changeStage(card, "Testing", 0), implementationSummary: result.summary,
            } : card));
          } catch (failure) {
            await project.rollback();
            throw failure;
          }
          await this.chat.addMessage("codex", `${issue.id} moved to Testing. ${result.summary}`, issue.id);
          await this.onTesting(issues);
        }
      } catch (failure) {
        await this.chat.addMessage("codex", `Could not save the result for ${issue.id}: ${failure instanceof Error ? failure.message : "Unknown error"}`, issue.id);
      } finally {
        this.chat.clearActivity(issue.id);
        this.development = undefined;
        await project.dispose().catch(async failure => {
          await this.chat.addMessage("codex", `Could not clean up the workspace for ${issue.id}: ${failure.message}`, issue.id);
        });
        await this.startDevelopment();
      }
    });
  }
}
