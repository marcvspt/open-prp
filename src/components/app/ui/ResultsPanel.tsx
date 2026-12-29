import type { ReactNode } from "react";
import LoadingSpinner from "@/components/app/ui/LoadingSpinner.tsx";
import { useLocaleDict } from "@/lib/i18n/LocaleProvider.tsx";

interface Props {
  loading: boolean;
  empty: boolean;
  error: string;
  emptyMessage: string;
  children: ReactNode;
}

export default function ResultsPanel({ loading, empty, error, emptyMessage, children }: Props) {
  const t = useLocaleDict();
  if (empty && error && !loading) return null;
  return (
    <div className="relative">
      <div aria-busy={loading} className="overflow-x-auto rounded-xl border border-border bg-panel">
        {empty ? (
          <p className="empty-state" role="status">{loading ? "" : emptyMessage}</p>
        ) : (
          <div inert={loading} className={`motion-safe:transition-opacity duration-150 ${loading ? "opacity-50" : ""}`}>
            {children}
          </div>
        )}
      </div>
      {loading && (
        <div role="status" className="absolute inset-x-0 top-3 flex justify-center pointer-events-none">
          <div className="flex items-center gap-2 rounded-full border border-border bg-panel px-4 py-2 text-sm shadow-sm">
            <LoadingSpinner />{empty ? t.common.loading : t.common.refreshing}
          </div>
        </div>
      )}
    </div>
  );
}
