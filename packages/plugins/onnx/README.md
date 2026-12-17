# ONNX Runtime

ONNX is an interchange format for trained models. ONNX Runtime loads a model and evaluates it using named tensor inputs with specified shapes and element types. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop image or data tool can run a model locally with the same model file used elsewhere in a pipeline. Inspect the expected inputs before preparing data for inference.

## Install

```sh
npm install @deskmvc/onnx
```

## Usage

Set `modelPath` to a compatible ONNX file and use a platform that can load the native runtime.

```ts
import { InferenceSession, Tensor } from "@deskmvc/onnx";

const session = await InferenceSession.create(modelPath);
try {
  console.log(session.inputNames);
} finally {
  await session.release();
}
```

Use a compatible local ONNX model and the installed native runtime. The example lists the names required for input tensors.
