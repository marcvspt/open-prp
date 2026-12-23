/** Landing mobile hamburger menu: toggle dropdown, swap icons, lock body scroll. */
export function initLandingMenu(): void {
  const btn = document.getElementById("mobile-menu-btn");
  const dropdown = document.getElementById("mobile-dropdown");
  const hamburger = document.getElementById("hamburger-icon");
  const closeIcon = document.getElementById("close-icon");
  if (!btn || !dropdown || !hamburger || !closeIcon) return;

  const open = () => {
    btn.setAttribute("aria-expanded", "true");
    dropdown.inert = false;
    dropdown.classList.add("open");
    hamburger.classList.add("hidden");
    closeIcon.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  };
  const close = () => {
    dropdown.querySelectorAll<HTMLDetailsElement>("[data-support-disclosure]").forEach(panel => { panel.open = false; });
    btn.setAttribute("aria-expanded", "false");
    dropdown.inert = true;
    dropdown.classList.remove("open");
    hamburger.classList.remove("hidden");
    closeIcon.classList.add("hidden");
    document.body.style.overflow = "";
  };

  document.querySelectorAll("main, footer, .skip-link").forEach(element => {
    element.addEventListener("focusin", () => {
      if (!dropdown.inert) close();
    });
  });

  const desktop = window.matchMedia("(min-width: 64rem)");
  const onResize = () => { if (desktop.matches) close(); };
  desktop.addEventListener("change", onResize);
  document.addEventListener("astro:before-swap", () => {
    desktop.removeEventListener("change", onResize);
    close();
  }, { once: true });
  btn.closest("header")?.addEventListener("keydown", event => {
    if (event.key === "Escape" && !dropdown.inert && !dropdown.querySelector('[aria-expanded="true"]')) {
      close();
      btn.focus();
    }
  });
  btn.addEventListener("click", () => {
    btn.getAttribute("aria-expanded") === "true" ? close() : open();
  });
  dropdown.querySelectorAll("a").forEach((a) => a.addEventListener("click", close));
}
