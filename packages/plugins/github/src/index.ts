export interface GitHubOptions {
  owner: string;
  repo: string;
  token?: string;
  anonymous?: boolean;
}

export interface PageOptions {
  page?: number;
  perPage?: number;
  signal?: AbortSignal;
}

export interface CommitOptions extends PageOptions {
  sha?: string;
}

export interface IssueOptions extends PageOptions {
  state?: "open" | "closed" | "all";
}

export interface GitHubPage<T> {
  items: T[];
  nextPage?: number;
}

export interface GitHubCommit {
  sha: string;
  html_url: string;
  commit: {
    message: string;
    author: { name: string; email: string; date: string } | null;
  };
}

export interface GitHubIssue {
  number: number;
  title: string;
  state: "open" | "closed";
  body: string | null;
  html_url: string;
  user: { login: string } | null;
  created_at: string;
  updated_at: string;
}

export interface GitHubPullRequest extends GitHubIssue {
  draft: boolean;
  head: { ref: string; sha: string };
  base: { ref: string; sha: string };
}

export class GitHubError extends Error {
  readonly status: number;
  readonly rateLimitRemaining: string | null;
  readonly rateLimitReset: string | null;
  readonly retryAfter: string | null;

  constructor(response: Response) {
    super(`GitHub request failed (HTTP ${response.status})`);
    this.name = "GitHubError";
    this.status = response.status;
    this.rateLimitRemaining = response.headers.get("x-ratelimit-remaining");
    this.rateLimitReset = response.headers.get("x-ratelimit-reset");
    this.retryAfter = response.headers.get("retry-after");
  }
}

const apiOrigin = "https://api.github.com";

function validateRepositorySegment(name: string, value: string) {
  if (!/^[a-zA-Z0-9_.-]+$/.test(value) || value === "." || value === "..") {
    throw new TypeError(`Invalid GitHub repository ${name}`);
  }
}

function nextPageNumber(link: string | null): number | undefined {
  const next = link?.match(/<([^>]+)>;\s*rel="next"/)?.[1];
  if (next) {
    const page = Number(new URL(next, apiOrigin).searchParams.get("page"));
    if (Number.isSafeInteger(page) && page > 0) return page;
  }
}

export function connect({ owner, repo, token, anonymous = false }: GitHubOptions) {
  validateRepositorySegment("owner", owner);
  validateRepositorySegment("name", repo);
  const basePath = `/repos/${owner}/${repo}`;
  const defaults = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };

  async function list<T>(
    endpoint: "commits" | "pulls" | "issues",
    { page = 1, perPage = 30, signal }: PageOptions,
    filters: Record<string, string>,
  ): Promise<GitHubPage<T>> {
    if (!Number.isSafeInteger(page) || page < 1) {
      throw new RangeError("page must be a positive integer");
    }
    if (!Number.isInteger(perPage) || perPage < 1 || perPage > 100) {
      throw new RangeError("perPage must be an integer between 1 and 100");
    }
    const headers = new Headers(defaults);
    if (!anonymous) {
      signal?.throwIfAborted();
      let credential = token;
      if (credential === undefined) {
        const { getSecret } = await import("@deskmvc/mvc/secrets");
        credential = await getSecret("github-token");
      }
      if (credential) headers.set("Authorization", `Bearer ${credential}`);
    }
    const url = new URL(`${basePath}/${endpoint}`, apiOrigin);
    url.search = new URLSearchParams({ ...filters, page: String(page), per_page: String(perPage) }).toString();
    const response = await fetch(url, { headers, signal });
    if (!response.ok) {
      const error = new GitHubError(response);
      await response.body?.cancel();
      throw error;
    }
    return {
      items: await response.json() as T[],
      nextPage: nextPageNumber(response.headers.get("link")),
    };
  }

  return {
    listCommits(options: CommitOptions = {}) {
      return list<GitHubCommit>("commits", options, options.sha ? { sha: options.sha } : {});
    },
    listPullRequests(options: IssueOptions = {}) {
      return list<GitHubPullRequest>("pulls", options, { state: options.state ?? "open" });
    },
    async listIssues(options: IssueOptions = {}) {
      const result = await list<GitHubIssue & { pull_request?: unknown }>(
        "issues", options, { state: options.state ?? "open" },
      );
      return { ...result, items: result.items.filter(issue => !("pull_request" in issue)) };
    },
  };
}
