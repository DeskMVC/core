import { connect } from "@deskmvc/openai";
import type { Effort } from "./options.ts";
import { chatStore } from "./threads.ts";

export async function sendMessage(threadId: number | null, prompt: string, model: string, effort: Effort) {
  const store = await chatStore();
  const saved = threadId === null ? undefined : store.readThread(threadId);
  if (threadId !== null && !saved) return { error: "This thread could not be found." };

  const extended = effort === "high" || effort === "xhigh" || effort === "max";
  const client = await connect({ timeout: extended ? 180_000 : 60_000, maxRetries: 0 });
  const response = await client.responses.create({
    model,
    reasoning: effort === "default" ? undefined : { effort },
    input: [...(saved?.thread.messages.slice(-16) ?? []), { role: "user", content: prompt }],
    max_output_tokens: extended ? 25_000 : 8_192,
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
