# Llama.cpp

Node Llama CPP runs compatible language models locally through native llama.cpp bindings. The model file contains the weights, and a context holds the state for generation. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A product-search helper can generate text on a machine that already has the model. Memory and hardware affect the model sizes the desktop app can support.

## Install

```sh
npm install @deskmvc/llama-cpp
```

## Usage

Set `modelPath` to a compatible GGUF file. Ensure the target platform can load the package's native runtime before adding the feature to a distribution.

```ts
import { getLlama, LlamaChatSession } from "@deskmvc/llama-cpp";

const llama = await getLlama();
const model = await llama.loadModel({ modelPath });
const context = await model.createContext();
try {
  const session = new LlamaChatSession({ contextSequence: context.getSequence() });
  console.log(await session.prompt("Suggest an inventory report title."));
} finally {
  await context.dispose();
  await model.dispose();
}
```

Pass a compatible local GGUF model file and install the package's native binary for the target system. The example prints generated text.
