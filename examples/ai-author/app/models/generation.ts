import { connect } from "@deskmvc/openai";
import type { Project, Message } from "./projects.ts";

export const model = "gpt-6-luna";

export async function generate(project: Project, task: "outline" | "draft" | "chat", message = "") {
  const context = JSON.stringify({
    title: project.title,
    rules: project.rules,
    instructions: project.instructions,
    skills: project.skills,
    brief: project.brief,
    outline: project.outline,
    draft: project.draft,
  });
  const instructions = [
    "You are the writing assistant for this author's project. Follow the author's rules, instructions and writing skills when creating content.",
    "Use the project context as reference. Return Markdown.",
    task === "outline" ? "Build a complete, structured outline from the project brief and any existing outline. Return only the outline."
      : task === "draft" ? "Write the complete publishable draft based on the outline. Follow its structure and return only the draft."
      : "Help the author with their latest question or writing request.",
  ].join("\n");
  const input: Message[] = [{ role: "user", content: "Project context:\n" + context }];
  if (task === "chat") input.push(...project.messages.slice(-20), { role: "user", content: message });
  else input.push({ role: "user", content: task === "outline" ? "Generate the outline." : "Generate the draft." });

  const client = await connect({ timeout: 180_000, maxRetries: 0 });
  const response = await client.responses.create({ model, instructions, input, max_output_tokens: 16384, store: false });
  const text = response.output_text?.trim();
  if (!text || response.status === "incomplete") throw new Error("Generation did not return complete text. Try again.");
  return text;
}
