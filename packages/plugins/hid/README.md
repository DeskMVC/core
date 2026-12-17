# Human Interface Devices

HID is the USB and Bluetooth device class used by many keyboards, controllers, and specialty devices. Node HID lists these devices and can exchange reports with an opened device. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop app can detect a connected controller without knowing its system path in advance. Device-specific report formats are needed when interpreting button or sensor data.

## Install

```sh
npm install @deskmvc/hid
```

## Usage

Connect a supported HID device and confirm the app can enumerate it on your operating system.

```ts
import { devicesAsync } from "@deskmvc/hid";

console.log((await devicesAsync()).map((device) => device.product));
```

The output lists visible HID product names. Open a selected device and close it when finished.
