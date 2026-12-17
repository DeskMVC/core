export { parse as parseYAML, stringify as stringifyYAML } from "yaml";
export { parse as parseTOML, stringify as stringifyTOML } from "smol-toml";
import ini from "ini";
export const { parse: parseINI, stringify: stringifyINI } = ini;
