# Transformers

Transformers.js runs compatible models in JavaScript. A pipeline packages model loading, input preparation, inference, and result decoding for a task. The DeskMVC package makes these tools available to a main-process model.

## Why use it

For a local text tool, a pipeline can score sentiment or compute embeddings without posting user text to a remote inference endpoint. Plan for the initial model download and local resource use.

## Install

```sh
npm install @deskmvc/transformers
```

## Usage

The sample uses the sentiment-analysis pipeline and a short positive sentence. Internet access may be needed the first time to obtain model files.

```ts
import { pipeline } from "@deskmvc/transformers";

const classify = await pipeline("sentiment-analysis");
console.log(await classify("The update worked well."));
```

The output contains a sentiment label and score. The first call may download model assets to the local cache.
