# RSS and Atom

RSS and Atom are feeds that publish recent entries with titles, links, and often dates. This package reads those feeds and can generate its own. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop reader can gather updates from several sites and show them in one list. Feeds are useful when a site publishes updates but offers no dedicated app integration.

## Install

```sh
npm install @deskmvc/rss
```

## Usage

Set `feedUrl` to a working RSS or Atom URL. Show a network or parse error if the server does not return a feed.

```ts
import { FeedReader } from "@deskmvc/rss";

const feed = await new FeedReader().parseURL(feedUrl);
console.log(feed.items.map((item) => item.title));
```

Pass an RSS or Atom feed URL. The result lists article titles for a feed view.
