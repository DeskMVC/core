# Jira

Jira stores work items that can be read by a key such as `PROJ-12`. Jira.js exposes the Cloud API to retrieve and manage those items. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop project tool can display the current summary beside a local reference to an issue. Query for a known key to verify access before building a larger list view.

## Install

```sh
npm install @deskmvc/jira
```

## Usage

Use your Jira Cloud `host`, email address, API token, and an `issueKey` your account can read.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { createCloudClient } from "@deskmvc/jira";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function runExample() {
  const apiToken = await getSecret("jira-api-token");

  const jira = createCloudClient({ host, auth: { type: "basic", email, apiToken } });
  console.log((await jira.issues.getIssue({ issueIdOrKey: issueKey })).fields?.summary);
}
```

Pass a Jira Cloud host and credentials permitted to view the issue. The output is its summary.
