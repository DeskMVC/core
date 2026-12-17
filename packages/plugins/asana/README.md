# Asana

Asana organizes tasks into projects and workspaces. An API client retrieves resources that are visible to the authenticated account. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop dashboard can show the projects available to a team before users choose which one to track. A short first page is enough to verify the workspace connection.

## Install

```sh
npm install @deskmvc/asana
```

## Usage

Set `accessToken` for the account and `workspaceId` for a workspace it can read.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { asana } from "@deskmvc/asana";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function runExample() {
  const accessToken = await getSecret("asana-access-token");

  const client = asana.ApiClient.instance;
  client.authentications.token.accessToken = accessToken;
  const projects = new asana.ProjectsApi();
  console.log((await projects.getProjectsForWorkspace(workspaceId, { limit: 5 })).data);
}
```

Use an Asana access token and workspace ID. The response lists up to five visible projects.
