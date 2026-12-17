# Google Workspace

Google Workspace APIs access files, mail, calendars, documents, and spreadsheets through separately authorized services. The Google client library builds a client for each API. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop app can let a user choose a Drive file before importing it. Request only the access needed by that workflow, such as listing file metadata.

## Install

```sh
npm install @deskmvc/google-workspace
```

## Usage

Pass an authenticated Google client as `auth`, with a scope that permits reading Drive metadata.

```ts
import { google } from "@deskmvc/google-workspace";

const drive = google.drive({ version: "v3", auth });
const response = await drive.files.list({ pageSize: 5, fields: "files(id,name)" });
console.log(response.data.files);
```

Supply an authorized Google client with Drive metadata access. The result contains up to five file IDs and names.
