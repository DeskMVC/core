import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const registry = "https://registry.npmjs.org";
const npmOptions = [`--registry=${registry}`, `--@deskmvc:registry=${registry}`];
const directories = [
  "state",
  "mvc",
  "plugins/workspace",
  "plugins/db-sqlite",
  "plugins/db-mysql",
  "plugins/db-postgres",
  "plugins/db-mongodb",
  "plugins/db-sqlserver",
  "plugins/db-mariadb",
  "plugins/db-redis",
  "plugins/db-valkey",
  "plugins/db-duckdb",
  "plugins/db-oracle",
  "plugins/firebase-web",
  "plugins/firebase-admin",
  "plugins/github",
  "plugins/openai",
  "plugins/ui-charts",
  "ui",
  "cli",
];

async function readManifest(directory) {
  const path = join(directory, "package.json");
  return { directory, path, data: JSON.parse(await readFile(path, "utf8")) };
}

function versionParts(version) {
  if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)) {
    throw new Error(`Expected a version such as 1.2.0, received "${version}".`);
  }
  return version.split(".").map(part => BigInt(part));
}

function compareVersions(a, b) {
  const other = versionParts(b);
  const difference = versionParts(a).map((part, i) => part - other[i])
    .find(part => part !== 0n);
  return difference === undefined ? 0 : difference > 0n ? 1 : -1;
}

function run(command, args, cwd = root, stdio = "inherit") {
  const result = spawnSync(command, args, {
    cwd,
    stdio,
    encoding: "utf8",
    shell: process.platform === "win32",
  });
  if (result.error) throw result.error;
  return result;
}

async function publish() {
  const packages = await Promise.all(directories.map(directory =>
    readManifest(join(root, "packages", directory)),
  ));
  const starter = await readManifest(join(root, "packages", "cli", "starter"));
  const highest = packages.map(pkg => pkg.data.version).sort(compareVersions).at(-1);
  const [major, minor] = versionParts(highest);
  const next = `${major}.${minor + 1n}.0`;
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  let version;
  try {
    version = (await prompt.question(`Version to publish publicly to npmjs.com [${next}]: `)).trim() || next;
  } finally {
    prompt.close();
  }
  if (compareVersions(version, highest) < 0) {
    throw new Error(`Version must be at least ${highest}.`);
  }

  const artifacts = await mkdtemp(join(tmpdir(), "deskmvc-publish-"));
  try {
    for (const pkg of packages) {
      pkg.data.version = version;
      await writeFile(pkg.path, JSON.stringify(pkg.data, null, 2) + "\n");
    }
    starter.data.dependencies["@deskmvc/mvc"] = version;
    starter.data.dependencies["@deskmvc/ui"] = version;
    await writeFile(starter.path, JSON.stringify(starter.data, null, 2) + "\n");

    for (const pkg of packages) {
      const result = run("pnpm", ["pack", "--pack-destination", artifacts], pkg.directory);
      if (result.status !== 0) throw new Error(`Could not pack ${pkg.data.name}.`);
    }

    for (const pkg of packages) {
      const { name } = pkg.data;
      const tarball = join(artifacts, `${name.slice(1).replace("/", "-")}-${version}.tgz`);
      const target = `${name}@${version}`;
      // A retry can reuse a version if the tarball already on npm is identical.
      const existing = run("npm", ["view", target, "dist.integrity", "--json",
        "--fetch-retries=0", ...npmOptions], root, "pipe");
      if (existing.status === 0 && existing.stdout.trim()) {
        const integrity = "sha512-" + createHash("sha512").update(await readFile(tarball)).digest("base64");
        if (JSON.parse(existing.stdout) !== integrity) {
          throw new Error(`${target} already exists on npm with different contents. Choose a new version.`);
        }
        console.log(`${target} is already published.`);
        continue;
      }
      if (existing.status !== 0 && !existing.stderr.includes("E404")) {
        throw new Error(`Could not check ${target} on npm.\n${existing.stderr.trim()}`);
      }
      const result = run("npm", ["publish", tarball, "--access=public", ...npmOptions]);
      if (result.status !== 0) throw new Error(`Could not publish ${target}.`);
    }
  } finally {
    await rm(artifacts, { recursive: true, force: true });
  }
}

try {
  await publish();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
