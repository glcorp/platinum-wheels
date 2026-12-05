/* ---------------------------------------------------------------------------
   Admin contract — written by the coordinator before any implementation file
   (D25: "the coordinator writes the register rows, the folder `llm.md` and a
   `types.ts` contract **before** any agent starts").

   NO ARTBOARD DRAWS ANY OF THIS. The `design/` export covers three storefront
   routes and nothing else, so the admin has no authority-level-2 source at all
   (D89). Every value here comes from `docs/decisions.md`, `.claude/rules/ui.md`
   or an owner ruling in D89-D94, and every authored state lands on
   `/admin/styleguide` (D93).

   Nothing in this file may reference a payment provider. The PSP is Stripe
   (D99, switched from Converge 2026-10), but only gateway code under
   `src/features/payments/` may name it; the
   admin collects an amount, a description and an expiry (D92 amended by D103)
   and nothing else.
   --------------------------------------------------------------------------- */

/* ===========================================================================
   Routes
   =========================================================================== */

/**
 * Admin route map, mirroring `src/lib/routes.ts` for the storefront.
 *
 * These are the URLs on the admin host (`admin.platinumwheels.ca`), and they
 * carry no `/admin` prefix (D115, owner 2026-10-01). Each is served from the
 * matching page under `src/app/admin/` by `src/proxy.ts`; that folder name is
 * internal and must never appear in a link or a redirect.
 */
export const ADMIN_ROUTES = {
  /** The admin home: greeting and the two tiles. The gate's landing page. */
  home: "/",
  login: "/login",
  styleguide: "/styleguide",
  paymentLinks: "/payment-links",
  products: "/products",
  newProduct: "/products/new",
  /** The storefront top bar (D198). */
  topBar: "/top-bar",
} as const;

/** `/products/<id>`, the product edit page. */
export function adminProductRoute(id: string): string {
  return `${ADMIN_ROUTES.products}/${encodeURIComponent(id)}`;
}

/* ===========================================================================
   Sign in
   =========================================================================== */

/**
 * Field names for the sign-in form. Owner chose **username + password** over
 * email + password (D91) — the shop runs one shared credential, and a username
 * says that honestly rather than implying a per-person account.
 *
 * `autoComplete` still uses the `username` / `current-password` token pair:
 * those are what a password manager looks for, and they are what a real auth
 * provider will expect when the stub is replaced.
 */
export const LOGIN_FIELD = {
  username: "username",
  password: "password",
} as const;

export type LoginFieldKey = keyof typeof LOGIN_FIELD;

/**
 * Hidden field every signed-in admin form carries (D95). Its value is derived
 * from the current session (`session.ts` `requireAdminSession()`), and
 * `requireAdminAction()` rejects a submit whose token does not match: a page on
 * another site can make the browser POST here, but it cannot read the token to
 * put in the form.
 */
export const ADMIN_CSRF_FIELD = "csrf_token";

/** What `requireAdminSession()` hands a gated page: the token its forms must
 *  carry in `ADMIN_CSRF_FIELD`. */
export interface AdminSession {
  csrfToken: string;
}

/**
 * Sign-in result.
 *
 * Shaped like `QuoteFormState` (`src/features/cart/types.ts` since D122) so the one
 * form idiom in this repo — `useActionState(action, INITIAL)` returning a
 * discriminated union — is the same idiom here.
 *
 * `invalid` and `rejected` are deliberately separate. `invalid` means the form
 * was not filled in and points at a field; `rejected` means it was filled in
 * correctly and the credential was wrong, which belongs to the form, not to
 * either input. Conflating them would put "Wrong username or password" under
 * the username box and accuse the wrong field.
 *
 * There is no `success` member: the action calls `redirect()` to
 * `ADMIN_ROUTES.home` (D91), which navigates rather than returning.
 */
export type AdminLoginState =
  | { status: "idle" }
  | {
      status: "invalid";
      errors: Partial<Record<LoginFieldKey, string>>;
      /** Echoed so a rejected submit does not blank the form. Password is
       *  never echoed — it is never sent back to the client, in any state. */
      values: { username: string };
    }
  | { status: "rejected"; values: { username: string } }
  /** The credential env vars are missing, so the gate cannot answer. Distinct
   *  from `rejected`: this is our misconfiguration, not the user's mistake,
   *  and it must never read as "wrong password". */
  | { status: "unavailable" };

export const LOGIN_INITIAL_STATE: AdminLoginState = { status: "idle" };

/* ===========================================================================
   Payment link
   =========================================================================== */

/**
 * Field names for the payment-link builder.
 *
 * Two fields, and only two. Owner, this session: *"we dont built a sustem to
 * compute final amount. its simply just a payment link generator which they
 * will send in the email to actual cusotmer. what we are building is basically
 * just a wrapper on top of payment gateway they choose"* (D92).
 *
 * So there are **no line items, no quantities, no unit prices, no fees, no HST
 * and no totals block**. The owner works the number out himself, as he does
 * today, and types it once. Do not add a field here without an owner ruling.
 */
