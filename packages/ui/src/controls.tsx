import { createContext, useContext, useId, useState, type InputHTMLAttributes, type ReactNode, type Ref, type SyntheticEvent, type TextareaHTMLAttributes, type FormEvent } from "react";
import { Icon, type IconName } from "./content";
import type { Size, Space } from "./layout";
import { opensUp } from "./popup-position.ts";

type Children = { children?: ReactNode };
const Field = createContext<{ id: string; describedBy: string | undefined; invalid: boolean } | null>(null);
type Variant = "default" | "primary" | "quiet" | "danger";
export type ButtonProps = Children & {
  size?: Size; variant?: Variant; disabled?: boolean; loading?: boolean;
  type?: "button" | "submit" | "reset"; onClick?: () => void;
};
/** A text action with optional progress feedback. */
export function Button({ children, size = "md", variant = "default", disabled, loading,
  type = "button", onClick }: ButtonProps) {
  return <button className="ui-button" data-size={size} data-variant={variant} type={type}
    disabled={disabled || loading} aria-busy={loading || undefined} onClick={onClick}>
    {loading && <span className="ui-spinner" aria-hidden="true" />}{children}
  </button>;
}
/** A compact icon-only action with an accessible label. */
export function IconButton({ icon, label, size = "md", disabled, selected, onClick }:
  { icon: IconName; label: string; size?: Size; disabled?: boolean; selected?: boolean; onClick?: () => void }) {
  return <button className="ui-icon-button" data-size={size} aria-label={label} aria-pressed={selected}
    title={label} disabled={disabled} type="button" onClick={onClick}><Icon name={icon} size={size} /></button>;
}
/** Groups related buttons. */
export function ButtonGroup({ children, label = "Actions" }: Children & { label?: string }) {
  return <div className="ui-control-group" role="group" aria-label={label}>{children}</div>;
}
type BooleanControl = { label: string; checked: boolean; onChange: (value: boolean) => void; disabled?: boolean };
/** A pressable two-state action. */
export function Toggle({ label, checked, onChange, disabled }: BooleanControl) {
  return <button className="ui-button" type="button" aria-pressed={checked} disabled={disabled}
    onClick={() => onChange(!checked)}>{label}</button>;
}
/** A labeled native checkbox. */
export function Checkbox({ label, checked, onChange, disabled }: BooleanControl) {
  return <label className="ui-choice"><input type="checkbox" checked={checked} disabled={disabled}
    onChange={event => onChange(event.target.checked)} />{label}</label>;
}
/** A labeled on/off switch. */
export function Switch({ label, checked, onChange, disabled }: BooleanControl) {
  return <label className="ui-choice"><input className="ui-switch" role="switch" type="checkbox"
    checked={checked} disabled={disabled} onChange={event => onChange(event.target.checked)} />{label}</label>;
}

export type Option = { value: string; label: string; disabled?: boolean };
type Choice = { options: readonly Option[]; value: string; onChange: (value: string) => void; label: string; disabled?: boolean };

function Radios({ label, value, options, onChange, disabled, segmented = false }: Choice & { segmented?: boolean }) {
  const name = useId();
  return <fieldset className={segmented ? "ui-segments" : "ui-radio-group"} aria-label={label} disabled={disabled}>
    {!segmented && <legend>{label}</legend>}
    {options.map(option => <label key={option.value} className="ui-choice">
      <input type="radio" name={name} value={option.value} checked={value === option.value}
        onChange={() => onChange(option.value)} disabled={option.disabled} />
      <span>{option.label}</span>
    </label>)}
  </fieldset>;
}
/** Chooses one option with native radio navigation. */
export function RadioGroup(props: Choice) { return <Radios {...props} />; }
/** Presents a small set of mutually exclusive options as a segmented control. */
export function SegmentedControl(props: Choice) { return <Radios {...props} segmented />; }
/** Chooses one option from a native menu. */
export function Select({ label, options, value, onChange, disabled }: Choice) {
  const field = useContext(Field);
  function position(event: SyntheticEvent<HTMLSelectElement>) {
    const select = event.currentTarget;
    select.toggleAttribute("data-open-up", opensUp(select));
  }
  return <select className="ui-input" aria-label={field ? undefined : label} id={field?.id}
    aria-describedby={field?.describedBy} aria-invalid={field?.invalid || undefined} value={value} disabled={disabled}
    onFocus={position} onPointerDown={position} onKeyDown={position}
    onChange={event => onChange(event.target.value)}>
    {options.map(option => <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>)}
  </select>;
}
/** A searchable editable field with suggestions. */
export function Combobox({ label, options, value, onChange, disabled }: Choice) {
  const id = useId();
  const field = useContext(Field);
  return <><input className="ui-input" aria-label={field ? undefined : label} id={field?.id}
    aria-describedby={field?.describedBy} aria-invalid={field?.invalid || undefined} list={id} value={value} disabled={disabled}
    onChange={event => onChange(event.target.value)} />
    <datalist id={id}>{options.filter(option => !option.disabled).map(option => <option key={option.value}
      value={option.value}>{option.label}</option>)}</datalist></>;
}
/** Changes a numeric value within a range. */
export function Slider({ label, value, min = 0, max = 100, step = 1, disabled, onChange }:
  { label: string; value: number; min?: number; max?: number; step?: number; disabled?: boolean; onChange: (value: number) => void }) {
  return <label className="ui-slider"><span>{label}</span><input type="range" value={value}
    min={min} max={max} step={step} disabled={disabled} onChange={event => onChange(event.target.valueAsNumber)} />
    <output>{value}</output></label>;
}

