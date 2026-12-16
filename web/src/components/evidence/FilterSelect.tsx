"use client";

import { useEffect, useId, useRef, useState } from "react";

export interface FilterOption {
  value: string;
  label: string;
  /** Right-aligned detail, such as a study count. */
  meta?: string;
}

/**
 * A select drawn in the site's own style, for the GET filter forms.
 *
 * The chosen value travels in a hidden input named `name`, so the form still
 * submits a plain query string. Choosing an option submits the form, the way a
 * filter is expected to behave. Keyboard: Enter, Space or the arrow keys open
 * it; the arrows move, Home and End jump, Enter chooses, Escape closes and
 * returns focus to the button. It follows the ARIA "select-only combobox"
 * pattern, so a screen reader announces it as a list to choose from.
 */
export function FilterSelect({
  name,
  label,
  options,
  defaultValue,
}: {
  name: string;
  label: string;
  options: FilterOption[];
  defaultValue: string;
}) {
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const chosen = options.find((o) => o.value === value) ?? options[0];

  // Close on a click anywhere else.
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  // Keep the active option in view.
  useEffect(() => {
    if (open) document.getElementById(`${id}-o${active}`)?.scrollIntoView({ block: "nearest" });
  }, [open, active, id]);

  const show = () => {
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };

  const choose = (i: number) => {
    const next = options[i];
    setOpen(false);
    buttonRef.current?.focus();
    if (!next || next.value === value) return;
    setValue(next.value);
    // The hidden input must hold the new value before the form reads it.
    if (inputRef.current) inputRef.current.value = next.value;
    inputRef.current?.form?.requestSubmit();
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        show();
      }
      return;
    }
    const last = options.length - 1;
    if (e.key === "ArrowDown") setActive((i) => Math.min(last, i + 1));
    else if (e.key === "ArrowUp") setActive((i) => Math.max(0, i - 1));
    else if (e.key === "Home") setActive(0);
    else if (e.key === "End") setActive(last);
    else if (e.key === "Enter" || e.key === " ") choose(active);
    else if (e.key === "Escape" || e.key === "Tab") {
      if (e.key === "Escape") e.stopPropagation();
      setOpen(false);
      return;
    } else return;
    e.preventDefault();
  };

  return (
    <div ref={rootRef} className="amr-fs flex min-w-0 flex-col gap-1.5">
      <span id={`${id}-l`} className="text-[12px] text-muted">
        {label}
      </span>
      <input ref={inputRef} type="hidden" name={name} value={value} />
      <button
        ref={buttonRef}
        type="button"
        role="combobox"
        aria-labelledby={`${id}-l ${id}-v`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? `${id}-o${active}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKey}
        className="amr-fs-button"
      >
        <span id={`${id}-v`} className="min-w-0 flex-1 truncate text-left">
          {chosen?.label}
        </span>
        <svg aria-hidden="true" viewBox="0 0 12 12" width="12" height="12" className="amr-fs-chevron">
          <path d="M3 4.5 6 7.5l3-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open ? (
        <ul id={`${id}-list`} role="listbox" aria-labelledby={`${id}-l`} className="amr-fs-list">
          {options.map((o, i) => (
            <li
              key={o.value}
              id={`${id}-o${i}`}
              role="option"
              aria-selected={o.value === value}
              data-active={i === active ? "" : undefined}
              onPointerMove={() => i !== active && setActive(i)}
              onClick={() => choose(i)}
              className="amr-fs-option"
            >
              <span className="min-w-0 flex-1">{o.label}</span>
              {o.meta ? <span className="amr-fs-meta">{o.meta}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
