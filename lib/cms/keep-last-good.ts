import { connection } from "next/server";

export function isProductionBuild(phase = process.env.NEXT_PHASE): boolean {
  return phase === "phase-production-build";
}

/**
 * Serve a designed fallback for this request only.
 * `connection()` keeps the fallback HTML out of the ISR cache, so a later
 * successful regeneration can replace it and a failed regeneration keeps the
 * last good page. During `next build`, return the fallback directly so an
 * unreachable database still produces a successful build.
 */
export async function serveUncachedFallback<T>(
  fallback: T,
  connect: () => Promise<void> = connection,
): Promise<T> {
  if (!isProductionBuild()) {
    await connect();
  }
  return fallback;
}
