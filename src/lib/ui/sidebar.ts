/** Forwards clicks on the whole "Mi cuenta" row to the Clerk UserButton inside it. */
export function initUserAreaForward(): void {
  document.addEventListener("click", (e) => {
    const area = (e.target as HTMLElement).closest("[data-user-area]");
    if (!area) return;
    const btn = area.querySelector("button");
    if (btn && btn !== e.target && !btn.contains(e.target as Node)) {
      btn.click();
    }
  });
}
