import type { Metadata } from "next";

import { AdminTopBar } from "@/features/admin/components/admin-top-bar";
import { TopBarForm } from "@/features/admin/components/top-bar-form";
import { requireAdminSession } from "@/features/admin/session";
import { TOP_BAR_DEFAULTS, readTopBar } from "@/features/banner/store";
import type { TopBarSettings } from "@/features/banner/types";

/* ---------------------------------------------------------------------------
   /top-bar (admin host) — the storefront's top bar (D198)

   NO ARTBOARD DRAWS THIS (D89). Authored from the approved mock-up
   (`design/reports/top-bar-and-winter-popup.md`) and existing tokens only.

   Four settings: show on site, text, link, colour. Nothing else, by owner
   ruling (2026-12-05). The winter pop-up has no page here on purpose: it is a
   fixed design that switches itself on and off with the season.

   The gate is enforced here, in the page (D95): `requireAdminSession()` is the
   first statement, because there is no single choke point.
   --------------------------------------------------------------------------- */

export const metadata: Metadata = {
  title: "Top bar",
};

/** The form must never be taken down by the database: if the read fails, the
 *  page still renders with the empty defaults and says so, and saving is still
 *  attempted (it reports its own failure). */
async function load(): Promise<{ settings: TopBarSettings; failed: boolean }> {
  try {
    return { settings: await readTopBar(), failed: false };
  } catch (error) {
    console.error(
      JSON.stringify({ at: "admin.topBar.read_failed", detail: error instanceof Error ? error.message : "unknown" }),
    );
    return { settings: TOP_BAR_DEFAULTS, failed: true };
  }
}

export default async function TopBarPage() {
  const { csrfToken } = await requireAdminSession();
  const { settings, failed } = await load();

  return (
    <>
      <AdminTopBar csrfToken={csrfToken} current="topBar" />
      <main
        id="main"
        tabIndex={-1}
        className="w-full flex-1 px-4 pt-10 pb-20 sm:px-8 sm:pt-14 sm:pb-30 md:px-12 lg:mx-auto lg:max-w-content"
      >
        <h1 className="display text-ink text-display-40 sm:text-display-56">Top bar</h1>
        <p className="text-ink-muted text-16 leading-body mt-3 max-w-2xl">
          The line of text above the header on every page of the site. It scrolls away as visitors move down the
          page.
        </p>
        {failed ? (
          <p role="alert" className="text-ink text-14 leading-body mt-4">
            The saved bar could not be read, so the form is empty. Saving will replace whatever is stored.
          </p>
        ) : null}
        <div className="mt-8 max-w-2xl sm:mt-10">
          <TopBarForm csrfToken={csrfToken} initial={settings} />
        </div>
        <p className="text-ink-dim text-14 leading-body border-border-strong mt-12 max-w-2xl border-t pt-4">
          The winter pop-up has no settings here. It switches itself on in November and off in April.
        </p>
      </main>
    </>
  );
}
