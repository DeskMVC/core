# System Information

Systeminformation reads hardware and operating-system details such as CPU type, memory, and filesystem capacity. Available fields can vary by platform. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A diagnostics screen can tell users whether a slow import coincides with limited memory or storage. Present numbers in readable units and share a diagnostic report only through the app's normal support workflow.

## Install

```sh
npm install @deskmvc/system-info
```

## Usage

The example reads a snapshot of installed and available memory from the current computer.

```ts
import { mem } from "@deskmvc/system-info";

const memory = await mem();
console.log(memory.total, memory.available);
```

The output contains memory sizes in bytes. Keep device diagnostics local unless the user chooses to share them.
