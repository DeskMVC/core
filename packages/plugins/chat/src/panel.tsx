import { Chat, PromptInput } from "@deskmvc/ui";
import type { ComponentProps } from "react";

export type ChatPanelProps = {
  label?: string;
  className?: string;
  thread: Omit<ComponentProps<typeof Chat>, "children">;
  prompt: ComponentProps<typeof PromptInput>;
  promptError?: string;
};

/** A labeled conversation panel with a scrolling thread and a prompt at the bottom. */
export function ChatPanel({ label = "Chat", className, thread, prompt, promptError }: ChatPanelProps) {
  return (
    <aside aria-label={label} className={className ? `deskmvc-chat-panel ${className}` : "deskmvc-chat-panel"}>
      <Chat {...thread} />
      <div className="deskmvc-chat-composer">
        {promptError && <p className="deskmvc-chat-error" role="alert">{promptError}</p>}
        <PromptInput {...prompt} />
      </div>
    </aside>
  );
}
