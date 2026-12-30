export const CMS_TAG = "cms";
export const CMS_REVALIDATE_SECONDS = 3600;

export function cmsCollectionTag(collection: string): string {
  return `cms:${collection}`;
}
