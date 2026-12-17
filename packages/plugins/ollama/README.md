# Ollama

Ollama runs language models on a machine and exposes an API for installed models and inference. Its Node client can reach the local service or another configured instance. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop assistant can offer models that are already installed and make the data path easy to understand. Download size, memory, and processing speed depend on the selected model and machine.

## Install

```sh
npm install @deskmvc/ollama
```

## Usage

Start Ollama locally. Install a model first if you want the example to return a non-empty list.

```ts
import { Ollama } from "@deskmvc/ollama";

const client = new Ollama({ host: "http://127.0.0.1:11434" });
console.log((await client.list()).models.map((model) => model.name));
```

The example lists models installed on a running local Ollama instance.
