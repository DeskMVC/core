import { createRequire } from "node:module";
import { accessSync, constants, readFileSync, realpathSync } from "node:fs";
import { dirname, join, relative, isAbsolute } from "node:path";
import { cp, mkdir, symlink, readdir, readlink, realpath, readFile, writeFile, unlink, rm, lstat } from "node:fs/promises";

/** Resolve installed package versions without consulting the registry. */
export function installedPackages(projectRoot, names) {
  const require = createRequire(join(projectRoot, "package.json"));
  return names.map(name => {
    let manifest;
    try { manifest = require.resolve(`${name}/package.json`); }
    catch {
      let directory = dirname(require.resolve(name));
      while (directory !== dirname(directory)) {
        try {
          const file = join(directory, "package.json");
          if (JSON.parse(readFileSync(file, "utf8")).name === name) { manifest = file; break; }
        } catch (error) { if (error.code !== "ENOENT") throw error; }
        directory = dirname(directory);
      }
    }
    if (!manifest) throw new Error(`Cannot locate manifest for ${name}.`);
    const metadata = JSON.parse(readFileSync(manifest, "utf8"));
    return { name, version: metadata.version, root: realpathSync(dirname(manifest)), peers: metadata.peerDependencies ?? {} };
  });
}

export async function provisionDependencies(projectRoot, packages) {
  const created = [];
  try {
    for (const pkg of packages) {
      if (!/^(?:@[\w.-]+\/)?[\w.-]+$/.test(pkg.name) || pkg.name.split("/").some(part => part === "." || part === "..")) throw new Error("Invalid package name.");
      const destination = join(projectRoot, "node_modules", pkg.name);
      const root = await realpath(pkg.root);
      await mkdir(dirname(destination), { recursive: true });
      const existing = await realpath(destination).catch(error => {
        if (error.code !== "ENOENT") throw error;
      });
      if (existing === root) continue;
      await symlink(root, destination, process.platform === "win32" ? "junction" : "dir");
      created.push(destination);
    }
  } catch (error) {
    await Promise.all(created.map(path => unlink(path)));
    throw error;
  }
}

async function verifyRelocatable(path, root) {
  const stats = await lstat(path);
  if (stats.isSymbolicLink()) {
    const target = await readlink(path);
    const resolved = relative(root, await realpath(path));
    if (isAbsolute(target) || isAbsolute(resolved) || resolved === ".." || resolved.startsWith("../") || resolved.startsWith("..\\")) {
      throw new Error(`Non-relocatable link: ${path}`);
    }
  } else if (stats.isDirectory()) {
    for (const name of await readdir(path)) await verifyRelocatable(join(path, name), root);
  }
}

/** Preserve relative framework links when copying an Electron distribution. */
export async function copyElectronRuntime(source, destination) {
  const root = await realpath(source);
  await verifyRelocatable(root, root);
  await mkdir(destination, { recursive: false });
  try {
    for (const name of await readdir(root)) {
      await cp(join(root, name), join(destination, name), { recursive: true, verbatimSymlinks: true, force: false, errorOnExist: true });
    }
  } catch (error) {
    await rm(destination, { recursive: true, force: true });
    throw error;
  }
}

/** Export the standard application source and pin the supplied installed package versions. */
export async function exportProjectSource(source, destination, packages = []) {
  const root = await realpath(source);
  const manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
  if (manifest.main === "node_modules/@deskmvc/mvc/desktop.ts") manifest.main = "node_modules/@deskmvc/mvc/desktop.js";
  const versions = new Map(packages.map(pkg => [pkg.name, pkg.version]));
  for (const field of ["dependencies", "devDependencies", "optionalDependencies"]) {
    for (const name of Object.keys(manifest[field] ?? {})) {
      if (versions.has(name)) manifest[field][name] = versions.get(name);
      else if (/^(?:workspace:|file:|link:)/.test(manifest[field][name])) throw new Error(`Missing installed version for ${name}.`);
    }
  }
  await mkdir(destination, { recursive: false });
  try {
    for (const name of ["app.ts", "app", "public", "desktop.mjs", "desktop.js", "tsconfig.json", "vite.config.ts", "forge.config.mjs", "forge.config.cjs", "README.md", ".gitignore", ".agents"]) {
      const path = join(root, name);
      try { await lstat(path); }
      catch (error) {
        if (error.code === "ENOENT" && name !== "app" && name !== "app.ts") continue;
        throw error;
      }
      await verifyRelocatable(path, root);
      await cp(path, join(destination, name), { recursive: true, verbatimSymlinks: true });
    }
    await writeFile(join(destination, "package.json"), JSON.stringify(manifest, null, 2) + "\n");
  } catch (error) {
    await rm(destination, { recursive: true, force: true });
    throw error;
  }
}

/** Resolve the actual Electron executable from the application's installed runtime. */
export function resolveElectronExecutable(projectRoot) {
  const [electron] = installedPackages(projectRoot, ["electron"]);
  const executable = readFileSync(join(electron.root, "path.txt"), "utf8").trim();
  if (!executable || isAbsolute(executable) || executable.split(/[\\/]/).includes("..")) throw new Error("Invalid installed Electron executable path.");
  const path = realpathSync(join(electron.root, "dist", executable));
  accessSync(path, constants.X_OK);
  return path;
}

/** Forge distribution configuration for standalone and managed-host apps. */
export function createForgeConfig({ appName, bundleId, authors, projectRoot = process.cwd(), host = false, outDir }) {
  if (!/^[a-zA-Z0-9_-]+$/.test(appName) || !bundleId || !authors) throw new Error("Expected app name, bundle ID and installer authors.");
  return {
    ...(outDir ? { outDir } : {}),
    packagerConfig: { asar: false, appBundleId: bundleId },
    makers: [
      { name: "@electron-forge/maker-dmg", platforms: ["darwin"] },
      { name: "@electron-forge/maker-zip", platforms: ["darwin"] },
      { name: "@electron-forge/maker-squirrel", platforms: ["win32"], config: { name: appName, authors } },
    ],
    ...(host ? { hooks: {
      async packageAfterPrune(_config, buildPath) {
        resolveElectronExecutable(projectRoot);
        const [electron] = installedPackages(projectRoot, ["electron"]);
        await copyElectronRuntime(electron.root, join(buildPath, "node_modules", "electron"));
      },
    } } : {}),
  };
}

/** Retain the managed host's compiler and testing dependencies during packaging. */
export function retainHostToolchain(manifest) {
  const result = { ...manifest, dependencies: { ...manifest.dependencies }, devDependencies: { ...manifest.devDependencies } };
  for (const [name, version] of Object.entries(result.devDependencies)) {
    if (name === "electron" || name.startsWith("@electron-forge/")) continue;
    result.dependencies[name] = version;
    delete result.devDependencies[name];
  }
  return result;
}
