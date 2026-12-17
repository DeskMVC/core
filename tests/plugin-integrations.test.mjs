import assert from "node:assert/strict";
import { test } from "node:test";
import { renderBarcode, QRCode } from "../packages/plugins/barcode/src/index.ts";
import { createEpub } from "../packages/plugins/epub/src/index.ts";
import { probe, transcode } from "../packages/plugins/ffmpeg/src/index.ts";
import { createValidator } from "../packages/plugins/json-schema/src/index.ts";
import { print } from "../packages/plugins/printing/src/index.ts";
import {
  parseINI,
  parseTOML,
  parseYAML,
  stringifyINI,
  stringifyTOML,
  stringifyYAML,
} from "../packages/plugins/structured-data/src/index.ts";

test("barcode adapters generate PNG images", async () => {
  const signature = Buffer.from("89504e470d0a1a0a", "hex");
  const qr = await QRCode.toBuffer("inventory:item-4");
  const barcode = await renderBarcode({ bcid: "code128", text: "inventory:item-4" });
  assert.deepEqual(qr.subarray(0, 8), signature);
  assert.deepEqual(barcode.subarray(0, 8), signature);
});

test("the EPUB adapter exposes a callable generator and writes an EPUB archive", async () => {
  const book = await createEpub({ title: "Inventory", author: "Taylor" }, [
    { title: "Report", content: "<p>Four notebooks.</p>" },
  ]);
  assert.equal(Buffer.from(book).subarray(0, 4).toString("hex"), "504b0304");
});

test("configuration adapters preserve string settings across formats", () => {
  const data = { theme: "dark" };
  assert.equal(parseYAML(stringifyYAML(data)).theme, "dark");
  assert.equal(parseTOML(stringifyTOML(data)).theme, "dark");
  assert.equal(parseINI(stringifyINI(data)).theme, "dark");
});

test("JSON schema validation includes the documented email format", () => {
  const validate = createValidator().compile({ type: "string", format: "email" });
  assert.equal(validate("person@example.org"), true);
  assert.equal(validate("missing-at-sign"), false);
});

test("printing forwards options and rejects Electron print failures", async () => {
  const options = { printBackground: true };
  await print(
    {
      print(passedOptions, respond) {
        assert.equal(passedOptions, options);
        respond(true, "");
      },
    },
    options,
  );
  await assert.rejects(
    print({ print: (_options, respond) => respond(false, "Printer unavailable") }),
    /Printer unavailable/,
  );
});

test("media adapters can run an explicitly selected binary with literal arguments", async () => {
  const args = ["-e", "console.log(process.argv[1])", "inventory report"];
  assert.equal((await probe(args, process.execPath)).stdout, "inventory report");
  assert.equal((await transcode(args, process.execPath)).stdout, "inventory report");
});
