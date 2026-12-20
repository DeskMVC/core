import { ActivityEvents, type Activity } from "./activity.ts";
import { Codex } from "./codex.ts";
import type { SettingsData } from "./settings.ts";
import type { ServerContext } from "./server-testing.ts";
import type { CodexEvent } from "@deskmvc/codex";
import type { Issue } from "./issue.ts";
import type { Board } from "./board.ts";
import type { Workspace } from "./project-workspace.ts";
import type { ProjectInfo } from "./project-info.ts";
import type { Screenshots, IssueScreenshot } from "./screenshots.ts";
import type { BoardAction } from "./board-actions.ts";
import type { WorkflowSession } from "./workflow-session.ts";

/** A message in the project or issue conversation, with optional clarification and screenshot references. */
export type ChatMessage = {
  role: "user" | "codex";
  text: string;
  clarification?: { issueId: string; questionId: string };
  issueId?: string;
  screenshots?: IssueScreenshot[];
};

/** The project and workflow context provided to the chat agent. */
export type ChatContext = {
  issues: Issue[];
  skills: SettingsData["skills"];
  playing: boolean;
  focusedIssueId?: string;
  development: string[];
  testing: string[];
  servers?: ServerContext[];
};

/**
 * The project's conversations and live agent activity.
 *
 * Responsible for message history, prompts, issue threads, and clarification messages.
 */
export class Chat {
  /** Recent messages by conversation ID. The empty ID represents general project chat. */
  private conversations = new Map<string, ChatMessage[]>();
  /** Message revision numbers for individual conversations. */
  private threadSequences = new Map<string, number>();
  /** Live implementation activity associated with issue IDs. */
  private activity: (Activity & { issueId: string })[] = [];
  /** Active agent requests by conversation ID. */
  private chatRequests = new Map<string, AbortController>();
  /** The current chat persistence error, if any. */
  private chatError = "";

  /** The project's issue board. */
  private readonly board: Board;
  /** The workspace containing the chat log. */
  private readonly workspace: Workspace;
  /** The project's captured page evidence. */
  private readonly screenshots: Screenshots;
  /** The project's shared workflow session. */
  private readonly session: WorkflowSession;
  /** The project associated with these conversations. */
  private readonly project: ProjectInfo;
  /** The current workflow context provider for chat requests. */
  private readonly context: (issueId?: string) => ChatContext;
  /** The handler for board actions requested by the chat agent. */
  private readonly onAction: (action: BoardAction) => Promise<string>;

  /** Creates the project's chat service and its board action integration. */
  constructor(board: Board, workspace: Workspace, screenshots: Screenshots,
    session: WorkflowSession, project: ProjectInfo,
    context: (issueId?: string) => ChatContext,
    onAction: (action: BoardAction) => Promise<string>) {
    this.board = board;
    this.workspace = workspace;
    this.screenshots = screenshots;
    this.session = session;
    this.project = project;
    this.context = context;
    this.onAction = onAction;
  }

  /** Cancels all active chat requests. */
  cancel() {
    for (const request of this.chatRequests.values()) request.abort();
    this.chatRequests.clear();
  }

  /** Clears the in-memory conversation history and activity. */
  clear() {
    this.conversations.clear();
    this.threadSequences.clear();
    this.activity = [];
    this.chatError = "";
  }

  /**
   * Records live activity for an issue.
   *
   * @param issue - The issue associated with the activity.
   * @param event - The Codex runtime event.
   */
  recordActivity(issue: Issue, event: CodexEvent) {
    const step = ActivityEvents.activityFromEvent(event);
    if (!step) return;
    const entry = { ...step, id: `${issue.id}:${step.id}`, issueId: issue.id };
    const existing = this.activity.findIndex(item => item.id === entry.id);
    if (existing < 0) {
      this.activity = [...this.activity.slice(-99), entry];
      this.advanceThread(issue.id);
    } else {
      this.activity = this.activity.map((item, index) => index === existing ? entry : item);
    }
    this.session.changed();
  }

  /** Removes live activity for the specified issue. */
  clearActivity(issueId: string) {
    this.activity = this.activity.filter(step => step.issueId !== issueId);
  }

