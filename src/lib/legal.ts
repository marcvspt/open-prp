export const LEGAL_REVIEW = "2026-12-30";
export const LEGAL_SECTIONS = ["terms", "privacy", "cookies"] as const;

export const STORAGE_INVENTORY = [
  ["theme", "localStorage", "theme"],
  ["scroll", "sessionStorage", "astro:scroll-positions:*"],
  ["history", "History API", "history.state"],
  ["session", "Cookie", "__session"],
  ["client", "Cookie · HttpOnly", "__client"],
  ["updated", "Cookie", "__client_uat"],
  ["handshake", "Cookie", "__clerk_handshake"],
  ["development", "Cookie", "__clerk_db_jwt"],
] as const;

// Only carry public anchors across languages on the legal page.
export function legalFragment(hash: string) {
  return LEGAL_SECTIONS.some(id => hash === "#" + id) ? hash : "";
}
