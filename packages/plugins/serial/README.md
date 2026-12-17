# Serial Port

A serial port transfers a stream of bytes to and from a device. Both sides need matching settings such as the baud rate. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop hardware utility can let the user choose the connected scale, microcontroller, or instrument before it sends any commands. Listing ports first helps avoid guessing at a device path.

## Install

```sh
npm install @deskmvc/serial
```

## Usage

Connect a device and make sure your system exposes its serial port and grants the app permission to access it.

```ts
import { SerialPort } from "@deskmvc/serial";

console.log((await SerialPort.list()).map((port) => port.path));
```

The result lists visible serial port paths. Open a selected port with the baud rate and settings expected by the device.
