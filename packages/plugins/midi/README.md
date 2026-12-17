# MIDI

MIDI is a protocol for musical events such as note presses and controller movement. EasyMIDI exposes the input and output ports visible to your computer. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop controller utility can display detected instruments or map an incoming note or control message to an app action. Connect a device and install any driver it needs before opening a port.

## Install

```sh
npm install @deskmvc/midi
```

## Usage

The read-only example lists MIDI input names using the system's available ports.

```ts
import { getInputs } from "@deskmvc/midi";

console.log(getInputs());
```

The result lists MIDI input device names visible to the process. Close Input or Output instances when finished.
