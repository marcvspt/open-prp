import { useState, useRef, useEffect, useLayoutEffect, useId } from "react";
import { createPortal } from "react-dom";
import ChevronIcon from "@/assets/chevron.svg?react";
import { FILTER_SELECT_FALLBACK } from "@/lib/i18n/filter-fields.ts";
import { useLocaleDict } from "@/lib/i18n/LocaleProvider.tsx";
import { getDropdownPosition } from "@/lib/ui/dropdown-position.ts";

export interface SelectOption {
  compactLabel?: string;
  value: string;
  label: string;
  icon?: React.ReactNode;
}

interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options: readonly SelectOption[];
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  triggerId?: string;
  ariaLabel?: string;
  fitWidest?: boolean;
}

export default function Select({ triggerId, value, onChange, options, placeholder, required, disabled, className, ariaLabel, fitWidest }: SelectProps) {
  const t = useLocaleDict();
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const [pos, setPos] = useState<ReturnType<typeof getDropdownPosition> | null>(null);
  const [widest, setWidest] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const search = useRef({ prefix: "", time: 0 });
  const measureRef = useRef<HTMLDivElement>(null);
  const id = useId();

  const selected = options.find(o => o.value === value);
  const display = selected?.label ?? placeholder ?? FILTER_SELECT_FALLBACK(t);

  useLayoutEffect(() => {
    if (!fitWidest || !measureRef.current) return;
    const measure = () => {
      const widths = Array.from(measureRef.current!.children).map(el => el.getBoundingClientRect().width);
      setWidest(widths.length ? Math.max(...widths) : 0);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(measureRef.current);
    return () => ro.disconnect();
  }, [fitWidest, options]);

  function openList(index = options.findIndex(o => o.value === value)) {
    setHighlighted(index >= 0 ? index : 0);
    if (btnRef.current) setPos(getDropdownPosition(btnRef.current));
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node) && listRef.current && !listRef.current.contains(e.target as Node)) setOpen(false);
    }
    function reposition() {
      if (btnRef.current) setPos(getDropdownPosition(btnRef.current));
    }
    // A menu can disappear at the desktop breakpoint while its portal stays mounted.
    const desktop = ref.current?.closest(".mobile-panel") ? matchMedia("(min-width: 64rem)") : null;
    const closeList = () => setOpen(false);
    desktop?.addEventListener("change", closeList);
    document.addEventListener("mousedown", handler);
    window.addEventListener("scroll", reposition, true);
    window.addEventListener("resize", reposition);
    return () => {
      desktop?.removeEventListener("change", closeList);
      document.removeEventListener("mousedown", handler);
      window.removeEventListener("scroll", reposition, true);
      window.removeEventListener("resize", reposition);
    };
  }, [open]);

  useEffect(() => {
    if (!open || !listRef.current || highlighted < 0) return;
    const el = listRef.current.children[highlighted] as HTMLElement | undefined;
    el?.scrollIntoView({ block: "nearest" });
  }, [highlighted, open, options.length]);

  function select(val: string) {
    btnRef.current?.focus({ preventScroll: true });
    onChange(val);
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.nativeEvent.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key.length === 1 && e.key !== " " && options.length) {
      e.preventDefault();
      const key = e.key.toLowerCase();
      const previous = open && e.timeStamp - search.current.time < 700 ? search.current.prefix : "";
      const prefix = previous === key ? key : previous + key;
      search.current = { prefix, time: e.timeStamp };
      const current = open ? highlighted : options.findIndex(o => o.value === value);
      const start = Math.max(0, current + (prefix.length === 1 ? 1 : 0));
      for (let offset = 0; offset < options.length; offset++) {
        const index = (start + offset) % options.length;
        if (options[index]?.label.toLowerCase().startsWith(prefix)) {
          if (open) setHighlighted(index);
          else openList(index);
          break;
        }
      }
      return;
    }
    search.current.prefix = "";
    if (!open) {
      if (["Enter", " ", "ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
        e.preventDefault();
        if (e.key === "Home") openList(0);
        else if (e.key === "End") openList(options.length - 1);
        else openList();
      }
      return;
    }
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (options.length) setHighlighted(p => (p + 1) % options.length);
        break;
      case "ArrowUp":
        e.preventDefault();
        setHighlighted(p => (p <= 0 ? options.length - 1 : p - 1));
        break;
      case "Home":
      case "End":
        e.preventDefault();
        setHighlighted(e.key === "Home" && options.length ? 0 : options.length - 1);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (highlighted >= 0 && highlighted < options.length) select(options[highlighted].value);
        break;
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        break;
      case "Tab":
        setOpen(false);
        break;
    }
  }

  return (
    <div ref={ref} className={`relative ${className ?? ""}`} onKeyDown={onKeyDown}>
      <button
        id={triggerId}
        ref={btnRef}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={open && pos ? `${id}-listbox` : undefined}
        aria-required={required || undefined}
        aria-label={ariaLabel}
        aria-activedescendant={open && pos && options[highlighted] ? `${id}-opt-${highlighted}` : undefined}
        disabled={disabled}
        onClick={() => {
          search.current.prefix = "";
          if (open) setOpen(false);
          else openList();
        }}
        style={fitWidest && widest > 0 ? { minWidth: widest } : undefined}
        className={`flex items-center gap-2 w-full rounded-lg border text-sm px-3 py-2 transition-colors
          ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer hover:border-primary"}
          ${open ? "border-primary ring-1 ring-primary" : "border-border"}
          ${!selected && placeholder ? "text-string-muted" : "text-string"}
          bg-panel`}
      >
        {selected?.icon && <span aria-hidden="true" className="w-4 h-4 shrink-0">{selected.icon}</span>}
        <span className="min-w-0 flex-1 wrap-anywhere text-left">
          {selected?.compactLabel ? (
            <>
              <span className="sm:hidden" aria-hidden="true">{selected.compactLabel}</span>
              <span className="max-sm:sr-only">{display}</span>
            </>
          ) : display}
        </span>
        <ChevronIcon aria-hidden="true" className={`w-4 h-4 text-string-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {fitWidest && (
        <div
          ref={measureRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-[-9999px] flex flex-col items-start"
          style={{ visibility: "hidden" }}
        >
          {options.map(o => (
            <div key={o.value} className="flex items-center gap-2 px-3 py-2 text-sm border border-transparent whitespace-nowrap">
              {o.icon && <span className="w-4 h-4 shrink-0">{o.icon}</span>}
              <span>{o.label}</span>
              <ChevronIcon aria-hidden="true" className="w-4 h-4 shrink-0 text-string-muted" />
            </div>
          ))}
        </div>
      )}
      {open && pos && createPortal(
        <ul
          ref={listRef}
          id={`${id}-listbox`}
          role="listbox"
          aria-label={t.select.ariaOptions}
          style={{ position: "fixed", ...pos, zIndex: 9999 }}
          className="rounded-lg border border-border bg-panel shadow-lg overflow-y-auto wrap-anywhere"
        >
          {options.map((o, i) => (
            <li
              key={o.value}
              id={`${id}-opt-${i}`}
              role="option"
              aria-selected={o.value === value}
               className={`flex min-h-11 items-center gap-2 px-3 py-2 text-sm cursor-pointer sm:min-h-0 transition-colors
                ${o.value === value ? "bg-primary-bg text-primary-text font-medium" : ""}
                ${highlighted === i ? "bg-nav-hover outline-2 -outline-offset-2 outline-primary" : ""}
                text-string`}
              onClick={() => select(o.value)}
              onMouseMove={() => setHighlighted(i)}
            >
              {o.icon && <span aria-hidden="true" className="w-4 h-4 shrink-0">{o.icon}</span>}
              {o.label}
            </li>
          ))}
        </ul>,
        document.body
      )}
    </div>
  );
}
