import { Board } from "./board.ts";
import { BoardStore } from "./board-store.ts";
import type { BoardAction } from "./board-actions.ts";
import { Chat } from "./chat.ts";
import { Development } from "./development.ts";
import { Dependencies } from "./dependencies.ts";
import { Features } from "./feature.ts";
import { Settings } from "./settings.ts";
import { Testing } from "./testing.ts";
import { ProjectWorkspace } from "./project-workspace.ts";
import { demoProject, type ProjectInfo } from "./project-info.ts";
import { Servers } from "./servers.ts";
import { Screenshots } from "./screenshots.ts";
import { ServerTesting } from "./server-testing.ts";
import { WorkflowSession } from "./workflow-session.ts";

/**
 * The project's workflow manager.
 *
 * Coordinates the board, development, testing, chat, planning, settings, and server models.
 */
export class Manager {
  /** The project's shared workflow session. */
  private readonly session = new WorkflowSession();
  /** The project's issue board. */
  private readonly board: Board;
  /** The project's chat model. */
  private readonly chat: Chat;
  /** The project's development workflow. */
  private readonly development: Development;
  /** The project's testing workflow. */
  private readonly testing: Testing;
  /** The project's feature planning model. */
  private readonly features: Features;

  /** The project workspace. */
  private readonly workspace: ProjectWorkspace;
  /** The project's persistent board storage. */
  private readonly store: BoardStore;
  /** The project's workflow settings. */
  private readonly settings: Settings;
  /** The project's development server manager. */
  readonly servers: Awaited<ReturnType<typeof Servers.open>>;
  /** The managed project's metadata. */
  readonly project: ProjectInfo;

  /** Creates a manager for the loaded project and its associated models. */
  private constructor(
    workspace: ProjectWorkspace,
    store: BoardStore,
    settings: Settings,
    servers: Awaited<ReturnType<typeof Servers.open>>,
    project: ProjectInfo,
  ) {
    this.workspace = workspace;
    this.store = store;
    this.settings = settings;
    this.servers = servers;
    this.project = project;
    this.board = new Board(store);
    const screenshots = new Screenshots(workspace.files);
    this.chat = new Chat(this.board, workspace.files, screenshots, this.session, project,
      issueId => {
        const { playing, development } = this.development.state();
        return {
          issues: this.board.read(), skills: settings.read().skills, playing, focusedIssueId: issueId,
          development: development.map(run => run.id), testing: this.testing.active(),
          servers: ServerTesting.serverContext(servers),
        };
      },
      action => this.useBoardAction(action));
    this.development = new Development(this.board, settings, workspace, servers, this.chat, this.session, project,
      before => this.testing.queueTestScripts(before));
    this.testing = new Testing(this.board, settings, servers, screenshots, this.chat, this.session, project,
      () => this.boardChanged());
    this.features = new Features(store, this.session, project, () => this.boardChanged());
  }

  /**
   * Opens a project's workflow manager.
   *
   * @param root - The optional project workspace directory.
   * @param project - The associated project metadata.
   * @returns The initialized manager.
   */
  static async open(root?: string, project: ProjectInfo = demoProject) {
    const workspace = await ProjectWorkspace.open(root, project);
    const store = await BoardStore.open(workspace);
    const settings = await Settings.open(workspace, store.legacySkills);
    await store.initialize();
    const servers = await Servers.open(await workspace.directory(), project);
    const manager = new Manager(workspace, store, settings, servers, project);
    await manager.chat.initialize();
    return manager;
  }

  /** Returns the current board, playback, testing, and server state. */
  boardState() {
    const issues = this.board.read();
    return {
      issues, ...this.settings.read(), ...this.development.state(), version: this.session.version,
      testing: this.testing.active(), blockers: Dependencies.developmentBlockers(issues),
      servers: this.servers.references(),
    };
  }

  /** Returns the project's conversation and activity state. */
  chatState() { return this.chat.chatState(); }
  /** Returns the conversation for the specified issue. */
  issueThread(id: unknown) { return this.chat.issueThread(id); }
  /** Returns captured page evidence associated with the specified issue. */
  readScreenshot(issueId: unknown, screenshotId: unknown) { return this.chat.readScreenshot(issueId, screenshotId); }
  /** Submits a user prompt to general or issue-specific chat. */
  sendChat(message: unknown, target?: unknown) { return this.chat.sendChat(message, target); }
  /** Returns the project's feature planning state. */
  plannerState() { return this.features.plannerState(); }
  /** Creates a feature plan for the supplied description. */
  generateFeature(description: unknown) { return this.features.generateFeature(description); }
  /** Promotes the specified feature or draft to the backlog. */
  addPlannedIssues(featureId: unknown, draftId: unknown) { return this.features.addPlannedIssues(featureId, draftId); }

