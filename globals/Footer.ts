import type { GlobalConfig } from "payload";
import { cmsGlobalHooks } from "../lib/cms/revalidate";

/** Editor-only. The public footer is the designed site component. */
export const Footer: GlobalConfig = {
  slug: "footer",
  label: "Footer",
  hooks: cmsGlobalHooks(),
  versions: {
    drafts: {
      autosave: false,
    },
  },
  fields: [
    {
      name: "note",
      type: "textarea",
      admin: {
        description: "Stored for editors. The public footer does not read this global.",
      },
    },
  ],
};
