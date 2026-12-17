# Process Management

Execa runs an external executable and exposes its output and exit status. Passing arguments as an array keeps each value separate, including file paths with spaces. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop app can delegate work to an installed utility and show its progress or errors. Running a known executable from the main process gives the controller a place to handle failures and cancellations.

## Install

```sh
npm install @deskmvc/process
```

## Usage

The example runs the current runtime executable with its version flag.

```ts
import { execa } from "@deskmvc/process";

const result = await execa(process.execPath, ["--version"]);
console.log(result.stdout);
```

The example prints the Node version from the executable it launched. Pass executable arguments as an array.
