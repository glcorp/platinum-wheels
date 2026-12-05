/**
 * The cache tag for the storefront's top bar read (`queries.ts`). The admin's
 * save action expires it, so a saved change is never staler than the save.
 * Its own file, with no imports, so the admin reaches it without pulling in
 * the database.
 */
export const TOP_BAR_TAG = "top-bar";
