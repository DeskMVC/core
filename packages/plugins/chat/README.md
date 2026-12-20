# Chat

The DeskMVC Chat plugin provides three React renderer components. `ChatThread` displays messages, `ChatPrompt` accepts and submits text, and `ChatPanel` combines them in a labeled panel with a scrolling thread and a composer at the bottom.

## When to use it

Use the panel for a desktop assistant or an issue tracker’s conversation area. Use the thread and prompt separately when the transcript and composer belong in different parts of the app. The host supplies messages and handles sending prompts. This lets the same UI work with a local agent, an API, or a human conversation.

## Use a chat panel

Run `pnpm add @deskmvc/chat`. Import the plugin styles in your renderer and place the panel within a DeskMVC `Theme` for the standard appearance. The example below receives messages from its controller and posts prompts to a JSON action. The controller owns the saved thread and returns the updated list.

```tsx
import { useState } from "react";
import { requestJson } from "@deskmvc/mvc";
import { Theme } from "@deskmvc/ui";
import { ChatPanel, type ChatMessage } from "@deskmvc/chat";
import "@deskmvc/chat/styles.css";

export function HelpDesk({ initialMessages }: { initialMessages: ChatMessage[] }) {
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function send(message: string) {
    setLoading(true);
    setError("");
    try {
      setMessages(await requestJson<ChatMessage[]>("/help/send", { message }));
      setDraft("");
    } catch {
      setError("Could not send the message.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Theme>
      <div style={{ height: 400, display: "grid" }}>
        <ChatPanel label="Help desk" thread={{ messages }} promptError={error}
          prompt={{ value: draft, onChange: setDraft, onSubmit: send, loading, readOnly: loading }} />
      </div>
    </Theme>
  );
}
```

The panel displays user messages as compact right-aligned bubbles and assistant replies as inline Markdown content. Author names remain available as accessible labels. The thread scrolls to new messages. **Enter** sends and **Shift+Enter** inserts a newline. Place the panel in a bounded-height flex column or grid, such as an application shell sidebar. The panel fills the available space, keeps the composer at the bottom, and scrolls longer threads independently. Any intermediate flex or grid wrappers should also have a bounded height and allow shrinking with `min-block-size: 0`.

For a custom thread, supply `renderMessage` to change the message layout and `afterMessages` for transient content such as an activity feed. Pass a stable `scrollKey` that changes when a message arrives if your app also updates existing rows in place. The [Codex Kanban example](../../../examples/codex-kanban) uses these props for Codex progress.
