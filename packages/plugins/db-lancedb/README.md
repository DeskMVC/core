# LanceDB

LanceDB stores records alongside vectors and can run similarity searches over those vectors. Its local database can live in a directory managed by the app. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A file browser can keep text embeddings near the documents they describe and find related files without a running database service. The app still needs an embedding model to create the vectors.

## Install

```sh
npm install @deskmvc/db-lancedb
```

## Usage

Set `workspacePath` to the writable database directory. The sample connects and checks which tables are available.

```ts
import { connect } from "@deskmvc/db-lancedb";

const db = await connect(workspacePath);
console.log(await db.tableNames());
```

The output lists the tables in the database directory. Use an existing directory or a path writable by the app.
