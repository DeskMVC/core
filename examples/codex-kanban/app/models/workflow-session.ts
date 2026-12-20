/**
 * Shared operation state for a project's workflow models.
 *
 * Responsible for workflow revisions and serialized project mutations.
 */
export class WorkflowSession {
  /** The current workflow revision. */
  version = 0;
  /** The pending workflow operation queue. */
  private pending = Promise.resolve();

  /** Advances the workflow revision. */
  changed() { this.version++; }

  /**
   * Schedules a project mutation.
   *
   * @param work - The operation to execute within the workflow session.
   * @returns The operation's result.
   */
  serialize<T>(work: () => T | Promise<T>) {
    const result = this.pending.then(work);
    this.pending = result.then(() => {}, () => {});
    return result;
  }
}
