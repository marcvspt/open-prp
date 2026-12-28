import { RateLimiterMemory, RateLimiterRes } from "rate-limiter-flexible";
import { errorResponse } from "@/lib/server/api-helpers.ts";

export function createWriteLimiter(points: number, duration: number) {
  const limiter = new RateLimiterMemory({ points, duration });
  return async (userId: string, method: string, route: string): Promise<Response | undefined> => {
    if (!route.startsWith("/api/") || !["POST", "PUT", "PATCH", "DELETE"].includes(method)) return;
    // The summary calculates all credit cards in parallel on each month change.
    if (route === "/api/card-monthly/calculate") return;
    try {
      await limiter.consume(`${userId}:${method}:${route}`);
    } catch (error) {
      if (!(error instanceof RateLimiterRes)) throw error;
      const response = errorResponse("rate-limited", 429);
      response.headers.set("Retry-After", String(Math.max(1, Math.ceil(error.msBeforeNext / 1000))));
      response.headers.set("Cache-Control", "no-store");
      return response;
    }
  };
}
