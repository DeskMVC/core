import { useEffect, useId, useRef, type ReactNode } from "react";
import { Button } from "./controls";

type Children = { children?: ReactNode };
type Surface = Children & { title: string; open: boolean; onOpenChange: (open: boolean) => void; footer?: ReactNode };

function Modal({ title, open, onOpenChange, footer, children, drawer, alert }: Surface & { drawer?: boolean; alert?: boolean }) {
  const id = useId();
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = modal.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);
  return <dialog className={drawer ? "ui-dialog ui-drawer" : "ui-dialog"} ref={modal}
    aria-labelledby={id} role={alert ? "alertdialog" : undefined}
    onCancel={event => { event.preventDefault(); onOpenChange(false); }}>
    <header><h2 id={id}>{title}</h2></header>
    <div className="ui-dialog-content">{children}</div>
    <footer>{footer ?? <Button onClick={() => onOpenChange(false)}>Close</Button>}</footer>
  </dialog>;
}
/** A modal with native focus management and Escape handling. */
export function Dialog(props: Surface) { return <Modal {...props} />; }
/** A modal confirmation with an explicit cancel and confirm action. */
export function AlertDialog({ confirm = "Confirm", onConfirm, ...props }: Omit<Surface, "footer"> &
  { confirm?: string; onConfirm: () => void }) {
  return <Modal {...props} alert footer={<>
    <Button onClick={() => props.onOpenChange(false)}>Cancel</Button>
    <Button variant="danger" onClick={() => { onConfirm(); props.onOpenChange(false); }}>{confirm}</Button>
  </>} />;
}
/** A modal panel attached to the right edge of the window. */
export function Drawer(props: Surface) { return <Modal {...props} drawer />; }
/** A lightweight non-modal surface triggered by a button. */
export function Popover({ label, children }: Children & { label: string }) {
  const id = useId();
  return <div className="ui-dropdown"><button className="ui-button" type="button" popoverTarget={id}>{label}</button>
    <div id={id} className="ui-flyout ui-popover" popover="auto" role="group" aria-label={label}>{children}</div></div>;
}
/** Supplemental text shown when its trigger is hovered or focused. */
export function Tooltip({ text, children }: Children & { text: string }) {
  const id = useId();
  return <span className="ui-tooltip-anchor" tabIndex={0} aria-describedby={id}>
    {children}<span className="ui-tooltip" role="tooltip" id={id}>{text}</span>
  </span>;
}

type Feedback = Children & { title?: string; tone?: "neutral" | "success" | "warning" | "danger"; onDismiss?: () => void };
function Message({ children, title, tone = "neutral", onDismiss, kind }: Feedback & { kind: "alert" | "toast" | "notification" }) {
  return <div className={`ui-feedback ui-${kind}`} data-tone={tone} role={tone === "danger" ? "alert" : "status"}>
    <div>{title && <strong>{title}</strong>}{children && <div>{children}</div>}</div>
    {onDismiss && <Button size="sm" variant="quiet" onClick={onDismiss}>Dismiss</Button>}
  </div>;
}
/** Inline feedback attached to the surrounding content. */
export function Alert(props: Feedback) { return <Message {...props} kind="alert" />; }
/** Transient feedback that overlays a corner of the window. */
export function Toast({ duration = 5000, ...props }: Feedback & { duration?: number }) {
  useEffect(() => {
    if (!props.onDismiss || duration <= 0) return;
    const timer = setTimeout(props.onDismiss, duration);
    return () => clearTimeout(timer);
  }, [duration, props.onDismiss]);
  return <Message {...props} kind="toast" />;
}
/** Persistent feedback suitable for notification lists. */
export function Notification(props: Feedback) { return <Message {...props} kind="notification" />; }
/** Indicates indeterminate loading with an accessible status. */
export function Spinner({ label = "Loading" }: { label?: string }) {
  return <span className="ui-spinner" role="status" aria-label={label} />;
}
/** Placeholder lines for loading content. */
export function Skeleton({ lines = 3 }: { lines?: number }) {
  return <div className="ui-skeleton" role="status" aria-label="Loading content">
    {Array.from({ length: Math.max(1, Math.min(20, lines)) }, (_, index) => <span key={index} />)}
  </div>;
}
/** A labeled determinate or indeterminate progress bar. */
export function ProgressBar({ value, max = 100, label = "Progress" }: { value?: number; max?: number; label?: string }) {
  return <progress className="ui-progress" aria-label={label} value={value} max={max} />;
}
