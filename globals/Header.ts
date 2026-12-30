import type { GlobalConfig } from "payload";
import { cmsGlobalHooks } from "../lib/cms/revalidate";

/** Editor-only. The public header is the designed site component. */
export const Header: GlobalConfig = {
  slug: "header",
  label: "Header",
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
        description: "Stored for editors. The public header does not read this global.",
      },
    },
  ],
};
