/* ---------------------------------------------------------------------------
   Database schema, site messages (Drizzle, Postgres on Neon).

   One table, one row: `top_bar`, the line of text above the storefront header
   that staff edit from the admin (D198). It is a single-row table on purpose.
   `id` is pinned to 1 by a CHECK, so there is never a second bar to pick
   between, and a read is `where id = 1` with no ordering.

   Four settings, nothing else (owner, 2026-12-05: "just give him the color
   options … an option to just add text, plus an option to add a link … and an
   option to display yes and no. That's all. No dates and nothing more
   configurable"):
     enabled   shown or hidden, without losing the text
     text      the message, at most 90 characters
     link      optional: a path on this site or an https:// address; when set
               the whole bar is the link
     color     one of four presets. A CHECK keeps a hand-written row from
               naming a colour the storefront has no styles for.

   The limits and the preset list live in `src/features/banner/types.ts`, which
   the validator reads; the CHECKs here repeat them so a direct database write
   cannot break what the storefront assumes.
   --------------------------------------------------------------------------- */

import { sql } from "drizzle-orm";
import { boolean, check, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const topBar = pgTable(
  "top_bar",
  {
    id: integer("id").primaryKey().default(1),
    enabled: boolean("enabled").notNull().default(false),
    text: text("text").notNull().default(""),
    link: text("link"),
    color: text("color").notNull().default("winter"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("top_bar_single_row", sql`${t.id} = 1`),
    check("top_bar_text_length", sql`char_length(${t.text}) <= 90`),
    check("top_bar_link_length", sql`${t.link} is null or char_length(${t.link}) <= 300`),
    check("top_bar_color", sql`${t.color} in ('winter', 'lime', 'white', 'dark')`),
  ],
);

export type TopBarRow = typeof topBar.$inferSelect;