type InputAttributes = InputHTMLAttributes<HTMLInputElement>;
type TextInput = Pick<InputAttributes, "aria-label" | "aria-describedby" | "autoFocus" | "autoComplete" |
  "defaultValue" | "disabled" | "id" | "maxLength" | "minLength" | "name" | "onChange" | "onKeyDown" |
  "pattern" | "placeholder" | "readOnly" | "required" | "value"> & { size?: Size };
type RangeInput = TextInput & Pick<InputAttributes, "min" | "max" | "step">;
type FileAttributes = Pick<InputAttributes, "accept" | "multiple">;

function InputControl({ size = "md", id, kind, ...props }: RangeInput & FileAttributes & { kind: string }) {
  const field = useContext(Field);
  return <input className="ui-input" data-size={size} type={kind} id={id ?? field?.id}
    aria-describedby={field?.describedBy} aria-invalid={field?.invalid || undefined} {...props} />;
}
/** A single-line text input. */
export function Input(props: TextInput) { return <InputControl {...props} kind="text" />; }
/** A search input with native clearing behavior. */
export function SearchInput(props: TextInput) { return <InputControl {...props} kind="search" />; }
/** An input for numeric values and native step controls. */
export function NumberInput(props: RangeInput) { return <InputControl {...props} kind="number" />; }
/** A masked text input with an accessible reveal control. */
export function PasswordInput(props: TextInput) {
  const [visible, setVisible] = useState(false);
  return <div className="ui-control-group">
    <InputControl {...props} kind={visible ? "text" : "password"} />
    <Button size={props.size} variant="quiet" disabled={props.disabled} onClick={() => setVisible(!visible)}>
      {visible ? "Hide" : "Show"}
    </Button>
  </div>;
}
/** A native date input. */
export function DateInput(props: RangeInput) { return <InputControl {...props} kind="date" />; }
/** A native file chooser. */
export function FileInput(props: Omit<TextInput, "value" | "defaultValue"> & FileAttributes) { return <InputControl {...props} kind="file" />; }
/** A multiline text field. */
export function Textarea({ id, rows = 4, ...props }:
  Pick<TextareaHTMLAttributes<HTMLTextAreaElement>, "aria-label" | "aria-describedby" | "autoFocus" |
    "defaultValue" | "disabled" | "id" | "maxLength" | "minLength" | "name" | "onChange" | "onKeyDown" |
    "placeholder" | "readOnly" | "required" | "rows" | "value"> & { ref?: Ref<HTMLTextAreaElement> }) {
  const field = useContext(Field);
  return <textarea className="ui-input" rows={rows} id={id ?? field?.id}
    aria-describedby={field?.describedBy} aria-invalid={field?.invalid || undefined} {...props} />;
}
/** A native form that passes submitted fields as FormData. */
export function Form({ children, label, onSubmit }: Children & { label?: string; onSubmit?: (data: FormData) => void }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit?.(new FormData(event.currentTarget));
  }
  return <form className="ui-form" aria-label={label} onSubmit={submit}>{children}</form>;
}
/** Associates a field with its label, help text, and validation message. */
export function FormField({ label, description, error, id, children }: Children &
  { label: string; description?: string; error?: string; id?: string }) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const descriptionId = description ? `${fieldId}-help` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  return <div className="ui-field">
    <label className="ui-label" htmlFor={fieldId}>{label}</label>
    <Field.Provider value={{ id: fieldId, describedBy: [descriptionId, errorId].filter(Boolean).join(" ") || undefined,
      invalid: Boolean(error) }}>{children}</Field.Provider>
    {description && <small id={descriptionId}>{description}</small>}
    {error && <FieldError id={errorId}>{error}</FieldError>}
  </div>;
}
/** Groups related fields under an optional legend. */
export function FieldGroup({ title, disabled, gap = "md", children }: Children & { title?: string; disabled?: boolean; gap?: Space }) {
  return <fieldset className="ui-field-group" data-gap={gap} disabled={disabled}>
    {title && <legend>{title}</legend>}<div>{children}</div>
  </fieldset>;
}
/** Announces a field validation error. */
export function FieldError({ children, id }: Children & { id?: string }) {
  return <small className="ui-field-error" id={id} role="alert">{children}</small>;
}
