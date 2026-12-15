import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export async function temporaryDirectory(t) {
  const directory = await mkdtemp(join(tmpdir(), "deskmvc-test-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  return directory;
}
