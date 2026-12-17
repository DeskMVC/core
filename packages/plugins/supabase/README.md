# Supabase

Supabase provides services built around Postgres, including a table API, authentication, and object storage. Row Level Security policies control which records an end user can access. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop app can share note records across devices while the backend controls access. The publishable client key works with authentication and policies to expose only the records the user may read.

## Install

```sh
npm install @deskmvc/supabase
```

## Usage

Use DeskMVC’s secrets manager in a main-process controller action for any separately required private service credential.

Set `projectUrl` and `publishableKey`. Create a `notes` table with `id` and `title` columns and configure a read policy for the intended users.

```ts
import { createClient } from "@deskmvc/supabase";

const client = createClient(projectUrl, publishableKey);
const { data, error } = await client.from("notes").select("id,title").limit(5);
if (error) throw error;
console.log(data);
```

Use the project's publishable key and configure Row Level Security for access. The example returns up to five visible notes.
