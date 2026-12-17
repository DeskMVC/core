# Kubernetes

Kubernetes manages workloads in a cluster. A pod is a unit of deployment, and namespaces group resources within a cluster. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop operations view can show pod names and state for the team’s namespace. Reading the current kubeconfig selects the same context the operator uses in other Kubernetes tools.

## Install

```sh
npm install @deskmvc/kubernetes
```

## Usage

Configure a default kubeconfig context with permission to list pods in the `default` namespace. For another namespace, change the request argument.

```ts
import { KubeConfig, CoreV1Api } from "@deskmvc/kubernetes";

const config = new KubeConfig();
config.loadFromDefault();
const api = config.makeApiClient(CoreV1Api);
console.log(
  (await api.listNamespacedPod({ namespace: "default" })).items.map((pod) => pod.metadata?.name),
);
```

The example needs a configured Kubernetes context with permission to list pods. It prints the default namespace's pod names.
