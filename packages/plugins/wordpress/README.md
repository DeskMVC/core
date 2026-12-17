# WordPress

WordPress makes posts, pages, and media accessible through its REST API. Public post endpoints can often be read without an authenticated account. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop content tool can load a short list of recent article titles so users can choose a post to review. Use the API endpoint actually exposed by your site.

## Install

```sh
npm install @deskmvc/wordpress
```

## Usage

Set `endpoint` to the site's REST root, such as its `/wp-json` URL. The sample queries the public posts collection.

```ts
import { WordPress } from "@deskmvc/wordpress";

const client = new WordPress({ endpoint });
console.log((await client.posts().perPage(5)).map((post: { title: { rendered: string } }) => post.title.rendered));
```

Pass the site's WordPress REST API endpoint. The example lists up to five public post titles.
