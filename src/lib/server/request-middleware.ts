import { clerkMiddleware, createClerkClient } from "@clerk/astro/server";
import { getRelativeLocaleUrl } from "astro:i18n";
import { CLERK_SECRET_KEY } from "astro:env/server";
import { UserRepository } from "@/lib/modules/users/repository.ts";
import { currentMonthStr, isAvailableMonth } from "@/lib/date.ts";
import { errorResponse } from "@/lib/server/api-helpers.ts";
import { requiresAppSession } from "@/lib/server/app-route.ts";
import { resolveLocale } from "@/lib/i18n/locale.ts";

const clerkApi = createClerkClient({ secretKey: CLERK_SECRET_KEY });

export const requestMiddleware = clerkMiddleware(async (auth, context, next) => {
  try {
    const { userId: clerkId } = auth();
    if (clerkId) {
      const repo = new UserRepository();
      const user = await repo.findOrCreate(clerkId, "", undefined);
      if (!user.id) throw new Error("Missing local user ID");

      if (!user.email || !user.display_name) {
        try {
          const clerkUser = await clerkApi.users.getUser(clerkId);
          const email = clerkUser.emailAddresses?.[0]?.emailAddress ?? "";
          const name = clerkUser.fullName ?? clerkUser.firstName ?? undefined;
          await repo.syncProfile(user.id, email, name);
        } catch {
          console.error("Failed to fetch Clerk user data");
        }
      }

      context.locals.userId = user.id;
      context.locals.createdAt = user.created_at;
      context.locals.user = user;
    } else {
      const locale = resolveLocale(context.params.locale ?? context.currentLocale);
      const appPath = getRelativeLocaleUrl(locale, "/app");
      const loginPath = getRelativeLocaleUrl(locale, "/app/login");
      const path = context.url.pathname;

      if (path === "/app" || path.startsWith("/app/")) {
        return context.redirect(`/es${path}`);
      }

      if (requiresAppSession(path, appPath, loginPath)) {
        return context.redirect(loginPath);
      }
    }
  } catch {
    console.error("Middleware user resolution failed");
    if (context.url.pathname.startsWith("/api/")) return errorResponse("internal-error", 500);
    const locale = resolveLocale(context.params.locale ?? context.currentLocale);
    return next(getRelativeLocaleUrl(locale, "/unavailable"));
  }
  if (context.locals.userId && context.request.method === "GET") {
    const url = new URL(context.url);
    const invalidKeys = ["month", "summary_month"].filter(key =>
      url.searchParams.getAll(key).some(month => month !== "" && !isAvailableMonth(month, context.locals.createdAt))
    );
    if (invalidKeys.length > 0) {
      if (url.pathname.startsWith("/api/")) {
        return errorResponse("month-unavailable", 400);
      }
      if (/^\/(es|en)\/app(?:\/|$)/.test(url.pathname)) {
        // Explicitly replace rejected values: Netlify may pass through the
        // original query string when a 302 destination merely removes them.
        for (const key of invalidKeys) {
          url.searchParams.set(key, key === "summary_month" ? currentMonthStr() : "");
        }
        return context.redirect(`${url.pathname}${url.search}`, 303);
      }
    }
  }
  return next();
});
