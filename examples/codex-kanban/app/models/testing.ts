import { Codex } from "./codex.ts";
import { Issues, type Issue } from "./issue.ts";
import { ServerTesting } from "./server-testing.ts";
import { Screenshots, type IssueScreenshot } from "./screenshots.ts";
import type { TestLink } from "./server-info.ts";
import type { Servers } from "./servers.ts";
import type { Board } from "./board.ts";
import type { Settings } from "./settings.ts";
import type { Chat } from "./chat.ts";
import type { ProjectInfo } from "./project-info.ts";
import type { WorkflowSession } from "./workflow-session.ts";

/** A manual QA action, its expected result, and an optional project server link. */
export type TestStep = { action: string; expected: string; link?: TestLink | null };

/**
 * The project's testing workflow.
 *
 * Responsible for manual QA checklists, captured issue evidence, and testing outcomes.
 */
export class Testing {
  /** Active checklist generation requests by issue ID. */
  private testing = new Map<string, { issue: Issue; controller: AbortController }>();

  /** The project's issue board. */
  private readonly board: Board;
  /** The project's testing agent settings. */
  private readonly settings: Settings;
  /** The project's development server manager. */
  private readonly servers: Awaited<ReturnType<typeof Servers.open>>;
  /** The project's captured page evidence. */
  private readonly screenshots: Screenshots;
  /** The project's conversations. */
  private readonly chat: Chat;
  /** The shared workflow session. */
  private readonly session: WorkflowSession;
  /** The associated project metadata. */
  private readonly project: ProjectInfo;
  /** The handler for changes affecting the issue board. */
  private readonly onBoardChanged: () => Promise<void>;

  /** Creates the testing workflow for a project. */
  constructor(board: Board, settings: Settings,
    servers: Awaited<ReturnType<typeof Servers.open>>, screenshots: Screenshots,
    chat: Chat, session: WorkflowSession, project: ProjectInfo,
    onBoardChanged: () => Promise<void>) {
    this.board = board;
    this.settings = settings;
    this.servers = servers;
    this.screenshots = screenshots;
    this.chat = chat;
    this.session = session;
    this.project = project;
    this.onBoardChanged = onBoardChanged;
  }

  /** Returns the IDs of issues with active checklist generation. */
  active() { return [...this.testing.keys()]; }

  /** Cancels all active checklist generation requests. */
  cancel() {
    for (const run of this.testing.values()) run.controller.abort();
    this.testing.clear();
  }

  /**
   * Requests a checklist for an existing Testing issue.
   *
   * @param id - The issue ID.
   * @throws If the issue is no longer in Testing.
   */
  async regenerate(id: unknown) {
    const issues = this.board.read();
    const issue = issues.find(card => card.id === id && card.stage === "Testing");
    if (!issue) throw new Error("Issue is no longer in Testing.");
    await this.queueTestScripts(issues.filter(card => card !== issue));
  }

