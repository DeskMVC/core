import OpenAI, { type ClientOptions } from "openai";

export type OpenAIOptions = Omit<ClientOptions, "dangerouslyAllowBrowser">;
export type { OpenAI };

/** Create a typed SDK client in a DeskMVC main-process model or other Node.js code. */
export async function connect(options: OpenAIOptions = {}): Promise<OpenAI> {
  if (typeof window !== "undefined" || typeof process === "undefined") {
    throw new Error("The DeskMVC OpenAI plugin must run in the main process.");
  }

  let apiKey = options.apiKey;
  if (apiKey === undefined && !options.workloadIdentity && !options.credential && !options.provider) {
    apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      const { getSecret } = await import("@deskmvc/mvc/secrets");
      apiKey = await getSecret("openai-api-key");
    }
  }

  return new OpenAI({ ...options, apiKey, dangerouslyAllowBrowser: false });
}
