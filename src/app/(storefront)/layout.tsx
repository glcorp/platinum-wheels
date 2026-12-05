import type { ReactNode } from "react";

import { WinterPopup } from "@/features/banner/components/winter-popup";

/* ---------------------------------------------------------------------------
   Storefront layout — mounts the winter pop-up (D198).

   The chrome (header, footer) is still composed per page (D38) and this file
   keeps it that way. It exists for one thing: the pop-up is a seasonal
   overlay that must outlive page changes, so its timer and its open state are
   not restarted by each navigation, which only a layout gives. It is a leaf
   island that renders nothing for a visitor who is outside the season, has
   closed it within 7 days, or is on a page it does not belong to.

   Only the storefront routes live under this group. The admin and the payment
   pages are separate route folders, so the pop-up can never reach them. `children` is
   typed explicitly rather than with the generated `LayoutProps` helper, as the
   admin layout does: typegen has not seen a brand-new layout until a build.
   --------------------------------------------------------------------------- */

export default function StorefrontLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <WinterPopup />
    </>
  );
}