  /**
   * Schedules checklist generation for eligible Testing issues.
   *
   * @param before - The issue collection before the latest board change.
   */
  async queueTestScripts(before: Issue[]) {
    const issues = this.board.read();
    const { skills } = this.settings.read();
    const previous = new Map(before.map(issue => [issue.id, issue]));
    for (const [id, run] of this.testing) {
      if (!issues.includes(run.issue)) {
        run.controller.abort();
        this.testing.delete(id);
        this.session.changed();
      }
    }
    for (const issue of issues) {
      if (issue.stage !== "Testing" || issue.testScript || this.testing.has(issue.id) ||
        previous.get(issue.id) === issue) continue;
      const controller = new AbortController();
      const run = { issue, controller };
      this.testing.set(issue.id, run);
      await this.chat.addMessage("codex", `Writing a checklist for ${issue.id}.`, issue.id);
      void Codex.writeTestScript(issue, skills.Testing, controller.signal, this.project, ServerTesting.serverContext(this.servers),
        link => ServerTesting.checkServer(this.servers, link, controller.signal),
        request => Screenshots.captureIssueScreenshot(this.servers, request, controller.signal))
        .catch((failure: unknown) => ({
          failure: failure instanceof Error ? failure.message : "Checklist generation failed.",
        }))
        .then(result => this.session.serialize(async () => {
          if (this.testing.get(issue.id) !== run) return;
          try {
            if ("failure" in result) {
              await this.chat.addMessage("codex", `Could not write a checklist for ${issue.id}: ${result.failure}`, issue.id);
              return;
            }
            const issues = this.board.read();
            const screenshots: IssueScreenshot[] = [];
            for (const { screenshot, png, text, html } of result.captured) {
              try {
                await this.screenshots.saveScreenshot(screenshot.id, png, text, html);
                screenshots.push(screenshot);
              } catch (failure) {
                result.screenshotErrors.push(`${screenshot.caption}: ${failure instanceof Error ? failure.message : "Could not save screenshot."}`);
              }
            }
            try {
              await this.board.update(issues.map(card => card === issue ? {
                ...card, testScript: result.steps, testChecks: undefined,
                screenshots: screenshots.length ? screenshots : undefined,
              } : card));
            } catch (failure) {
              await Promise.allSettled(screenshots.map(screenshot => this.screenshots.removeScreenshot(screenshot.id)));
              throw failure;
            }
            await this.chat.appendMessage({ role: "codex", issueId: issue.id, text: `Checklist ready for ${issue.id}.`,
              ...(screenshots.length && { screenshots }),
            });
            if (result.screenshotErrors.length) {
              await this.chat.addMessage("codex", `Screenshot unavailable: ${result.screenshotErrors.join("\n")}`, issue.id);
            }
          } catch (failure) {
            await this.chat.addMessage("codex", `Could not save the checklist for ${issue.id}: ${failure instanceof Error ? failure.message : "Unknown error"}`, issue.id);
          } finally {
            this.testing.delete(issue.id);
            this.session.changed();
          }
        }));
    }
  }

  /**
   * Updates the completion status of a manual QA checklist item.
   *
   * @param body - The issue ID, checklist index, and checked state.
   * @throws If the issue or checklist step is unavailable.
   */
  async checkTestStep(body: Record<string, unknown>) {
    const issues = this.board.read();
    const issue = issues.find(card => card.id === body.id && card.stage === "Testing");
    const { index, checked } = body;
    if (!issue?.testScript?.length || typeof index !== "number" || !Number.isInteger(index) ||
      index < 0 || index >= issue.testScript.length || typeof checked !== "boolean") {
      throw new Error("This checklist item is no longer available.");
    }

    const testChecks = issue.testScript.map((_, step) => step === index ? checked : issue.testChecks?.[step] === true);
    const complete = testChecks.every(Boolean);
    const updated = { ...issue, testChecks };
    const next = complete ? Issues.changeStage(updated, "Done", 0) : updated;
    await this.board.update(issues.map(card => card === issue ? next : card));
    if (complete) {
      await this.chat.addMessage("codex", `${issue.id} moved to Done after all checklist items were checked.`, issue.id);
      await this.onBoardChanged();
    } else this.session.changed();
  }

  /**
   * Records the outcome of manual issue testing.
   *
   * @param id - The tested issue ID.
   * @param feedback - The optional failure report for returning the issue to Dev.
   * @returns The issue with its updated testing outcome.
   */
  async recordTestResult(id: unknown, feedback: unknown) {
    const issues = this.board.read();
    const issue = issues.find(card => card.id === id && card.stage === "Testing");
    if (!issue) throw new Error("Issue is no longer in Testing.");
    if (feedback !== undefined && (typeof feedback !== "string" || !feedback.trim() || feedback.length > 4_000)) {
      throw new Error("Enter feedback of up to 4,000 characters.");
    }
    const next = Issues.changeStage(issue, feedback === undefined ? "Done" : "Dev", Issues.nextDevOrder(issues));
    if (typeof feedback === "string") next.feedback = [...issue.feedback ?? [], feedback.trim()];
    await this.board.update(issues.map(card => card === issue ? next : card));
    if (typeof feedback === "string") await this.chat.addMessage("user", `Testing feedback: ${feedback.trim()}`, issue.id);
    await this.queueTestScripts(issues);
    await this.onBoardChanged();
    return next;
  }
}
