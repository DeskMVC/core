import { connect } from "@deskmvc/openai";
import { chatStore } from "./threads.ts";

export const textModel = process.env.OPENAI_TEXT_MODEL?.trim() || "gpt-6.3-astra";

export async function sendMessage(threadId: number | null, prompt: string) {
  const store = await chatStore();
  const saved = threadId === null ? undefined : store.readThread(threadId);
  if (threadId !== null && !saved) return { error: "This thread could not be found." };

  const client = await connect({ timeout: 45_000, maxRetries: 0 });
  const response = await client.responses.create({
    model: textModel,
    input: [...(saved?.thread.messages.slice(-16) ?? []), { role: "user", content: prompt }],
    max_output_tokens: 2048,
    store: false,
  });

  const reply = response.output_text?.trim();
  if (!reply) return { error: "No text came back. Try a shorter request." };

  const previous = saved ? { id: saved.thread.id, revision: saved.revision } : undefined;
  const id = store.saveExchange(previous, prompt, reply);
  const result = store.readThread(id);
  if (!result) return { error: "Could not reopen the saved thread." };
  return { thread: result.thread, threads: store.listThreads() };
}
