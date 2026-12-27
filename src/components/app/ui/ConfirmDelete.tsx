import { apiFetch, apiErrorMessage } from "@/lib/ui/api-client.ts";
import { useState, useEffect, useRef } from "react";
import { notifyDataChange } from "@/lib/ui/data-refresh.ts";
import { FormModal } from "@/components/app/ui/FormModal.tsx";
import { BTN_CANCEL, BTN_DELETE, BTN_DELETING } from "@/lib/i18n/general-fields.ts";
import { LocaleProvider } from "@/lib/i18n/LocaleProvider.tsx";
import { getLocaleDict } from "@/lib/i18n/locale.ts";
import type { LocaleCode } from "@/lib/i18n/locale.ts";

interface Props {
  module: string;
  label?: string;
  description?: string;
  locale?: LocaleCode;
}

/** Styled confirmation dialog for `[data-delete-{module}]` triggers (replaces native confirm()). */
export default function ConfirmDelete({ module, label, description, locale = "es" }: Props) {
  const t = getLocaleDict(locale);
  const deleteLabel = label ?? t.common.element;
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const deletingRef = useRef(false);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (deletingRef.current || !(e.target instanceof Element)) return;
      const del = e.target.closest(`[data-delete-${module}]`);
      const id = del?.getAttribute(`data-delete-${module}`);
      if (id) {
        setError("");
        setDeleteId(id);
      }
    };
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, [module]);

  async function handleConfirm() {
    if (!deleteId || deletingRef.current) return;
    deletingRef.current = true;
    setDeleting(true);
    setError("");
    try {
      await apiFetch(`/api/${module}/${deleteId}`, { method: "DELETE" });

      setDeleteId(null);
      notifyDataChange(module);
    } catch (err: unknown) {
      setError(apiErrorMessage(err, t));
    } finally {
      deletingRef.current = false;
      setDeleting(false);
    }
  }

  return (
    <LocaleProvider locale={locale}>
      <FormModal busy={deleting} open={deleteId !== null} onClose={() => { if (!deletingRef.current) setDeleteId(null); }} title={t.common.deleteTitle(deleteLabel)}>
        <p className="text-sm text-string-muted">
          {description ?? t.common.deleteConfirm(deleteLabel)}
        </p>
        {error && (
          <p role="alert" className="mt-3 rounded-lg border border-danger-border bg-danger-bg px-3 py-2 text-sm text-danger-text">
            {error}
          </p>
        )}
        <div className="grid grid-cols-2 gap-2 pt-6 sm:flex sm:justify-end [&_button]:min-h-11">
          <button
            type="button"
            onClick={() => setDeleteId(null)}
            disabled={deleting}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-border bg-surface text-string hover:bg-surface-alt cursor-pointer"
          >
            {BTN_CANCEL(t)}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={deleting}
            className="px-4 py-2 text-sm font-medium rounded-lg action-danger disabled:opacity-50 cursor-pointer"
          >
            {deleting ? BTN_DELETING(t) : BTN_DELETE(t)}
          </button>
        </div>
      </FormModal>
    </LocaleProvider>
  );
}
