# Docker

Docker runs apps inside containers. Dockerode sends requests to the local or remote Docker daemon, which tracks containers, images, and related resources. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A developer dashboard can show which local services are running before opening a project. Access to the daemon controls what the app can see and do.

## Install

```sh
npm install @deskmvc/docker
```

## Usage

Install Docker and start the daemon. The default client in the example uses its default connection settings.

```ts
import { Docker } from "@deskmvc/docker";

const docker = new Docker();
console.log(await docker.listContainers());
```

Use a configured Docker daemon that your account is authorized to access. The result lists running containers.
