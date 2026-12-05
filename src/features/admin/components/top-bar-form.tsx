"use client";

/* ---------------------------------------------------------------------------
   TopBarForm — the Top bar page's one client island (D198).

   NO ARTBOARD DRAWS THIS (D89); authored from the approved mock-up
   (`design/reports/top-bar-and-winter-popup.md`) and existing tokens and
   primitives only.

   Four settings, in this order: Show on site (Yes or No), Text, Link (with
   three one-tap page buttons), Colour (four swatches). Nothing else. The
   client is not technical (owner, 2026-12-05: "if we give him a lot of options,
   then he gets confused"), so every control is visible at once, there are no
   hidden panels, and the preview above the fields shows exactly what the
   storefront will draw: it renders the storefront's own `TopBarView`, once
   forced to the desktop size and once to the phone size.

   The preview is `inert`: its link must not navigate the admin away.
   --------------------------------------------------------------------------- */

import { startTransition, useActionState, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { FieldError, FieldLabel } from "@/components/ui/field-label";
import { Input } from "@/components/ui/input";
import { saveTopBarAction } from "@/features/admin/top-bar-actions";
import { ADMIN_CSRF_FIELD } from "@/features/admin/types";
import { TopBarView } from "@/features/banner/components/top-bar-view";
import {
  TOP_BAR_COLORS,
  TOP_BAR_COLOR_LABEL,
  TOP_BAR_FIELD,
  TOP_BAR_INITIAL_STATE,
  TOP_BAR_QUICK_LINKS,
  TOP_BAR_TEXT_MAX,
  isTopBarColor,
  parseTopBarLink,
  type TopBarColor,
  type TopBarSettings,
} from "@/features/banner/types";
import { cx } from "@/lib/cx";

/* The swatch fills are the same tokens `TopBarView` paints with. */
const SWATCH: Record<TopBarColor, string> = {
  winter: "bg-winter",
  lime: "bg-accent",
  white: "bg-ink",
  dark: "bg-surface-2 border-accent",
};

function Preview({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="label text-ink-dim text-11 tracking-12">{title}</span>
      {children}
    </div>
  );
}

export function TopBarForm({ csrfToken, initial }: { csrfToken: string; initial: TopBarSettings }) {
  const [state, formAction, isPending] = useActionState(saveTopBarAction, TOP_BAR_INITIAL_STATE);
  const [enabled, setEnabled] = useState(initial.enabled);
  const [text, setText] = useState(initial.text);
  const [link, setLink] = useState(initial.link ?? "");
  const [color, setColor] = useState<TopBarColor>(initial.color);
  const textRef = useRef<HTMLInputElement>(null);

  const errors = state.status === "invalid" ? state.errors : undefined;
  const parsedLink = parseTopBarLink(link);
  const previewLink = parsedLink.ok ? parsedLink.value : null;
  const showPreview = enabled && text.trim() !== "";

  return (
    <form
      action={formAction}
      /* React 19 resets a form after its action runs, which unchecks the
         controlled radios in the DOM while the state still says Yes (seen: Show
         on site flipped back to No after a successful save). Submitting the
         same FormData through the action by hand keeps the form as it was left.
         Without JavaScript the `action` above still posts it. */
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => formAction(data));
      }}
      data-probe="top-bar-form"
      className="flex flex-col gap-8"
    >
      <input type="hidden" name={ADMIN_CSRF_FIELD} value={csrfToken} />

      {/* Preview: the real bar at both sizes. */}
      <div className="bg-bg border-border-strong flex flex-col gap-5 border p-4 sm:p-5">
        <Preview title="Preview, computer">
          {showPreview ? (
            <div inert>
              <TopBarView text={text.trim()} link={previewLink} color={color} mode="desk" />
            </div>
          ) : (
            <p className="text-ink-dim border-border-control text-14 border border-dashed px-4 py-2">
              {enabled ? "Type the text to see the bar." : "Hidden. Visitors do not see the bar."}
            </p>
          )}
        </Preview>
        <Preview title="Preview, phone">
          {showPreview ? (
            <div inert className="max-w-97.5">
              <TopBarView text={text.trim()} link={previewLink} color={color} mode="mob" />
            </div>
          ) : null}
        </Preview>
      </div>

      {/* 1. Show on site */}
      <fieldset className="flex flex-col gap-2">
        <legend className="label text-ink-dim text-11 tracking-12 mb-1.5 sm:mb-2">Show on site</legend>
        <div className="border-border-control inline-flex w-max border">
          {(
            [
              ["yes", "Yes", true],
              ["no", "No", false],
            ] as const
          ).map(([value, label, on]) => (
            <label key={value} className="relative cursor-pointer">
              <input
                type="radio"
                name={TOP_BAR_FIELD.enabled}
                value={value}
                checked={enabled === on}
                onChange={() => setEnabled(on)}
                className="peer sr-only"
              />
              <span className="font-display tracking-8 text-ink-muted peer-checked:bg-accent peer-checked:text-on-accent peer-focus-visible:outline-accent flex min-h-11 min-w-18 items-center justify-center px-4 text-16 font-bold uppercase peer-focus-visible:outline-2">
                {label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* 2. Text */}
      <div>
        <FieldLabel htmlFor="top-bar-text">Text</FieldLabel>
        <Input
          id="top-bar-text"
          name={TOP_BAR_FIELD.text}
          type="text"
          ref={textRef}
          autoComplete="off"
          maxLength={TOP_BAR_TEXT_MAX}
          value={text}
          onChange={(event) => setText(event.target.value)}
          invalid={Boolean(errors?.text)}
          aria-describedby={errors?.text ? "top-bar-text-error" : "top-bar-text-count"}
        />
        {errors?.text ? <FieldError id="top-bar-text-error">{errors.text}</FieldError> : null}
        <p id="top-bar-text-count" className="text-ink-dim text-13 mt-1.5 tabular-nums sm:mt-2">
          {text.length} / {TOP_BAR_TEXT_MAX}
        </p>
      </div>

      {/* 3. Link */}
      <div>
        <FieldLabel htmlFor="top-bar-link" optional>
          Link
        </FieldLabel>
        <Input
          id="top-bar-link"
          name={TOP_BAR_FIELD.link}
          type="text"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          placeholder="https://..."
          value={link}
          onChange={(event) => setLink(event.target.value)}
          invalid={Boolean(errors?.link) || (link.trim() !== "" && !parsedLink.ok)}
          aria-describedby="top-bar-link-help"
        />
        {errors?.link ? <FieldError id="top-bar-link-error">{errors.link}</FieldError> : null}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="text-ink-dim text-13">Quick links:</span>
          {TOP_BAR_QUICK_LINKS.map((quick) => (
            <Button key={quick.href} type="button" variant="secondary" size="compact" onClick={() => setLink(quick.href)}>
              {quick.label}
            </Button>
          ))}
          <Button type="button" variant="secondary" size="compact" onClick={() => setLink("")}>
            No link
          </Button>
        </div>
        <p id="top-bar-link-help" className="text-ink-dim text-13 mt-2">
          Visitors who click the bar go here. Leave it empty for plain text.
        </p>
      </div>

      {/* 4. Colour */}
      <fieldset className="flex flex-col gap-2">
        <legend className="label text-ink-dim text-11 tracking-12 mb-1.5 sm:mb-2">Colour</legend>
        <div className="flex flex-wrap gap-2">
          {TOP_BAR_COLORS.map((value) => (
            <label key={value} className="relative cursor-pointer">
              <input
                type="radio"
                name={TOP_BAR_FIELD.color}
                value={value}
                checked={color === value}
                onChange={() => isTopBarColor(value) && setColor(value)}
                className="peer sr-only"
              />
              <span className="border-border-strong text-ink peer-checked:border-accent peer-focus-visible:outline-accent text-14 flex min-h-11 items-center gap-2.5 border px-3 font-semibold peer-focus-visible:outline-2">
                <i className={cx("border-border-control block size-5.5 border", SWATCH[value])} aria-hidden="true" />
                {TOP_BAR_COLOR_LABEL[value]}
              </span>
            </label>
          ))}
        </div>
        {errors?.color ? <FieldError id="top-bar-color-error">{errors.color}</FieldError> : null}
      </fieldset>

      {state.status === "unavailable" ? (
        <p role="alert" className="text-ink text-14 leading-body">
          The change could not be saved. Nothing was changed. Try again in a minute.
        </p>
      ) : null}
      {state.status === "success" ? (
        <p role="status" className="border-accent bg-accent-subtle text-ink text-14 leading-body border p-3.5">
          Saved at {state.savedAtLabel}. The change shows on the site within a minute.
        </p>
      ) : null}

      <div>
        <Button type="submit" variant="primary" size="panel" disabled={isPending}>
          {isPending ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
