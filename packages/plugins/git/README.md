# Git

Git tracks changes in a repository and reports how the current working tree differs from the last commit. Simple Git calls the installed Git executable. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A project browser can show users which source files have local edits before they switch branches or generate a patch. A status check reads the checkout without editing its files.

## Install

```sh
npm install @deskmvc/git
```

## Usage

Set `repositoryPath` to an existing Git checkout. Edit a tracked file to see it in the modified list.

```ts
import { simpleGit } from "@deskmvc/git";

const git = simpleGit(repositoryPath);
console.log((await git.status()).modified);
```

Pass the path to an existing Git checkout and have Git installed. The result lists modified tracked files.
