import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = process.cwd();
const require = createRequire(join(projectRoot, "package.json"));
const ts = require("typescript");
const configPath = fileURLToPath(new URL("./tsconfig.json", import.meta.url));
const { config, error } = ts.readConfigFile(configPath, ts.sys.readFile);

function report(diagnostics) {
  process.stderr.write(ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCurrentDirectory: () => projectRoot,
    getCanonicalFileName: name => name,
    getNewLine: () => ts.sys.newLine,
  }));
  process.exitCode = 1;
}

if (error) {
  report([error]);
} else {
  const parsed = ts.parseJsonConfigFileContent(config, ts.sys, projectRoot, undefined,
    join(projectRoot, "tsconfig.json"));
  const program = ts.createProgram({
    rootNames: [...parsed.fileNames, fileURLToPath(new URL("./renderer.ts", import.meta.url))],
    options: parsed.options,
    configFileParsingDiagnostics: parsed.errors,
  });
  const diagnostics = ts.getPreEmitDiagnostics(program);
  if (diagnostics.length) report(diagnostics);
}
