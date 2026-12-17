import type { WebContents, WebContentsPrintOptions } from "electron";
export const listPrinters = (contents: WebContents) => contents.getPrintersAsync();
export function print(contents: WebContents, options: WebContentsPrintOptions = {}) {
  return new Promise<void>((resolve, reject) => {
    contents.print(options, (success, reason) => {
      if (success) resolve();
      else reject(new Error(reason));
    });
  });
}