  /** Restores the project's conversation history and outstanding clarification messages. */
  async initialize() {
    for (const message of await this.readChat()) this.rememberMessage(message);
    for (const issue of this.board.read()) {
      const question = issue.clarification;
      if (issue.stage === "Dev" && question && !this.messagesFor(issue.id).some(message => message.clarification?.questionId === question.id)) {
        this.rememberMessage(this.questionMessage(issue.id, question));
      }
    }
  }

  /** Returns the project's persisted chat messages. */
  private async readChat(): Promise<ChatMessage[]> {
    let contents: string;
    try {
      contents = await this.workspace.readText("chat.jsonl");
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === "ENOENT") return [];
      throw error;
    }
    if (contents && !contents.endsWith("\n")) await this.workspace.appendFile("chat.jsonl", "\n");
    return contents.split("\n").flatMap(line => {
      if (!line.trim()) return [];
      try {
        const message = JSON.parse(line) as ChatMessage;
        return typeof message?.text === "string" && (message.role === "user" || message.role === "codex")
          ? [message] : [];
      } catch {
        return [];
      }
    });
  }

  /** Returns the recent messages for an issue or general conversation. */
  private messagesFor(issueId = "") {
    return this.conversations.get(issueId) ?? [];
  }

  /** Returns the current conversation and activity state for the renderer. */
  chatState() {
    const threads = Object.fromEntries(this.board.read().map(issue => [issue.id, {
      messages: this.issueMessages(issue),
      sequence: this.threadSequences.get(issue.id) ?? 0,
      busy: this.chatRequests.has(issue.id),
    }]));
    return {
      messages: this.messagesFor(), threads, activity: this.activity, sequence: this.threadSequences.get("") ?? 0,
      busy: this.chatRequests.size > 0, boardBusy: this.chatRequests.has(""), error: this.chatError, version: this.session.version,
    };
  }

  /**
   * Creates a chat message for a development question.
   *
   * @param issueId - The ID of the issue awaiting clarification.
   * @param clarification - The pending question.
   * @returns The question message.
   */
  questionMessage(issueId: string, clarification: NonNullable<Issue["clarification"]>): ChatMessage {
    return {
      role: "codex",
      issueId,
      text: `${issueId} needs clarification: ${clarification.question}`,
      clarification: { issueId, questionId: clarification.id },
    };
  }

  /** Advances the revision of a conversation. */
  private advanceThread(issueId: string) {
    this.threadSequences.set(issueId, (this.threadSequences.get(issueId) ?? 0) + 1);
  }

  /** Adds a message to the in-memory history. */
  private rememberMessage(message: ChatMessage) {
    const key = message.issueId ?? "";
    this.conversations.set(key, [...this.messagesFor(key).slice(-99), message]);
    this.advanceThread(key);
  }

  /** Adds a message to the project's persisted conversation history. */
  async appendMessage(message: ChatMessage) {
    try {
      await this.workspace.appendFile("chat.jsonl", `${JSON.stringify(message)}\n`);
      this.chatError = "";
    } catch {
      this.chatError = "Could not save the chat log.";
    }
    this.rememberMessage(message);
    this.session.changed();
  }

  /**
   * Adds a message from a user or Codex to the specified conversation.
   *
   * @param role - The message author.
   * @param text - The message content.
   * @param issueId - The optional issue ID for an issue-specific message.
   */
  addMessage(role: ChatMessage["role"], text: string, issueId?: string) {
    return this.appendMessage({ role, text, ...(issueId ? { issueId } : {}) });
  }

  /** Obtains the agent's response and applies any requested board actions. */
  private async respondToChat(request: AbortController, issueId?: string) {
    const key = issueId ?? "";
    try {
      const context = this.context(issueId);
      const result = await Codex.askCodex(context, this.messagesFor(key).slice(-12), request.signal, this.project);
      await this.session.serialize(async () => {
        if (this.chatRequests.get(key) !== request) return;
        await this.addMessage("codex", result.reply, issueId);
        for (const action of result.actions) {
          try {
            await this.addMessage("codex", await this.onAction(action), issueId);
          } catch (failure) {
            await this.addMessage("codex", failure instanceof Error ? failure.message : "Could not perform that board action.", issueId);
          }
        }
        this.chatRequests.delete(key);
        this.session.changed();
      });
    } catch (failure) {
      await this.session.serialize(async () => {
        if (this.chatRequests.get(key) !== request) return;
        this.chatRequests.delete(key);
        await this.addMessage("codex", failure instanceof Error ? failure.message : "Could not answer.", issueId);
      });
    }
  }

  /** Returns the issue's conversation history, including its development and testing history. */
  private issueMessages(issue: Issue) {
    const live = this.messagesFor(issue.id);
    const history: ChatMessage[] = [];
    for (const entry of issue.clarificationAnswers ?? []) {
      if (!live.some(message => message.role === "codex" && message.text.endsWith(entry.question))) {
        history.push({ role: "codex", text: entry.question });
      }
      if (!live.some(message => message.role === "user" && message.text.endsWith(entry.answer))) {
        history.push({ role: "user", text: entry.answer });
      }
    }
    for (const feedback of issue.feedback ?? []) {
      if (!live.some(message => message.role === "user" && message.text === `Testing feedback: ${feedback}`)) {
        history.push({ role: "user", text: feedback });
      }
    }
    if (issue.implementationSummary && !live.some(message => message.text.endsWith(issue.implementationSummary ?? ""))) {
      history.push({ role: "codex", text: issue.implementationSummary });
    }
    const missingScreenshots = issue.screenshots?.filter(screenshot =>
      !live.some(message => message.screenshots?.some(attachment => attachment.id === screenshot.id)));
    if (missingScreenshots?.length) {
      history.push({ role: "codex", text: "Captured screenshots.", issueId: issue.id, screenshots: missingScreenshots });
    }
    return [...history, ...live];
  }

  /**
   * Returns the conversation for an existing issue.
   *
   * @param id - The issue ID.
   * @throws If the issue does not exist.
   */
  issueThread(id: unknown) {
    const issue = this.board.read().find(card => card.id === id);
    if (!issue) throw new Error("Issue not found.");
    return { title: issue.title, messages: this.issueMessages(issue) };
  }

  /**
   * Retrieves a screenshot associated with an issue's conversation.
   *
   * @param issueId - The owning issue ID.
   * @param screenshotId - The ID of the captured evidence.
   * @returns The screenshot, rendered text, and HTML.
   * @throws If the capture does not belong to the issue.
   */
  async readScreenshot(issueId: unknown, screenshotId: unknown) {
    const issue = this.board.read().find(card => card.id === issueId);
    if (!issue || typeof screenshotId !== "string" || !this.issueMessages(issue).some(message =>
      message.screenshots?.some(screenshot => screenshot.id === screenshotId))) {
      throw new Error("Screenshot not found for this issue.");
    }
    return this.screenshots.readScreenshot(screenshotId);
  }

  /**
   * Submits a prompt to the chat agent.
   *
   * @param message - The user's message.
   * @param target - The optional issue ID for issue-specific chat.
   * @returns The current chat state.
   * @throws If the message or issue is invalid, or the conversation already has an active request.
   */
  sendChat(message: unknown, target?: unknown) {
    return this.session.serialize(async () => {
      if (typeof message !== "string" || !message.trim() || message.length > 4_000) {
        throw new Error("Enter a message of up to 4,000 characters.");
      }
      const issue = this.board.read().find(card => card.id === target);
      if (target !== undefined && !issue) throw new Error("Issue not found.");
      const key = issue?.id ?? "";
      if (this.chatRequests.has(key)) throw new Error("Codex is already answering in this thread.");
      const request = new AbortController();
      this.chatRequests.set(key, request);
      await this.addMessage("user", message.trim(), issue?.id);
      void this.respondToChat(request, issue?.id);
      return this.chatState();
    });
  }
}

/** The conversation history for a single issue. */
export type IssueThread = ReturnType<Chat["issueThread"]>;
/** The renderer-facing project chat state. */
export type ChatState = ReturnType<Chat["chatState"]>;
