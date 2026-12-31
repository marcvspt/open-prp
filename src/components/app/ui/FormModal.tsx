import { useEffect, useRef, useId } from "react";

import { useLocaleDict } from "@/lib/i18n/LocaleProvider.tsx";
import CloseIcon from "@/assets/close.svg?react";

interface FormModalProps {
  open: boolean;
  busy?: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export function FormModal({ open, busy = false, onClose, title, children }: FormModalProps) {
  const t = useLocaleDict();
  const id = useId();
  const titleId = `form-modal-title-${id}`;
  const overlayRef = useRef<HTMLDivElement>(null);
  const prevFocus = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    prevFocus.current = document.activeElement as HTMLElement;
    const timer = setTimeout(() => {
      const first = overlayRef.current?.querySelector<HTMLElement>("button, input, select, textarea, [tabindex]:not([tabindex='-1'])");
      first?.focus();
    }, 0);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.defaultPrevented) return;
      if (e.key === "Escape") { e.preventDefault(); onCloseRef.current(); return; }
      if (e.key !== "Tab" || !overlayRef.current) return;
      const focusable = [...overlayRef.current.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, [tabindex]")]
        .filter(el => el.tabIndex >= 0 && !el.matches(":disabled") && el.getClientRects().length);
      if (!focusable.length) { e.preventDefault(); return; }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      prevFocus.current?.focus();
    };
  }, [open]);

  if (!open) return null;
  const privacy = typeof document === "undefined" ? null
    : document.querySelector<HTMLAnchorElement>('#sidebar [data-legal="privacy"]');

  return (
    <div ref={overlayRef} role="dialog" aria-modal="true" aria-labelledby={titleId} className="fixed inset-0 z-50 flex items-end justify-center bg-overlay sm:items-center">
      <div className="flex max-h-[95dvh] w-full min-w-0 max-w-lg flex-col overflow-hidden rounded-t-2xl bg-panel shadow-xl sm:mx-4 sm:max-h-[90dvh] sm:rounded-xl">
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-4 py-2 sm:px-6">
          <h2 id={titleId} className="min-w-0 wrap-anywhere text-lg font-semibold text-string">{title}</h2>
          <button type="button" aria-label={t.common.close} onClick={onClose} disabled={busy}
            className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl bg-surface-alt text-nav hover:text-string disabled:opacity-50">
            <CloseIcon aria-hidden="true" className="size-5" />
          </button>
        </div>
        <div className="min-h-0 overflow-y-auto overscroll-contain wrap-anywhere p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
          {privacy && (
            <p className="mb-4 text-sm leading-6 text-string-muted">
              {t.legal.recordNotice}{" "}
              <a href={privacy.href} target="_blank" rel="noopener noreferrer" className="text-primary-text underline">
                {t.legal.privacy.title}<span className="sr-only"> — {t.landing.opensNewTab}</span>
              </a>
            </p>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}
