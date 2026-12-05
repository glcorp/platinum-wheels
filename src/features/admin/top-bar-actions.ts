"use server";

/* ---------------------------------------------------------------------------
   saveTopBar — the Top bar page's one Server Action (D198).

   Calls `requireAdminAction()` first, like every admin action (D95): a Server
   Action is a public POST endpoint whether or not the page that renders its
   form is gated.

   Four fields and no more (owner, 2026-12-05: show yes or no, text, link,
   colour, "that's all"). The text is read as plain text: control characters
   and runs of whitespace collapse to one space, so the bar can never carry a
   line break. The link goes through `parseTopBarLink`, the same check the
   storefront runs again when it renders. A refused save echoes what was typed.

   A save expires `TOP_BAR_TAG`, so the storefront shows it within a minute
   (the next request after the expiry), with no redeploy.

   Error copy is new copy under `.claude/rules/ui.md` "Copy": short, specific,
   no em dashes.
   --------------------------------------------------------------------------- */

import { updateTag } from "next/cache";

import { requireAdminAction } from "@/features/admin/session";
import { TOP_BAR_TAG } from "@/features/banner/cache-tag";
import { saveTopBar } from "@/features/banner/store";
import {
  TOP_BAR_FIELD,
  TOP_BAR_TEXT_MAX,
  isTopBarColor,
  parseTopBarLink,
  type TopBarFieldKey,
  type TopBarFormState,
} from "@/features/banner/types";
import { SHOP_DATE_TIME } from "@/lib/time";

function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function saveTopBarAction(
  _prevState: TopBarFormState,
  formData: FormData,
): Promise<TopBarFormState> {
  await requireAdminAction(formData);

  const enabled = field(formData, TOP_BAR_FIELD.enabled) === "yes";
  const text = field(formData, TOP_BAR_FIELD.text).replace(/[\u0000-\u001f\u007f\s]+/g, " ").trim();
  const linkRaw = field(formData, TOP_BAR_FIELD.link);
  const colorRaw = field(formData, TOP_BAR_FIELD.color);

  const errors: Partial<Record<TopBarFieldKey, string>> = {};
  if (text.length > TOP_BAR_TEXT_MAX) {
    errors.text = `Use ${TOP_BAR_TEXT_MAX} characters or fewer. This is ${text.length}.`;
  } else if (enabled && text === "") {
    errors.text = "Add the text, or choose No to hide the bar.";
  }
  const link = parseTopBarLink(linkRaw);
  if (!link.ok) errors.link = link.error;
  if (!isTopBarColor(colorRaw)) errors.color = "Choose one of the four colours.";

  if (Object.keys(errors).length > 0 || !link.ok || !isTopBarColor(colorRaw)) {
    return {
      status: "invalid",
      errors,
      values: { enabled, text, link: linkRaw.trim(), color: colorRaw },
    };
  }

  try {
    await saveTopBar({ enabled, text, link: link.value, color: colorRaw });
  } catch (error) {
    console.error(
      JSON.stringify({ at: "admin.topBar.save_failed", detail: error instanceof Error ? error.message : "unknown" }),
    );
    return { status: "unavailable" };
  }

  updateTag(TOP_BAR_TAG);
  return { status: "success", savedAtLabel: SHOP_DATE_TIME.format(new Date()) };
}
