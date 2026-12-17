# Modbus

Modbus reads and writes values from industrial devices using registers or coils. For Modbus TCP, the unit ID and address identify which value to read on the connected server. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A monitoring tool can display equipment readings using the device's existing register map. Start with a documented read operation, especially if the same device supports control commands.

## Install

```sh
npm install @deskmvc/modbus
```

## Usage

Use an authorized `host`, `unitId`, and register `address` from your equipment's documentation or simulator.

```ts
import { ModbusClient } from "@deskmvc/modbus";

const client = new ModbusClient();
await client.connectTCP(host, { port: 502 });
try {
  client.setID(unitId);
  console.log((await client.readHoldingRegisters(address, 1)).data);
} finally {
  client.close();
}
```

Use an authorized device address and register map. The result contains one holding register.
