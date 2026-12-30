import type { GlobalConfig } from "payload";
import { cmsGlobalHooks } from "../lib/cms/revalidate";

/** Editor-only. Page titles, descriptions, and canonicals stay in the site code. */
export const SiteSettings: GlobalConfig = {
  slug: "site-settings",
  label: "Site Settings",
  hooks: cmsGlobalHooks(),
  versions: {
    drafts: {
      autosave: false,
    },
  },
  fields: [
    {
      name: "siteName",
      type: "text",
      defaultValue: "Absolute Wellness Center",
    },
  ],
};
