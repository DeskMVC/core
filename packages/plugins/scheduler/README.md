# Scheduler

Node Cron schedules callbacks using a five-field expression for minute, hour, day of month, month, and day of week. The schedule runs in the application process. The DeskMVC package makes these tools available to a main-process model.

## Why use it

Use it for work tied to a running app, such as refreshing a dashboard each workday. An operating-system service or remote scheduler can handle work that must also run while the app is closed.

## Install

```sh
npm install @deskmvc/scheduler
```

## Usage

The schedule below runs at 9 a.m. Monday through Friday in the runtime's local time zone.

```ts
import { schedule } from "@deskmvc/scheduler";

const task = schedule("0 9 * * 1-5", () => console.log("Refresh reports"));
```

The callback runs at 9 a.m. local time on weekdays while the app is running. Stop it with task.destroy().
