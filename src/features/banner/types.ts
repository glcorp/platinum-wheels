/* ---------------------------------------------------------------------------
   Top bar contract (D198). Pure: no imports, so the admin form, the Server
   Action, the storefront bar and the database CHECKs all read one set of
   limits and one list of colours.

   NO ARTBOARD DRAWS THIS. The bar and its admin page were designed and
   approved as a mock-up on 2026-12-05 (`design/reports/top-bar-and-winter-popup.md`).
   --------------------------------------------------------------------------- */

/** At most this many characters of text. A CHECK in `src/db/site-schema.ts`
 *  repeats it. */
export const TOP_BAR_TEXT_MAX = 90;
export const TOP_BAR_LINK_MAX = 300;

/** The four colours, in the order the admin shows them. The storefront has a
 *  style for each (`top-bar-view.tsx`) and the table's CHECK names the same
 *  four, so nothing can store a colour that has no style. */
export const TOP_BAR_COLORS = ["winter", "lime", "white", "dark"] as const;
export type TopBarColor = (typeof TOP_BAR_COLORS)[number];

export const TOP_BAR_COLOR_LABEL: Record<TopBarColor, string> = {
  winter: "Winter",
  lime: "Lime",
  white: "White",
  dark: "Dark",
};

export function isTopBarColor(value: unknown): value is TopBarColor {
  return typeof value === "string" && (TOP_BAR_COLORS as readonly string[]).includes(value);
}

/** What the storefront and the admin both hold. `link` is `null` when the bar
 *  is plain text. */
export interface TopBarSettings {
  enabled: boolean;
  text: string;
  link: string | null;
  color: TopBarColor;
}

/** The three pages the admin offers as one-tap links. A path on this site, so
 *  the client never has to type one. */
export const TOP_BAR_QUICK_LINKS = [
  { label: "Winter tires", href: "/tires?season=winter" },
  { label: "Wheels", href: "/wheels" },
  { label: "Accessories", href: "/accessories" },
] as const;

/* ===========================================================================
   Link
   =========================================================================== */

export type TopBarLinkResult = { ok: true; value: string | null } | { ok: false; error: string };

/**
 * Reads what staff typed into the link field.
 *
 * Empty means "no link". Otherwise it must be a path on this site (`/tires`,
 * `/tires?season=winter`) or an `https://` address. Nothing else is stored:
 * not `javascript:`, not `http:`, not `//host`, not a bare word. The same
 * function runs when the bar renders, so a row written by hand cannot put
 * anything else into an `href`.
 */
export function parseTopBarLink(raw: string): TopBarLinkResult {
  const value = raw.trim();
  if (value === "") return { ok: true, value: null };
  if (value.length > TOP_BAR_LINK_MAX) {
    return { ok: false, error: `Use ${TOP_BAR_LINK_MAX} characters or fewer.` };
  }
  if (/[\s\\\u0000-\u001f]/.test(value)) {
    return { ok: false, error: "Remove the spaces. A link is one address." };
  }
  if (value.startsWith("/")) {
    if (value.startsWith("//")) {
      return { ok: false, error: "Start with one slash for a page on this site, or https:// for another site." };
    }
    return { ok: true, value };
  }
  if (value.toLowerCase().startsWith("https://")) {
    try {
      const url = new URL(value);
      if (url.protocol !== "https:" || url.username || url.password || !url.hostname.includes(".")) {
        return { ok: false, error: "That does not look like a web address." };
      }
      return { ok: true, value };
    } catch {
      return { ok: false, error: "That does not look like a web address." };
    }
  }
  return { ok: false, error: "Start with / for a page on this site, or https:// for another site." };
}

/* ===========================================================================
   Admin form
   =========================================================================== */

export const TOP_BAR_FIELD = {
  enabled: "enabled",
  text: "text",
  link: "link",
  color: "color",
} as const;

export type TopBarFieldKey = keyof typeof TOP_BAR_FIELD;

/** Same union idiom as every admin form (`useActionState(action, INITIAL)`). */
export type TopBarFormState =
  | { status: "idle" }
  | { status: "success"; savedAtLabel: string }
  | {
      status: "invalid";
      errors: Partial<Record<TopBarFieldKey, string>>;
      /** Echoed so a refused save keeps what was typed. */
      values: { enabled: boolean; text: string; link: string; color: string };
    }
  | { status: "unavailable" };

export const TOP_BAR_INITIAL_STATE: TopBarFormState = { status: "idle" };
