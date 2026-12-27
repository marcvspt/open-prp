let menuEvents: AbortController | undefined;

export function initMobileMenu() {
  menuEvents?.abort();
  const trigger = document.querySelector<HTMLButtonElement>("[data-menu-trigger]");
  const panel = document.getElementById(trigger?.getAttribute("aria-controls") ?? "");
  const close = panel?.querySelector<HTMLButtonElement>("[data-menu-close]");
  const overlay = document.querySelector<HTMLElement>("[data-menu-overlay]");
  if (!trigger || !panel || !close || !overlay) return;

  menuEvents = new AbortController();
  const { signal } = menuEvents;
  const desktop = matchMedia("(min-width: 64rem)");
  const label = panel.querySelector("nav")?.getAttribute("aria-label") ?? trigger.innerText;
  const background = document.querySelectorAll<HTMLElement>("[data-mobile-header], .skip-link, main, footer");
  let open = false;

  const setOpen = (next: boolean, restoreFocus = true) => {
    open = next && !desktop.matches;
    panel.inert = !open && !desktop.matches;
    overlay.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
    background.forEach(element => { element.inert = open; });
    if (open) {
      panel.querySelector("[data-menu-scroll]")?.scrollTo({ top: 0, behavior: "instant" });
      panel.setAttribute("aria-label", label);
      panel.setAttribute("role", "dialog");
      panel.setAttribute("aria-modal", "true");
      close.focus({ preventScroll: true });
    } else {
      panel.removeAttribute("aria-label");
      panel.removeAttribute("role");
      panel.removeAttribute("aria-modal");
      panel.querySelectorAll<HTMLDetailsElement>("[data-support-disclosure]").forEach(item => { item.open = false; });
      if (restoreFocus && !desktop.matches) trigger.focus({ preventScroll: true });
    }
  };

  setOpen(false, false);
  trigger.addEventListener("click", () => setOpen(true), { signal });
  close.addEventListener("click", () => setOpen(false), { signal });
  overlay.addEventListener("click", () => setOpen(false), { signal });
  desktop.addEventListener("change", () => {
    const wasOpen = open;
    setOpen(false, panel.contains(document.activeElement));
    if (wasOpen && desktop.matches && document.activeElement === document.body) {
      panel.querySelector<HTMLElement>("nav a")?.focus({ preventScroll: true });
    }
  }, { signal });
  document.addEventListener("astro:before-swap", () => setOpen(false, false), { signal, once: true });
  panel.addEventListener("click", event => {
    if (open && event.target instanceof Element && event.target.closest("a[href]")) setOpen(false);
  }, { signal });
  document.addEventListener("keydown", event => {
    if (!open || event.defaultPrevented || !(event.target instanceof Node)) return;
    if (event.target !== document.body && !panel.contains(event.target)) return;
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
    } else if (event.key === "Tab") {
      if (event.target === document.body) {
        event.preventDefault();
        close.focus();
        return;
      }
      const controls = [...panel.querySelectorAll<HTMLElement>("a[href], button:enabled, input:enabled, summary, [tabindex]")]
        .filter(el => el.tabIndex >= 0 && el.getClientRects().length && getComputedStyle(el).visibility === "visible");
      const first = controls[0];
      const last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first && last) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last && first) {
        event.preventDefault();
        first.focus();
      }
    }
  }, { signal });
}
