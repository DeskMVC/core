# InfluxDB

InfluxDB stores time-series measurements, which are values associated with timestamps. Points can also carry tags for filtering or grouping. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A temperature monitor can save measurements as they arrive and display a chart later. The data model suits queries over time ranges or groups of sensors.

## Install

```sh
npm install @deskmvc/db-influxdb
```

## Usage

Use an InfluxDB 2 endpoint, organization, bucket, and token with write access. The example writes one temperature measurement, so run it against an appropriate bucket.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { InfluxDB, Point } from "@deskmvc/db-influxdb";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function writeTemperature() {
  const token = await getSecret("influxdb-token");

  const writer = new InfluxDB({ url: endpoint, token }).getWriteApi(org, bucket);
  writer.writePoint(new Point("temperature").floatField("celsius", 19.5));
  await writer.close();
}
```

Pass an InfluxDB 2 endpoint, organization, bucket and write token. Closing the writer flushes the temperature measurement.
