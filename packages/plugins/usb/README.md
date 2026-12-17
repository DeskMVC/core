# USB

USB devices identify themselves with properties such as vendor and product IDs. The package exposes a WebUSB-style interface and device discovery for Node. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A hardware settings screen can list detected devices so the user can choose the right one. Device-specific operations still depend on drivers, permissions, and the protocol the hardware supports.

## Install

```sh
npm install @deskmvc/usb
```

## Usage

Connect a USB device and run the example in the main process. The operating system controls which devices the process can see.

```ts
import { usb } from "@deskmvc/usb";

console.log((await usb.getDevices()).map((device) => device.vendorId));
```

The output lists vendor IDs for visible USB devices. Device communication requires OS permissions and the device protocol.
