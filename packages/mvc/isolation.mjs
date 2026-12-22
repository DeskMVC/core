import { realpathSync, readdirSync, lstatSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";

const subpath = path => `(subpath ${JSON.stringify(path)})`;
const literal = path => `(literal ${JSON.stringify(path)})`;

/** Construct an OS-enforced command from trusted host capability settings. */
export function isolatedCommand({ executable, args = [], writableRoots, readRoots = [], readonlyRoots = [], executables = [], network = false }) {
  if (process.platform !== "darwin") throw new Error(`DeskMVC native isolation is unavailable on ${process.platform}.`);
  const canonical = path => {
    if (!isAbsolute(path)) throw new Error("Isolation paths must be absolute.");
    return realpathSync(path);
  };
  const binary = canonical(executable);
  const writes = writableRoots.map(canonical);
  if (!writes.length || writes.some(path => path === "/")) throw new Error("Expected restricted writable roots.");
  const bundle = binary.match(/^(.+\.app)\//)?.[1];
  const commands = executables.map(canonical);
  const readonly = new Set([...readonlyRoots.map(canonical), binary, ...commands, ...(bundle ? [bundle] : [])]);
  // Seatbelt follows directory paths for writes. Reject preexisting hard links
  // in writable roots because a link could share an inode with an outside file.
  function checkWritable(path) {
    if (readonly.has(path)) return;
    const stats = lstatSync(path);
    if (stats.isFile() && stats.nlink > 1) throw new Error(`Isolation writable root contains a hard-linked file: ${path}`);
    if (stats.isDirectory()) for (const entry of readdirSync(path)) checkWritable(join(path, entry));
  }
  for (const path of writes) {
    if (!lstatSync(path).isDirectory()) throw new Error("Isolation writable roots must be directories.");
    checkWritable(path);
  }
  const reads = [...readRoots.map(canonical), ...readonly, ...writes, dirname(binary), ...commands.map(dirname), ...(bundle ? [bundle] : [])];
  const profile = [
    "(version 1)", "(allow default)", ...(network ? [] : ["(deny network*)"]),
    `(deny file-read-data ${["/Users", "/Volumes", "/private/tmp", "/private/var/folders", "/private/var/root"].map(subpath).join(" ")})`,
    `(allow file-read-data ${reads.map(subpath).join(" ")})`,
    "(deny appleevent-send)", "(deny file-write*)",
    `(allow file-write* ${writes.map(subpath).join(" ")} (literal "/dev/null"))`,
    ...(readonly.size ? [`(deny file-write* ${[...readonly].map(subpath).join(" ")})`] : []),
    "(deny process-exec)",
    `(allow process-exec ${[binary, ...commands].map(literal).join(" ")} ${bundle ? subpath(bundle) : ""})`,
  ].join("\n");
  return { executable: "/usr/bin/sandbox-exec", args: ["-p", profile, binary, ...args] };
}
