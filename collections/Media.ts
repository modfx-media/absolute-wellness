import type { CollectionConfig } from "payload";
import { blogMediaPaths, cmsCollectionHooks } from "../lib/cms/revalidate";

export const Media: CollectionConfig = {
  slug: "media",
  access: {
    read: () => true,
  },
  hooks: cmsCollectionHooks("media", blogMediaPaths),
  fields: [
    {
      name: "alt",
      type: "text",
    },
  ],
  upload: true,
};
