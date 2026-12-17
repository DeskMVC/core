# GitHub

GitHub hosts code repositories and tracks changes and discussion around them. Use this plugin from a DeskMVC main-process model to build a repository activity view showing recent commits, pull requests, and issues. The plugin calls GitHub's REST API using the runtime's built-in `fetch`.

## Why use it

A project dashboard can show repository activity next to local project files. Pull requests, issues, and commits have different filters and pagination, so the app can request only the activity its view displays.

## Install

```sh
npm install @deskmvc/github
```

## Usage

Call GitHub from a desktop controller action or its model. The example uses the DeskMVC secrets manager to read `github-token` from the system keychain. If it's missing, DeskMVC opens a masked prompt and saves the token before making the request.

```ts
import { connect } from "@deskmvc/github";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function loadRepositoryActivity() {
  const github = connect({
    owner: "octocat",
    repo: "Hello-World",
    token: await getSecret("github-token"),
  });

  const commits = await github.listCommits({ perPage: 10 });
  const pullRequests = await github.listPullRequests({ state: "all", perPage: 10 });
  const issues = await github.listIssues({ state: "all", perPage: 10 });
  return { commits, pullRequests, issues };
}
```

The three requests return the first page of commits, pull requests, and issues. Use each page's items to build a recent-activity view for the selected repository.

For unauthenticated access to public repositories, use `connect({ owner, repo, anonymous: true })`. For private repositories, grant the token repository read permissions for Contents, Pull requests, and Issues as needed.

Each method returns `{ items, nextPage }`. Pass `nextPage` as `page` with the same filters to continue, stopping when it is undefined. GitHub's issues endpoint paginates issues and pull requests together. The plugin removes pull requests after fetching each page, so an empty issue page can still have a next page. Pull requests and issues default to `state: "open"`. Pass `sha` to list commits from a branch or commit SHA. Each method accepts an `AbortSignal` as `signal`.

HTTP errors throw `GitHubError` with the status and rate-limit headers when available. A network failure or cancellation propagates the underlying fetch error.
