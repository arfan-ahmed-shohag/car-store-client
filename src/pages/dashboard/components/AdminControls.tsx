import { Children, isValidElement, useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";
import { Listbox, ListboxButton, ListboxOption, ListboxOptions } from "@headlessui/react";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import "./AdminControls.css";

type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "multiple" | "size"> & { label?: string };
type OptionProps = { value?: string | number; disabled?: boolean; children?: ReactNode };

export function AdminSelect({ children, value, onChange, required, disabled, label, id, className, "aria-label": ariaLabel, ...props }: SelectProps) {
  const native = useRef<HTMLSelectElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const generatedId = useId();
  const [accessibleLabel, setAccessibleLabel] = useState(label ?? ariaLabel ?? "");
  const [invalid, setInvalid] = useState(false);
  const selectedValue = String(value ?? "");
  const choices = Children.toArray(children).flatMap((child) => {
    if (!isValidElement<OptionProps>(child) || child.type !== "option") return [];
    const text = Children.toArray(child.props.children).join("");
    return [{ value: String(child.props.value ?? text), label: text, disabled: child.props.disabled }];
  });
  const selected = choices.find((choice) => choice.value === selectedValue);

  useEffect(() => {
    const caption = native.current?.closest("label")?.querySelector(":scope > span")?.textContent?.replace(/\s*\*$/, "").trim();
    setAccessibleLabel(label ?? ariaLabel ?? caption ?? "Choose an option");
  }, [label, ariaLabel]);

  const select = (nextValue: string) => {
    if (!native.current) return;
    native.current.value = nextValue;
    native.current.dispatchEvent(new Event("change", { bubbles: true }));
    setInvalid(false);
  };

  return <span className={`admin-combobox${className ? ` ${className}` : ""}`}>
    <Listbox value={selectedValue} onChange={select} disabled={disabled}>
      <ListboxButton ref={trigger} id={id ?? generatedId} className="admin-combobox__button" aria-label={accessibleLabel || selected?.label} aria-required={required || undefined} aria-invalid={invalid || undefined} aria-describedby={invalid ? `${generatedId}-error` : undefined}>
        <span>{selected?.label ?? "Choose an option"}</span><ChevronDown aria-hidden="true" />
      </ListboxButton>
      <ListboxOptions anchor={{ to: "bottom start", gap: 6, padding: 8 }} portal modal={false} transition className="admin-combobox__options">
        {choices.map((choice) => <ListboxOption key={choice.value} value={choice.value} disabled={choice.disabled} className="admin-combobox__option"><span>{choice.label}</span><Check aria-hidden="true" /></ListboxOption>)}
      </ListboxOptions>
    </Listbox>
    <select {...props} id={`${id ?? generatedId}-native`} className="admin-combobox__native" ref={native} value={value} onChange={(event) => { setInvalid(false); onChange?.(event); }} required={required} disabled={disabled} tabIndex={-1} aria-hidden="true" onInvalid={(event) => {
      event.preventDefault();
      setInvalid(true);
      if (event.currentTarget.form?.querySelector("input:invalid, select:invalid, textarea:invalid") === event.currentTarget) trigger.current?.focus();
    }}>{children}</select>
    {invalid && <span className="admin-combobox__error" id={`${generatedId}-error`} role="alert">Please select {accessibleLabel.toLowerCase()}.</span>}
  </span>;
}

type NumberProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label: string };

export function AdminNumberInput({ label, value, min, max, disabled, readOnly, ...props }: NumberProps) {
  const input = useRef<HTMLInputElement>(null);
  const numericValue = value === "" || value === undefined ? undefined : Number(value);
  const atMinimum = min !== undefined && numericValue !== undefined && numericValue <= Number(min);
  const atMaximum = max !== undefined && numericValue !== undefined && numericValue >= Number(max);

  const step = (direction: 1 | -1) => {
    const element = input.current;
    if (!element) return;
    const previousValue = element.value;
    if (direction === 1) element.stepUp(); else element.stepDown();
    const nextValue = element.value;
    if (previousValue === nextValue) return;
    element.value = previousValue;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(element, nextValue);
    element.dispatchEvent(new Event("input", { bubbles: true }));
  };

  return <span className="admin-number-input">
    <input {...props} ref={input} type="number" value={value} min={min} max={max} disabled={disabled} readOnly={readOnly} className="admin-number-input__input" />
    <span className="admin-number-input__steps">
      <button type="button" aria-label={`Increase ${label.toLowerCase()}`} disabled={disabled || readOnly || atMaximum} onClick={() => step(1)}><ChevronUp aria-hidden="true" /></button>
      <button type="button" aria-label={`Decrease ${label.toLowerCase()}`} disabled={disabled || readOnly || atMinimum} onClick={() => step(-1)}><ChevronDown aria-hidden="true" /></button>
    </span>
  </span>;
}
