export interface AgentDefinition {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly description: string;
  readonly inspiration: {
    readonly name: string;
    readonly years: string;
    readonly description: string;
  };
  readonly responsibilities: readonly string[];
  readonly skill: string;
  readonly avatar: string;
}

export interface AgentRunOptions {
  readonly context?: string;
  readonly signal?: AbortSignal;
}

export interface AgentInvocation extends AgentRunOptions {
  readonly agent: AgentDefinition;
  readonly instructions: string;
  readonly task: string;
}

export type AgentRunner<Result> = (invocation: AgentInvocation) => Promise<Result> | Result;
