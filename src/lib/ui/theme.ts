export type Theme = "light" | "dark" | "system";
type ResolvedTheme = "light" | "dark";

const STORAGE_KEY = "theme";

function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function resolveTheme(pref: Theme): ResolvedTheme {
  return pref === "system" ? getSystemTheme() : pref;
}

export function applyTheme(resolved: ResolvedTheme): void {
  document.documentElement.classList.toggle("dark", resolved === "dark");
  for (const button of document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]")) {
    button.setAttribute("aria-checked", String(resolved === "dark"));
    button.title = (resolved === "dark" ? button.dataset.lightLabel : button.dataset.darkLabel) ?? "";
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", resolved === "dark" ? "#111827" : "#f9fafb");
}

export function getSavedTheme(): Theme {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark" || stored === "system") return stored;
  } catch {
    // localStorage unavailable
  }
  return "system";
}

export function saveTheme(pref: Theme): void {
  try {
    if (pref === "system") localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, pref);
  } catch {
    // localStorage unavailable
  }
}

/** Applies the saved theme and keeps it in sync with the OS when set to "system". Returns a cleanup function. */
export function initThemeSync(): () => void {
  applyTheme(resolveTheme(getSavedTheme()));
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const handler = () => {
    if (getSavedTheme() === "system") applyTheme(getSystemTheme());
  };
  mq.addEventListener("change", handler);
  return () => mq.removeEventListener("change", handler);
}
