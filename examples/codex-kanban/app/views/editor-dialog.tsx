import { useId, useLayoutEffect, useRef, type ReactNode } from "react";

/** A shared modal editor with a title, dismissal control, and supplied content. */
export default function EditorDialog({ title, onDismiss, children, className }: {
  title: string;
  onDismiss?: () => void;
  children: ReactNode;
  className?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog ref={dialog} className={className} aria-labelledby={heading}
      onCancel={event => { event.preventDefault(); onDismiss?.(); }}>
      <header className="editor-title">
        <h2 id={heading}>{title}</h2>
        <button type="button" aria-label={`Close ${title}`} disabled={!onDismiss} onClick={onDismiss}>×</button>
      </header>
      {children}
    </dialog>
  );
}
