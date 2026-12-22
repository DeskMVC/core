import type { TestStep } from "./testing.ts";
import type { IssueScreenshot } from "./screenshots.ts";
import type { Clarification } from "./development.ts";

/** The canonical workflow stage order. */
export const stages = ["Backlog", "Dev", "Testing", "Done"] as const;
/** A valid workflow stage. */
export type Stage = typeof stages[number];
/** A project issue, its workflow status, and its development and testing history. */
export type Issue = {
  id: string;
  title: string;
  details: string;
  stage: Stage;
  /** The issue's position in the development queue. */
  devOrder?: number;
  /** The implementation agent's summary of completed work. */
  implementationSummary?: string;
  /** The issue's manual QA checklist. */
  testScript?: TestStep[];
  /** The completion status of each checklist step. */
  testChecks?: boolean[];
  /** Captured page evidence associated with the issue. */
  screenshots?: IssueScreenshot[];
  /** User feedback from previous testing attempts. */
  feedback?: string[];
  /** IDs of prerequisite issues. */
  dependsOn?: string[];
  /** Whether the issue is a foundation for new development work. */
  blocksDevelopment?: boolean;
  /** The outstanding development question, if any. */
  clarification?: Clarification;
  /** Previous development questions and the user's answers. */
  clarificationAnswers?: { question: string; answer: string }[];
};

/** Shared issue identification and stage-transition operations. */
export class Issues {
  /** Determines whether a value is a valid workflow stage. */
  static isStage(value: unknown): value is Stage {
    return stages.some(stage => stage === value);
  }

  /**
   * Changes an issue's workflow stage and associated stage-specific state.
   *
   * @param issue - The issue to transition.
   * @param stage - The destination stage.
   * @param devOrder - The queue position to assign when entering Dev.
   * @returns The issue in its requested stage.
   */
  static changeStage(issue: Issue, stage: Stage, devOrder: number): Issue {
    if (issue.stage === stage) return issue;
    return {
      ...issue, stage,
      devOrder: stage === "Dev" ? devOrder : undefined,
      clarification: stage === "Dev" ? issue.clarification : undefined,
      testScript: stage === "Testing" ? undefined : issue.testScript,
      testChecks: stage === "Testing" ? undefined : issue.testChecks,
      screenshots: stage === "Done" ? issue.screenshots : undefined,
    };
  }

  /** Returns the next available development queue position. */
  static nextDevOrder(issues: Issue[]) {
    return Math.max(Date.now(), ...issues.map(issue => issue.devOrder ?? 0)) + 1;
  }

  /** Returns the next numeric issue identifier. */
  static nextId(issues: Issue[]) {
    return Math.max(0, ...issues.map(issue => Number(issue.id.slice(3)))) + 1;
  }
}
