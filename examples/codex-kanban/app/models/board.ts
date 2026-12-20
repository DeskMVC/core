import { Issues, type Issue } from "./issue.ts";
import type { BoardStore } from "./board-store.ts";

/**
 * The project's issue board.
 *
 * Responsible for creating, editing, and resolving clarifications on issues.
 */
export class Board {
  /** The project's persistent board storage. */
  private readonly store: BoardStore;

  /**
   * Creates a board for a project.
   *
   * @param store - The project's board storage.
   */
  constructor(store: BoardStore) {
    this.store = store;
  }

  /** Returns the current collection of board issues. */
  read() { return this.store.read().issues; }

  /**
   * Replaces the board's issue collection.
   *
   * @param issues - The complete collection of issues to save.
   */
  update(issues: Issue[]) { return this.store.update({ issues }); }

  /**
   * Creates or edits a board issue.
   *
   * @param body - The issue title, details, stage, optional existing issue ID,
   *   and optional development blocker setting.
   * @returns The saved issue.
   * @throws If the issue details are invalid or the requested issue does not exist.
   */
  async saveIssue(body: Record<string, unknown>) {
    const issues = this.read();
    const { id, title, details, stage, blocksDevelopment } = body;
    if (typeof title !== "string" || !title.trim() || title.length > 120 ||
        typeof details !== "string" || details.length > 4_000 || !Issues.isStage(stage)) {
      throw new Error("Enter an issue title and valid stage.");
    }
    if (blocksDevelopment !== undefined && typeof blocksDevelopment !== "boolean") {
      throw new Error("Invalid development blocker setting.");
    }
    const nextId = Issues.nextId(issues);
    const previous = issues.find(item => item.id === id);
    const sameDetails = previous?.title === title.trim() && previous.details === details.trim();
    const issue = Issues.changeStage({
      id: previous?.id ?? `KB-${nextId}`, title: title.trim(), details: details.trim(),
      stage: previous?.stage ?? "Backlog", devOrder: previous?.devOrder,
      feedback: previous?.feedback,
      clarification: previous?.clarification,
      clarificationAnswers: previous?.clarificationAnswers,
      implementationSummary: previous?.implementationSummary,
      dependsOn: previous?.dependsOn,
      blocksDevelopment: blocksDevelopment ?? previous?.blocksDevelopment,
      testScript: sameDetails ? previous.testScript : undefined,
      testChecks: sameDetails ? previous.testChecks : undefined,
      screenshots: sameDetails ? previous.screenshots : undefined,
    }, stage, Issues.nextDevOrder(issues));
    if (id !== undefined && !previous) {
      throw new Error("Issue not found.");
    }
    await this.update(id === undefined ? [...issues, issue] : issues.map(item => item.id === id ? issue : item));
    return issue;
  }

  /**
   * Resolves a pending development clarification for an issue.
   *
   * @param issueId - The ID of the issue awaiting clarification.
   * @param questionId - The ID of the pending clarification question.
   * @param answer - The user's response to the question.
   * @returns The issue with its clarification resolved.
   * @throws If the clarification is no longer pending or the answer is invalid.
   */
  async answerClarification(issueId: unknown, questionId: unknown, answer: unknown) {
    const issues = this.read();
    const issue = issues.find(card => card.id === issueId && card.stage === "Dev");
    const clarification = issue?.clarification;
    if (!issue || !clarification || clarification.id !== questionId) {
      throw new Error("This card is no longer waiting for that answer.");
    }
    if (typeof answer !== "string" || !answer.trim() || answer.length > 4_000) {
      throw new Error("Enter an answer of up to 4,000 characters.");
    }
    const response = answer.trim();
    const next: Issue = {
      ...issue,
      devOrder: Issues.nextDevOrder(issues),
      clarification: undefined,
      clarificationAnswers: [...issue.clarificationAnswers ?? [], { question: clarification.question, answer: response }],
    };
    await this.update(issues.map(card => card === issue ? next : card));
    return next;
  }
}
