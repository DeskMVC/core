# GitHub

Use `@deskmvc/github` to read commits, pull requests, and issues from a GitHub.com repository. The plugin uses the GitHub REST API and the runtime's built-in `fetch`.

```sh
npm install @deskmvc/github
```

## Use

Call GitHub from a desktop controller action or its model. The first request reads `github-token` from the system keychain. If it's missing, DeskMVC opens a masked prompt and saves the token before making the request.

```ts
import { connect } from "@deskmvc/github";

const github = connect({
  owner: "octocat",
  repo: "Hello-World",
});

const commits = await github.listCommits({ perPage: 10 });
const pullRequests = await github.listPullRequests({ state: "all", perPage: 10 });
const issues = await github.listIssues({ state: "all", perPage: 10 });
```

For unauthenticated access to public repositories, use `connect({ owner, repo, anonymous: true })`. For private repositories, grant the token repository read permissions for Contents, Pull requests, and Issues as needed.

Each method returns `{ items, nextPage }`. Pass `nextPage` as `page` with the same filters to continue, stopping when it is undefined. GitHub's issues endpoint paginates issues and pull requests together. The plugin removes pull requests after fetching each page, so an empty issue page can still have a next page. Pull requests and issues default to `state: "open"`. Pass `sha` to list commits from a branch or commit SHA. Each method accepts an `AbortSignal` as `signal`.

HTTP errors throw `GitHubError` with the status and rate-limit headers when available. A network failure or cancellation propagates the underlying fetch error.
