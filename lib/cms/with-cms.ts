import { serveUncachedFallback } from "./keep-last-good";

/**
 * Run a Payload read. On failure, keep the designed fallback off the ISR cache
 * so the last good page stays in place. Build-time failures still fall back.
 */
export async function withCMS<T>(load: () => Promise<T>, fallback: T): Promise<T> {
  try {
    if (!process.env.DATABASE_URL) {
      throw new Error("DATABASE_URL is not set");
    }
    return await load();
  } catch (error) {
    console.error("[cms] unavailable, using fallback", error);
    return serveUncachedFallback(fallback);
  }
}

/** Payload read that throws on failure. Use for sitemaps and slug lookups. */
export async function readCMS<T>(load: () => Promise<T>): Promise<T> {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set");
  }
  return load();
}
