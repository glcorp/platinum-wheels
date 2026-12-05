"use client";

import { useEffect } from "react";

/* ---------------------------------------------------------------------------
   TopBarSizer — a leaf island that publishes the bar's height (D198).

   The home hero is sized so the finder's button is on the first screen
   (D128, D169): its minimum height subtracts the finder panel from the
   viewport. With the top bar on, the bar sits above the hero and takes room,
   so the hero must give it back. The bar's height is not fixed (two lines on a
   phone, one on a desktop), so it is measured and written to `--topbar-h` on
   `<html>`, which `hero-fit-finder` (globals.css) subtracts.

   Before hydration the variable holds the estimate `TopBar` writes in a
   `<style>`, so the first paint is already close and the correction is a few
   pixels at most. Renders nothing. The variable is removed on unmount, so a
   page with no bar never inherits another page's height.
   --------------------------------------------------------------------------- */

export function TopBarSizer() {
  useEffect(() => {
    const bar = document.querySelector("[data-topbar]");
    if (!bar) return;
    const root = document.documentElement;
    const publish = () => root.style.setProperty("--topbar-h", `${bar.getBoundingClientRect().height}px`);
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(bar);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--topbar-h");
    };
  }, []);

  return null;
}
