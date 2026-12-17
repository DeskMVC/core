# GitLab

GitLab hosts code repositories and tracks work such as issues and pipelines. Its API returns project information for an authorized account. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop project dashboard can check which project it is connected to before showing pipeline or issue data. A project lookup is a quick way to verify that the URL and permissions are correct.

## Install

```sh
npm install @deskmvc/gitlab
```

## Usage

Use the GitLab server URL, an authorized token, and the ID of a project you can read.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { Gitlab } from "@deskmvc/gitlab";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function runExample() {
  const token = await getSecret("gitlab-access-token");

  const gitlab = new Gitlab({ host, token });
  console.log((await gitlab.Projects.show(projectId)).name);
}
```

Provide the GitLab site URL, token, and project ID. The output is the project's name.
