# src/generated

## Purpose
Code the build writes for the app to import. Delete it and `src/proxy.ts` cannot compile.

## Owns
- `product-slugs.js` (git-ignored): the hashes of every listed product's slug, written by
  `scripts/product-slugs.ts` during `npm run build` (D203). `next.config.ts` writes an empty one when it is missing, so
  `next dev` starts on a fresh checkout.
- [`product-slugs.d.ts`](product-slugs.d.ts): its type, committed.

## Rules
- Nothing here is edited by hand, and only `src/features/catalog/known-slugs.ts` imports it.

## Decisions
D203 (root `llm.md` §5b).

## Connects to
- Depends on: `scripts/product-slugs.ts`, `src/lib/slug-hash.ts`.
- Depended on by: `src/features/catalog/known-slugs.ts`, and through it `src/proxy.ts`.

## Don't
- Don't commit the `.js`: it is the catalogue as one build saw it.

## Open
None.
