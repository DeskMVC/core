import Ajv from "ajv";
import addFormats from "ajv-formats";
import type { Options } from "ajv";
export function createValidator(options?: Options) {
  const validator = new Ajv(options);
  addFormats(validator);
  return validator;
}
