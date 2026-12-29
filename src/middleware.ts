import { defineMiddleware } from "astro:middleware";

export const onRequest = defineMiddleware(async (context, next) => {
  // Importing the server module also validates its Clerk and Turso secrets.
  if (context.isPrerendered || context.url.pathname === "/" || context.routePattern === "/404") return next();

  const { requestMiddleware } = await import("@/lib/server/request-middleware.ts");
  return requestMiddleware(context, next);
});
