"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { norm, sameText } from "@/lib/format";

export type Option = { value: string; label: string; meta?: string };

type Props = {
  id: string;
  name: string;
  label: string;
  /** Label tetap dibaca pembaca layar, hanya tidak tampil. */
  hideLabel?: boolean;
  placeholder: string;
  options: Option[];
  empty: string;
  clearLabel: string;
  /** strict: hanya menerima nilai dari daftar (teks bebas dikembalikan saat blur). */
  strict?: boolean;
  defaultValue?: string;
  limit?: number;
  onChange?: (value: string, typing: boolean) => void;
};

function highlight(label: string, q: string): ReactNode {
  const i = q ? label.toLowerCase().indexOf(q.toLowerCase()) : -1;
  if (i < 0) return label;
  return <>{label.slice(0, i)}<mark>{label.slice(i, i + q.length)}</mark>{label.slice(i + q.length)}</>;
}

// Combobox yang bisa dicari, pola ARIA 1.2 (role=combobox + listbox + aria-activedescendant).
export function Combobox({ id, name, label, hideLabel, placeholder, options, empty, clearLabel, strict, defaultValue = "", limit = 60, onChange }: Props) {
  const [text, setText] = useState(defaultValue);
  const [committed, setCommitted] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = `${id}-list`;
  const indexed = useMemo(() => options.map((o) => ({ ...o, n: norm(o.label) })), [options]);
  const raw = text.trim();
  const { items, rest } = useMemo(() => {
    const q = norm(raw);
    const starts: Option[] = [], contains: Option[] = [];
    for (const o of indexed) {
      const at = q ? o.n.indexOf(q) : 0;
      if (at === 0) starts.push(o);
      else if (at > 0) contains.push(o);
    }
    const all = starts.concat(contains);
    return { items: all.slice(0, limit), rest: Math.max(0, all.length - limit) };
  }, [indexed, raw, limit]);

  useEffect(() => {
    const typed = (document.getElementById(id) as HTMLInputElement | null)?.value ?? "";
    if (typed && typed !== defaultValue) setText(typed); // eslint-disable-line react-hooks/set-state-in-effect
  }, [id, defaultValue]);

  useEffect(() => {
    if (active >= 0) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, listId]);

  const show = () => { setOpen(true); setActive(-1); };
  const close = () => { setOpen(false); setActive(-1); };
  const choose = (o: Option) => { setText(o.value); setCommitted(o.value); close(); onChange?.(o.value, false); };
  const reset = () => { setText(""); setCommitted(""); onChange?.("", false); };

  return (
    <div className={`cb${open ? " open" : ""}${text ? " has-value" : ""}`}>
      <label className={hideLabel ? "vh" : "lbl"} htmlFor={id} id={`${id}-lbl`}>{label}</label>
      <div className="cb-box">
        <input
          className="input"
          id={id}
          name={strict ? undefined : name}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          value={text}
          onFocus={show}
          onClick={() => { if (!open) show(); }} // input yang sudah fokus tidak memicu focus lagi
          onChange={(e) => { setText(e.target.value); setOpen(true); setActive(-1); if (!strict) onChange?.(e.target.value.trim(), true); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              if (!open) setOpen(true);
              if (items.length) setActive((a) => (a + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length);
            } else if (e.key === "Enter" && open && active >= 0) {
              e.preventDefault();
              choose(items[active]);
            } else if (e.key === "Escape") {
              if (open) { e.preventDefault(); close(); } else if (text) reset();
            } else if (e.key === "Tab") close();
          }}
          onBlur={() => {
            close();
            if (!strict) return;
            const hit = options.find((o) => sameText(o.label, text));
            if (hit) { setText(hit.value); setCommitted(hit.value); if (hit.value !== committed) onChange?.(hit.value, false); }
            else if (raw) setText(committed);
            else if (committed) reset();
          }}
        />
        {strict && <input type="hidden" name={name} value={committed} />}
        <button className="cb-clear" type="button" aria-label={clearLabel} onClick={() => { reset(); document.getElementById(id)?.focus(); }}>×</button>
        <ul className="cb-list" id={listId} role="listbox" aria-labelledby={`${id}-lbl`} onMouseDown={(e) => e.preventDefault()}>
          {items.length === 0 && <li className="cb-note" role="presentation">{empty}</li>}
          {items.map((o, i) => (
            <li key={o.value} role="option" id={`${listId}-${i}`} aria-selected={i === active} onClick={() => choose(o)}>
              <span>{highlight(o.label, raw)}</span>
              {o.meta && <small>{o.meta}</small>}
            </li>
          ))}
          {rest > 0 && <li className="cb-note" role="presentation">{rest.toLocaleString("id-ID")} pilihan lain. Ketik lebih spesifik.</li>}
        </ul>
      </div>
    </div>
  );
}
