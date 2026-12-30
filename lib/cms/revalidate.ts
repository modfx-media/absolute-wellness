import { revalidatePath, revalidateTag } from "next/cache";
import type { CollectionConfig, GlobalConfig } from "payload";
import { CMS_TAG, cmsCollectionTag } from "./cache";

type Doc = Record<string, unknown>;
type PathsFor = (doc: Doc | undefined) => string[];
type HookContext = { disableRevalidate?: unknown } | undefined;

function safely(label: string, action: () => void) {
  try {
    action();
  } catch (error) {
    console.error(`[cms] revalidation failed: ${label}`, error);
  }
}

function revalidateCollectionDocs(
  collection: string,
  pathsFor: PathsFor,
  docs: (Doc | undefined)[],
  context: HookContext,
) {
  if (context?.disableRevalidate) return;
  safely(`tag ${CMS_TAG}`, () => revalidateTag(CMS_TAG, "max"));
  safely(`tag ${cmsCollectionTag(collection)}`, () =>
    revalidateTag(cmsCollectionTag(collection), "max"),
  );
  const paths = new Set(docs.flatMap((doc) => pathsFor(doc)));
  for (const path of paths) {
    if (path.includes("[")) {
      safely(`path ${path}`, () => revalidatePath(path, "page"));
      continue;
    }
    safely(`path ${path}`, () => revalidatePath(path));
    if (!path.endsWith(".xml")) {
      safely(`path ${path}/`, () => revalidatePath(`${path}/`));
    }
  }
}

export function cmsCollectionHooks(
  collection: string,
  pathsFor: PathsFor = () => [],
): CollectionConfig["hooks"] {
  return {
    afterChange: [
      ({ doc, previousDoc, context }) => {
        revalidateCollectionDocs(collection, pathsFor, [doc, previousDoc], context);
        return doc;
      },
    ],
    afterDelete: [
      ({ doc, context }) => {
        revalidateCollectionDocs(collection, pathsFor, [doc], context);
      },
    ],
  };
}

export function cmsGlobalHooks(): GlobalConfig["hooks"] {
  return {
    afterChange: [
      ({ doc, context }) => {
        if (!context?.disableRevalidate) {
          safely(`tag ${CMS_TAG}`, () => revalidateTag(CMS_TAG, "max"));
          safely("layout /", () => revalidatePath("/", "layout"));
        }
        return doc;
      },
    ],
  };
}

export function blogPostPaths(doc: Doc | undefined): string[] {
  const slug = typeof doc?.slug === "string" ? doc.slug.trim() : "";
  return ["/blog", "/sitemap.xml", ...(slug ? [`/blog/${slug}`] : [])];
}

export function blogMediaPaths(): string[] {
  return ["/blog", "/blog/[slug]"];
}