export const PAYMENT_LINK_FIELD = {
  amount: "amount",
  description: "description",
  /** D103: how long the link stays payable, one of `PAYMENT_LINK_EXPIRY`. */
  expiry: "expiry",
  /** Hidden. A UUID the page mints per render, so a double-submitted form
   *  returns the first link instead of creating a second (`docs/payments.md`
   *  §5.3). Not a field the owner sees. */
  idempotencyKey: "idempotency_key",
} as const;

export type PaymentLinkFieldKey = "amount" | "description" | "expiry";

/**
 * Expiry choices (D103: *"Add an expiry field"*, owner 2026-09-23). A select,
 * not a date picker: the owner thinks "give them a week", not in calendar
 * dates, and a fixed list cannot produce a link that expired before it was
 * sent. `hours` is the only value the action trusts; `label` is copy.
 */
export const PAYMENT_LINK_EXPIRY = [
  { value: "1d", label: "24 hours", hours: 24 },
  { value: "3d", label: "3 days", hours: 72 },
  { value: "7d", label: "7 days", hours: 168 },
  { value: "14d", label: "14 days", hours: 336 },
  { value: "30d", label: "30 days", hours: 720 },
] as const;

export const PAYMENT_LINK_EXPIRY_DEFAULT = "7d";

/** Field on the per-link Cancel / Check forms in the links list. */
export const PAYMENT_LINK_ID_FIELD = "link_id";

/**
 * Fixed currency. The storefront is CAD throughout (`src/lib/site.ts`
 * `priceNote`, every `Product.currency`), the shop is in Canada, and no
 * artboard or decision anywhere contemplates a second currency. Rendered, not
 * selectable — a currency select would be a field the owner never changes.
 */
export const PAYMENT_LINK_CURRENCY = "CAD";

/**
 * Ceiling on the typed amount. Not a design value and not a business rule —
 * nobody has set one. It exists so a slipped keyboard cannot mint a link for
 * six figures, and it is generous enough that a real four-tire-plus-wheels job
 * never approaches it. Revisit when the PSP is chosen and imposes its own.
 */
export const AMOUNT_MAX = 50_000;

/**
 * Smallest amount a link may carry: C$0.50, the card processor's minimum
 * charge. Below it the processor refuses the payment, so the link would be
 * unpayable.
 */
export const AMOUNT_MIN = 0.5;

/**
 * Description ceiling. Same reasoning as `MESSAGE_MAX_LENGTH` in
 * `src/features/product/actions.ts`: a generous guard, not a drawn limit.
 * Every gateway truncates a statement descriptor far below this.
 */
export const DESCRIPTION_MAX_LENGTH = 200;

/**
 * Payment-link result.
 *
 * `success` carries the generated URL **and** the submitted values, because
 * the success panel restates what the link is for — a bare URL with no amount
 * beside it is unverifiable at a glance, and the owner is about to paste it
 * into an email to a customer.
 *
 * `amount` is carried as the normalised display string (e.g. `"452.60"`), not
 * a number: it was validated as text, and re-formatting a float here is how
 * a cent goes missing.
 */
export type PaymentLinkState =
  | { status: "idle" }
  | {
      status: "invalid";
      errors: Partial<Record<PaymentLinkFieldKey, string>>;
      values: { amount: string; description: string; expiry: string };
    }
  /** The database could not be reached. Our fault, not the owner's input. */
  | { status: "unavailable"; values: { amount: string; description: string; expiry: string } }
  /** This page's idempotency key already made a link, and that link holds a
   *  different amount or description than the one just submitted (D145 audit,
   *  SEC-AUTH). Nothing new was created; `reference` names the link that
   *  exists. The key only changes on a reload, so the form says to reload. */
  | {
      status: "reused";
      reference: string;
      values: { amount: string; description: string; expiry: string };
    }
  | {
      status: "success";
      /** The customer's link, `https://pay.platinumwheels.ca/pay/<token>` in
       *  production (D100, D105). */
      url: string;
      /** `PW-10001`: what staff and the customer quote on the phone. */
      reference: string;
      amount: string;
      description: string;
      /** Already formatted for display in the shop's time zone. */
      expiresLabel: string;
      /** `true` while the gateway is in its sandbox: test cards only. */
      testMode: boolean;
    };

/** Result of the links list's Cancel and Check-payment buttons. */
export type LinkActionState =
  | { status: "idle" }
  | { status: "done"; message: string }
  | { status: "error"; message: string };

export const LINK_ACTION_INITIAL_STATE: LinkActionState = { status: "idle" };

export const PAYMENT_LINK_INITIAL_STATE: PaymentLinkState = { status: "idle" };
