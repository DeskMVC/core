# NPM

Pacote resolves npm package specifications and reads their registry manifests. A manifest contains package information such as its resolved name and version. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A dependency inspector can display the version a package request resolves to before the user installs anything. Registry configuration affects the result.

## Install

```sh
npm install @deskmvc/npm
```

## Usage

The sample resolves the name `typescript`. Add a version or tag to look up a specific release or channel.

```ts
import { pacote } from "@deskmvc/npm";

const manifest = await pacote.manifest("typescript");
console.log(manifest.name, manifest.version);
```

The response identifies the TypeScript package version resolved by npm metadata.
