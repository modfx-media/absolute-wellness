/**
 * Demonstrates the keep-last-good contract:
 * cached reads throw, and the fallback path calls connection() outside `next build`.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function isProductionBuild(phase = process.env.NEXT_PHASE) {
  return phase === "phase-production-build";
}

async function serveUncachedFallback(fallback, connect, phase) {
  if (!isProductionBuild(phase)) {
    await connect();
  }
  return fallback;
}

async function cachedRead(load) {
  return load();
}

async function readWithFallback(load, fallback, connect, phase) {
  try {
    return await cachedRead(load);
  } catch {
    return serveUncachedFallback(fallback, connect, phase);
  }
}

const throwingLoad = async () => {
  throw new Error("database unreachable");
};

await assert.rejects(() => cachedRead(throwingLoad), /database unreachable/);

let connected = 0;
const runtimeFallback = await readWithFallback(
  throwingLoad,
  "designed-fallback",
  async () => {
    connected += 1;
  },
  "phase-production-server",
);
assert.equal(runtimeFallback, "designed-fallback");
assert.equal(connected, 1);

connected = 0;
const buildFallback = await readWithFallback(
  throwingLoad,
  "designed-fallback",
  async () => {
    connected += 1;
  },
  "phase-production-build",
);
assert.equal(buildFallback, "designed-fallback");
assert.equal(connected, 0);

const sources = [
  "lib/cms/keep-last-good.ts",
  "lib/cms/with-cms.ts",
  "lib/cms/posts.ts",
  "lib/google-reviews.ts",
  "lib/ranked/posts.ts",
  "lib/ranked/to-site-post.ts",
  "app/(site)/sitemap.ts",
  "app/(site)/blog/[slug]/page.tsx",
];

for (const file of sources) {
  const text = readFileSync(join(root, file), "utf8");
  assert.equal(text.includes('cache: "no-store"'), false, `${file} must not disable cache`);
}

const keep = readFileSync(join(root, "lib/cms/keep-last-good.ts"), "utf8");
assert.match(keep, /await connect\(\)/);
assert.match(keep, /phase-production-build/);

const withCms = readFileSync(join(root, "lib/cms/with-cms.ts"), "utf8");
assert.match(withCms, /serveUncachedFallback/);
assert.match(withCms, /export async function readCMS/);

const reviews = readFileSync(join(root, "lib/google-reviews.ts"), "utf8");
assert.match(reviews, /AbortSignal\.timeout\(PLACES_TIMEOUT_MS\)/);
assert.match(reviews, /throw new Error/);
assert.match(reviews, /serveUncachedFallback\(fallbackPayload\(\)\)/);
assert.doesNotMatch(reviews, /return fallbackPayload\(\);\s*\n\s*\}/);

const sitemap = readFileSync(join(root, "app/(site)/sitemap.ts"), "utf8");
assert.match(sitemap, /readPublishedSitePosts/);
assert.match(sitemap, /throw error/);
assert.doesNotMatch(sitemap, /\.catch\(\(\) => \[\]\)/);

const ranked = readFileSync(join(root, "lib/ranked/posts.ts"), "utf8");
assert.doesNotMatch(ranked, /failed to load content calendar/);
assert.match(ranked, /article HTML missing/);

console.log("keep-last-good checks passed");
