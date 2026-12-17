# Hugging Face

Hugging Face hosts repositories for models and datasets and offers hosted inference. A repository identifies a published model and can include its settings and documentation. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop AI tool can help users discover candidate models before deciding to download one or call a hosted provider. Model availability and licenses vary by repository.

## Install

```sh
npm install @deskmvc/huggingface
```

## Usage

The sample looks for publicly listed models whose repository names match a search term.

```ts
import { listModels } from "@deskmvc/huggingface";

for await (const model of listModels({ search: { query: "sentence-transformers" } })) {
  console.log(model.name);
  break;
}
```

The example prints the first matching public model if one is available.
