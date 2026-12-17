# gRPC

gRPC defines remote operations and message types, commonly in Protocol Buffer files. The loader reads a definition so JavaScript can work with its services. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A DeskMVC app can use an existing backend's service contract rather than maintaining its own copy of each message shape. Loading the definition first lets you inspect what the contract exposes.

## Install

```sh
npm install @deskmvc/grpc
```

## Usage

Set `protoPath` to an existing `.proto` file. Provide include directories if its imports are located outside the file's directory.

```ts
import { loadSync, loadPackageDefinition } from "@deskmvc/grpc";

const services = loadPackageDefinition(loadSync(protoPath));
console.log(Object.keys(services));
```

Pass a .proto file describing your service. The output lists the top-level names present in that definition.
