const reasoningEfforts = ["low", "medium", "high", "xhigh", "max"] as const;
export type Effort = "default" | "none" | (typeof reasoningEfforts)[number];
export type ModelOption = { id: string; label: string; efforts: readonly Effort[] };

const withNone = ["default", "none", ...reasoningEfforts] as const;
const withReasoning = ["default", ...reasoningEfforts] as const;

export const defaultModel = process.env.OPENAI_TEXT_MODEL?.trim() || "gpt-6-luna";

export const models: ModelOption[] = [
  { id: "gpt-6-luna", label: "GPT-6 Luna", efforts: withNone },
  { id: "gpt-6.1-terra", label: "GPT-6.1 Terra", efforts: withNone },
  { id: "gpt-6.2-sol", label: "GPT-6.2 Sol", efforts: withReasoning },
  { id: "gpt-6.3-astra", label: "GPT-6.3 Astra", efforts: withReasoning },
];

if (!models.some(model => model.id === defaultModel)) {
  models.push({ id: defaultModel, label: defaultModel, efforts: ["default"] });
}