  /** Notifies the workflow of a change to the issue board. */
  private async boardChanged() {
    this.session.changed();
    await this.development.startDevelopment();
  }

  /** Creates or edits an issue and updates the related workflow state. */
  private async saveIssue(body: Record<string, unknown>) {
    const before = this.board.read();
    const issue = await this.board.saveIssue(body);
    this.development.cancelIssue(issue);
    await this.testing.queueTestScripts(before);
    await this.boardChanged();
    return issue;
  }

  /** Resolves an issue's pending development question and resumes its workflow. */
  private async answerClarification(issueId: unknown, questionId: unknown, answer: unknown, directReply = false) {
    const issue = await this.board.answerClarification(issueId, questionId, answer);
    if (directReply) await this.chat.addMessage("user", `Reply to ${issue.id}: ${String(answer).trim()}`, issue.id);
    await this.chat.addMessage("codex", `${issue.id} is back in the Dev queue.`, issue.id);
    await this.boardChanged();
  }

  /**
   * Answers a development clarification through chat.
   *
   * @param issueId - The issue ID.
   * @param questionId - The pending question ID.
   * @param answer - The user's response.
   * @returns The updated chat state.
   */
  answerChat(issueId: unknown, questionId: unknown, answer: unknown) {
    return this.session.serialize(async () => {
      await this.answerClarification(issueId, questionId, answer, true);
      return this.chatState();
    });
  }

  /**
   * Applies a board action requested by the chat agent.
   *
   * @returns A description of the action's outcome.
   */
  private async useBoardAction(action: BoardAction): Promise<string> {
    if (!action || typeof action !== "object") throw new Error("Expected a board action.");
    if (action.tool === "create") {
      const card = await this.saveIssue({ title: action.title, details: action.details, stage: action.stage });
      return `Created ${card.id} in ${card.stage}.`;
    }
    const issue = this.board.read().find(card => card.id === action.id);
    if (!issue) throw new Error("Card not found.");
    switch (action.tool) {
      case "edit":
        await this.saveIssue({ ...issue, title: action.title ?? issue.title, details: action.details ?? issue.details });
        return `Updated ${issue.id}.`;
      case "move":
        await this.saveIssue({ ...issue, stage: action.stage });
        return `Moved ${issue.id} to ${action.stage}.`;
      case "mark_done":
        await this.testing.recordTestResult(issue.id, undefined);
        return `Marked ${issue.id} done.`;
      case "answer_dev":
        await this.answerClarification(issue.id, action.questionId, action.answer);
        return `Saved the answer for ${issue.id}.`;
      case "feedback":
        if (typeof action.feedback !== "string") throw new Error("Feedback is required.");
        await this.testing.recordTestResult(issue.id, action.feedback);
        return `Added feedback and returned ${issue.id} to Dev.`;
      default:
        throw new Error("Unknown board action.");
    }
  }

  /** Restores the project's default source, board, settings, and conversation state. */
  private async reset() {
    this.session.changed();
    this.chat.cancel();
    this.features.cancel();
    this.testing.cancel();
    await this.development.reset();
    await this.servers.stopAll();
    await this.workspace.reset(["board.json", "settings.json", "chat.jsonl", "screenshots"], async () => {
      await this.settings.writeDefaults();
      await this.store.writeDefaults();
    });
    this.settings.restoreDefaults();
    this.store.restoreDefaults();
    this.chat.clear();
    this.session.changed();
  }

  /**
   * Executes a workflow command for the project.
   *
   * @param command - The requested workflow operation.
   * @param body - The operation's input fields.
   * @returns The updated board state.
   * @throws If the operation is unknown or its input is invalid.
   */
  dispatch(command: string, body: Record<string, unknown>) {
    return this.session.serialize(async () => {
      switch (command) {
        case "playback":
          if (await this.development.setPlaying(body.playing)) await this.testing.queueTestScripts([]);
          break;
        case "stop": this.development.stop(); break;
        case "reset": await this.reset(); break;
        case "test-script": await this.testing.regenerate(body.id); break;
        case "test-check": await this.testing.checkTestStep(body); break;
        case "testing-result": await this.testing.recordTestResult(body.id, body.feedback); break;
        case "skill":
          await this.settings.setSkill(body.stage, body.skill);
          this.session.changed();
          break;
        case "view":
          if (await this.settings.setView(body.view)) this.session.changed();
          break;
        case "issue": await this.saveIssue(body); break;
        default: throw new Error("Unknown board action.");
      }
      return this.boardState();
    });
  }
}

/** The renderer-facing project board state. */
export type BoardState = ReturnType<Manager["boardState"]>;
