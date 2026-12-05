"use client";

import { useEffect, useRef, useState } from "react";

export type SelectOption = {
  value: string;
  label: string;
  meta?: string;
};

type Props = {
  id: string;
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
};

// Dropdown responsif terkunci lebar 100% kontainer, membungkus teks panjang di layar ponsel.
export function SelectField({ id, label, value, options, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const current = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="sf" ref={rootRef}>
      <span className="lbl" id={`${id}-lbl`}>{label}</span>
      <button
        type="button"
        id={id}
        className={`sf-trigger input${open ? " is-open" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${id}-lbl ${id}`}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="sf-val">{current?.label ?? ""}</span>
      </button>
      {open && (
        <div className="sf-menu" role="listbox" aria-labelledby={`${id}-lbl`}>
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                className={`sf-opt${active ? " is-active" : ""}`}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
              >
                <span className="sf-opt-lbl">{opt.label}</span>
                {opt.meta && <span className="sf-opt-meta num">{opt.meta}</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
