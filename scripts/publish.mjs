import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const registry = "https://registry.npmjs.org";
const npmOptions = [`--registry=${registry}`, `--@deskmvc:registry=${registry}`];
const dryRun = process.argv.includes("--dry-run");

async function readManifest(directory) {
  const path = join(directory, "package.json");
  return { directory, path, data: JSON.parse(await readFile(path, "utf8")) };
}

async function findPackages(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const manifests = await Promise.all(entries.filter(entry => entry.isDirectory()).map(async entry => {
    try {
      return await readManifest(join(directory, entry.name));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      return undefined;
    }
  }));
  return manifests.filter(Boolean);
}

async function releasePackages() {
  const directory = join(root, "packages");
  const packages = [...await findPackages(directory), ...await findPackages(join(directory, "plugins"))];
  const remaining = new Map(packages.map(pkg => [pkg.data.name, pkg]));
  if (remaining.size !== packages.length) throw new Error("Release package names must be unique.");
  for (const { data } of packages) {
    if (!data.name?.startsWith("@deskmvc/") || data.name === "@deskmvc/app" || data.private) {
      throw new Error(`Refusing to release ${data.name ?? "an unnamed package"}.`);
    }
  }

  // The CLI bundles examples that install the rest of the release.
  const cli = remaining.get("@deskmvc/cli");
  remaining.delete("@deskmvc/cli");
  const ordered = [];
  while (remaining.size) {
    const ready = [...remaining.values()].filter(({ data }) =>
      Object.keys({ ...data.dependencies, ...data.optionalDependencies, ...data.peerDependencies })
        .every(name => !remaining.has(name)));
    if (!ready.length) throw new Error("Release packages have a circular dependency.");
    for (const pkg of ready) {
      ordered.push(pkg);
      remaining.delete(pkg.data.name);
    }
  }
  if (cli) ordered.push(cli);
  return ordered;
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
  const packages = await releasePackages();
  const starter = await readManifest(join(root, "packages", "cli", "starter"));
  const highest = packages.map(pkg => pkg.data.version).sort(compareVersions).at(-1);
  const [major, minor] = versionParts(highest);
  const next = `${major}.${minor + 1n}.0`;
  if (!dryRun) {
    const account = run("npm", ["whoami", `--registry=${registry}`, "--fetch-retries=0"], root, "pipe");
    if (account.status !== 0) {
      throw new Error(`Could not authenticate to npmjs.org before publishing.\n${account.stderr.trim()}`);
    }
    console.log(`Publishing ${packages.length} packages from packages/ to npmjs.org as ${account.stdout.trim()}.`);
    const prompt = createInterface({ input: process.stdin, output: process.stdout });
    let version;
    try {
      version = (await prompt.question(`Version to publish publicly to npmjs.com [${next}]: `)).trim() || next;
    } finally {
      prompt.close();
    }
    if (compareVersions(version, highest) < 0) throw new Error(`Version must be at least ${highest}.`);
    for (const pkg of packages) {
      pkg.data.version = version;
      await writeFile(pkg.path, JSON.stringify(pkg.data, null, 2) + "\n");
    }
    starter.data.dependencies["@deskmvc/mvc"] = version;
    starter.data.dependencies["@deskmvc/ui"] = version;
    await writeFile(starter.path, JSON.stringify(starter.data, null, 2) + "\n");
  }

  const artifacts = await mkdtemp(join(tmpdir(), "deskmvc-publish-"));
  try {
    const packed = packages.map(({ directory, data: { name, version } }) => {
      const result = run("pnpm", ["--dir", directory, "pack", "--pack-destination", artifacts]);
      if (result.status !== 0) throw new Error(`Could not pack ${name}.`);

      const tarball = join(artifacts, `${name.slice(1).replace("/", "-")}-${version}.tgz`);
      const target = `${name}@${version}`;
      const contents = run("tar", ["-xOzf", tarball, "package/package.json"], root, "pipe");
      if (contents.status !== 0) throw new Error(`Could not verify the archive for ${target}.`);
      const manifest = JSON.parse(contents.stdout);
      if (manifest.name !== name || manifest.version !== version || manifest.private) {
        throw new Error(`Refusing to publish an unexpected or private archive for ${target}.`);
      }
      return { tarball, target };
    });

    if (dryRun) {
      console.log(`Verified ${packed.length} packages for public npm publishing. No packages were published.`);
      return;
    }

    for (const { tarball, target } of packed) {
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
