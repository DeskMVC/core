# Local Search

MiniSearch builds an in-memory full-text index of selected fields in JavaScript records. Search results identify matching records by their IDs. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A notes app can search titles as the user types without sending text to an external service. For a local collection, you can rebuild the index from the notes or update it when a title changes.

## Install

```sh
npm install @deskmvc/local-search
```

## Usage

The sample indexes one record by its title, then looks up a word from that title.

```ts
import { MiniSearch } from "@deskmvc/local-search";

const index = new MiniSearch({ fields: ["title"] });
index.add({ id: 1, title: "Winter inventory" });
console.log(index.search("winter").map((hit) => hit.id));
```

The search returns document ID 1. Reuse the index for future queries and update it when documents change.
