/** Compare route boundaries independently of Astro's trailing slash setting. */
export function requiresAppSession(pathname: string, appUrl: string, loginUrl: string) {
  const path = pathname.replace(/\/+$/, "");
  const app = appUrl.replace(/\/+$/, "");
  return (path === app || path.startsWith(`${app}/`)) && path !== loginUrl.replace(/\/+$/, "");
}
