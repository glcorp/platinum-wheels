/* ---------------------------------------------------------------------------
   Top bar reads and the one write (D198). Server only: it calls the database.

   `readTopBar()` returns the row as stored, enabled or not, uncached: the
   admin page needs the truth, not the last cached copy. `saveTopBar()` is the
   only write and an upsert on the single row (`top_bar.id = 1`).

   Nothing here checks who is calling. The admin's Server Action does
   (`requireAdminAction()`, D95); the storefront reads through
   `queries.ts`, which never exposes a disabled bar.
   --------------------------------------------------------------------------- */

import { eq } from "drizzle-orm";

import { getDb } from "@/db/client";
import { topBar, type TopBarRow } from "@/db/schema";

import { isTopBarColor, parseTopBarLink, type TopBarSettings } from "./types";

/** A stored row, made safe to render: a colour the storefront has no style for
 *  becomes the default, a link that fails the same check as the form's is
 *  dropped. A hand-written row cannot put anything odd on the page. */
export function settingsFromRow(row: TopBarRow): TopBarSettings {
  const link = row.link === null ? null : parseTopBarLink(row.link);
  return {
    enabled: row.enabled,
    text: row.text.trim(),
    link: link && link.ok ? link.value : null,
    color: isTopBarColor(row.color) ? row.color : "winter",
  };
}

export const TOP_BAR_DEFAULTS: TopBarSettings = {
  enabled: false,
  text: "",
  link: null,
  color: "winter",
};

export async function readTopBar(): Promise<TopBarSettings> {
  const rows = await getDb().select().from(topBar).where(eq(topBar.id, 1)).limit(1);
  const row = rows[0];
  return row ? settingsFromRow(row) : TOP_BAR_DEFAULTS;
}

export async function saveTopBar(settings: TopBarSettings): Promise<void> {
  const now = new Date();
  await getDb()
    .insert(topBar)
    .values({
      id: 1,
      enabled: settings.enabled,
      text: settings.text,
      link: settings.link,
      color: settings.color,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: topBar.id,
      set: {
        enabled: settings.enabled,
        text: settings.text,
        link: settings.link,
        color: settings.color,
        updatedAt: now,
      },
    });
}
