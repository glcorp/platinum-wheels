# Rotate Neon and Vercel

**For any Claude session.** The owner will say something like *"rotate the Vercel Neon"* and give you only
this repo. This file is the whole context. Follow it; do not ask the owner to explain the background again.

The site runs on free plans that fill up. "Rotate" means: copy the database into a fresh Neon project, point
the Vercel project at it, prove the site works, and log it at the bottom of this file.

**This repo is public.** Never commit, print or paste a connection string, password, token, account email,
dump file or row counts file. Everything secret stays in `~/pw-rotate/` and `~/.pw-prod-db.env`.

## 1. Facts

| Thing | Value |
|---|---|
| Live site | `platinumwheels.ca` (`www` redirects to it), `admin.platinumwheels.ca`, `pay.platinumwheels.ca`. It is the shop's real site |
| Vercel | project `platinum-wheels`, Hobby plan, functions in `iad1`. **It moved to another team on 2026-12-05**, so older docs that say team `platninumwheels` are out of date. `vercel project ls` on the owner's Mac shows it; the right project is the one whose Production URL is `platinumwheels.ca` |
| Second Vercel project | `platinum-wheels-7xsv`, same team and same repo, no custom domain and no variables. Not the live site. Never point the database or a domain at it |
| Database | Neon, Postgres 18, about 40,000 products, about 91 MB. Its own Neon account since 2026-12-05 (`console.neon.tech`, not Vercel Storage), region AWS US East 2 (Ohio), 0.25 to 2 CU |
| How Vercel gets the address | `DATABASE_URL` and `DATABASE_URL_UNPOOLED`, **typed in by hand**, Production and Preview. So §3 step 5 is **option B** |
| The app reads | `DATABASE_URL` (pooled, host contains `-pooler`) |
| The build migrates with | `DATABASE_URL_UNPOOLED` (direct). `npm run build` runs `scripts/db-migrate.mjs` first and fails without it |
| Laptop scripts read | `IMPORT_DATABASE_URL` (direct) in `~/.pw-prod-db.env` |
| Photos | Cloudflare R2. Not affected by a rotation |
| DNS | Cloudflare, DNS only (grey cloud). Not affected by a Neon rotation |

### Which limit was hit

| Symptom | Limit | Go to |
|---|---|---|
| Database errors with code `53000`, "exceeded the quota" | Neon: 100 CU-hours a month | §3 |
| Neon `HTTP 402`, compute suspended | Neon: 5 GB network transfer a month | §3 |
| Writes fail, storage at 1 GB | Neon: 1 GB storage. A copy will be just as full: find what grew first | Tell the owner |
| Whole site answers `503 DEPLOYMENT_PAUSED` | Vercel: 4 h Active CPU, 360 GB-hrs memory, 1M invocations, 10 GB origin transfer or 200K ISR writes in 30 days | §4 |

Usage is on the Neon project's Overview page, right-hand column (Neon) and the Vercel team's Overview page (Vercel).

### Two things that save work

1. **Neon's limits are per project, not per account.** A new database in the *same* account starts with a full
   100 CU-hours and 5 GB. A second Neon account is not needed.
2. **It fills in 17 to 21 days because the database is awake most of the time.** The smallest compute is
   0.25 CU, so 100 CU-hours is 400 hours, or 16.7 days non-stop. Neon sleeps after 5 idle minutes. In December it
   used 95.7 CU-hours in 20.4 days, which means awake for up to 78% of the time. `src/proxy.ts` makes one uncached
   read (`productPageExists`) for every product page view, crawlers included, and each one can wake it.
   Rotating does not fix that. See §6.

## 2. Before you start

- **Rotate early: at about 80 CU-hours or 4 GB, between day 13 and day 17.** A database that is already locked
  cannot be read, so it cannot be copied until it is unlocked (§3, step 1).
- **Look at Vercel's usage first.** Rotating Neon ends in a redeploy, and every deploy starts with empty caches, so
  the next crawl renders and stores the pages again. That costs Active CPU and ISR writes. If either is above about
  80%, tell the owner before you redeploy: fixing Neon could be what pauses Vercel (§4).
- Check with the owner that nobody is mid-edit. **From the dump until the new deployment is live, staff must not
  save products, edit the top bar or create payment links.** Those writes would be lost. Shoppers are not
  affected: quotes go by email, not to the database.
- Check whether real payments are on (ask the owner, or `todo.md` items S1 to S5 and P7). If they are, pick a
  quiet hour: a payment made during the copy would be missing from the new database.
- Tools: `brew install libpq` (Postgres 18 `pg_dump`, `pg_restore`, `psql`). Older versions refuse to dump it.

**Who does what.** The owner signs in, creates the database, pastes connection strings into hidden prompts,
approves plan changes and deletes things. You do the rest. Never ask for a secret in chat.

## 3. Rotate Neon

About 20 minutes. The live site keeps using the old database until step 5, so nothing before that can break it.

### Step 1. Can the old database still be read?

Skip this if the site's product pages work. If it is locked, give the owner these two choices:
- **Unlock it for a few minutes (recommended).** Neon console → **Upgrade** → Launch
  plan. It bills by use (about $0.11 per CU-hour, no monthly minimum), so a copy costs
  cents. It needs a card, and the plan applies to every project in that Neon organization. Go back to Free
  after step 7. The owner clicks this, not you.
- **Wait** for the monthly reset. The catalogue stays down until then.

### Step 2. Create the new database (owner)

Neon console → the organization's **Projects** page → **New project**, in the account that is already in use:
- Region **AWS US East 1 (N. Virginia)**, next to the Vercel functions. Postgres **18**. Plan stays **Free**.
- **Better Auth off.** The app has its own sign-in.
- Name it with the date, for example `platinum-wheels-2027-01`.

Then **Connect**, turn **Connection pooling off**, and keep that direct string ready to paste. Creating it changes
nothing on the live site.

*If the database is ever back inside Vercel Storage:* create it there instead (Storage → Create Database → Neon,
region iad1, credential type password and not OIDC), press **Skip** at "Connect a Project", and use option A in step 5.

### Step 3. Copy

Save the script in §5 and run it in the owner's **terminal panel**, not in your own shell tool, because it asks
for the strings in a hidden prompt:

```bash
mkdir -p ~/pw-rotate && awk '/^# pw-rotate BEGIN/,/^# pw-rotate END/' docs/rotate-neon-vercel.md > ~/pw-rotate/pw-rotate.sh
```

```bash
bash ~/pw-rotate/pw-rotate.sh dump
```

Paste the **old** direct string. Wait for `DUMP-OK`. Then:

```bash
bash ~/pw-rotate/pw-rotate.sh load
```

Paste the **new** direct string. Wait for `LOAD-OK`.

It copies everything: catalogue, prices, SKUs, top bar, payment links and history, sequences and the migrations
table. `LOAD-OK` means every table has the same row count and the same content hash as the old one, and every
index, trigger, function and constraint came across. On `LOAD-FAILED`, stop: the site is still on the old
database and nothing is lost. The script refuses to load into a database that already has tables, so if it failed
because old and new differ, the owner deletes the new database and makes another before you retry.

It also writes the new string to `~/.pw-prod-db.env` and keeps the old file as `~/.pw-prod-db.old.env`.

### Step 4. Do not run migrations by hand

The migrations table was copied, so the next build finds nothing to apply. If `main` has a migration the old
database never ran, the build applies it. Both are fine.

### Step 5. Point Vercel at the new database

Since 2026-12-05 the variables are typed in by hand: **use B**. To check, open Vercel → Storage: only if a database
there lists `platinum-wheels` under Projects is it A.

**A. Connected through Vercel Storage (owner clicks, in this order):**
1. Old database → Projects → ⋮ → **Remove Project Connection**. This deletes the variables, not the data. The
   live site is unaffected, because a running deployment keeps the values it was built with.
2. New database → **Connect to Project** → `platinum-wheels`, Production and Preview, **no Connection Name**
   (a name would prefix the variables and the app would not find them), Sensitive on.
3. Settings → Environment Variables: `DATABASE_URL` and `DATABASE_URL_UNPOOLED` both exist and are new.

**B. Typed in by hand (the current setup):** the owner edits both under Settings → Environment
Variables, for Production and Preview. `DATABASE_URL` gets the **pooled** string (pooling on, host contains
`-pooler`); `DATABASE_URL_UNPOOLED` gets the **direct** one. If other `POSTGRES_*`, `PG*` or `NEON_*` variables
exist, nothing in this repo reads them; remove them so no old password is left behind.

Then redeploy: Vercel → Deployments → the current Production deployment → ⋮ → **Redeploy**, with **Use existing
Build Cache off**. New values only reach a new deployment.

### Step 6. Prove it

```bash
for u in / /tires /wheels /accessories "/search?q=winter" /cart; do curl -s -o /dev/null -w "%{http_code} %{time_total}s $u\n" "https://platinumwheels.ca$u"; done; curl -s -o /dev/null -w "%{http_code} admin\n" https://admin.platinumwheels.ca/login
```

- Every line is `200`. (`pay.platinumwheels.ca/` answers 404 by design.)
- The deployment is Ready and its build log says `db-migrate: migrations up to date.`
- `/tires` shows thousands of matches, not zero, and two product pages open with a price and photo.
- The owner signs in to the admin and sees products and payment links.
- **New** database → Usage: compute is rising. This is the proof that the site really moved.
- Vercel → Logs, last 15 minutes: no `53000` and no database errors.

Then check that nothing was written to the old database after the copy (paste the **old** string):

```bash
bash ~/pw-rotate/pw-rotate.sh drift
```

`DRIFT-NONE` is what you want. On `DRIFT-FOUND` it names the tables: show the owner, and redo those edits in the
admin. If a `payment_` or `stripe_` table is named, stop and work it out with the owner before anything is deleted.

**To undo:** put the old database back in step 5 and redeploy, or use Instant Rollback, which still holds the
old string. After the old database is deleted, **never** roll back to a deployment from before the rotation.

### Step 7. Clean up

1. Keep the old database for 7 days, disconnected, then the owner deletes it (Neon console → the old project → Settings →
   Delete). Check the name and creation date first: both projects are in the same list.
2. If step 1 switched the plan to Launch, the owner puts it back to Free.
3. Delete the local copies, which hold customer and payment data, and the old connection string:
   `bash ~/pw-rotate/pw-rotate.sh clean`
4. Add a row to both tables in §7 and push it. A push to `main` redeploys the site and empties its caches, so use one small PR.

## 4. When Vercel is the one that is full

Vercel counts usage per **team**, over 30 days. Rotating Neon does not help. A paused Hobby team also
**does not come back by itself** after the 30 days; it takes Vercel support or a move to a paid team.

**Tell the owner this before doing anything:** Vercel's terms limit Hobby to personal, non-commercial use, and
its fair use rules say getting around the limits is a violation. This is a shop's live site. Moving it from one
free team to another breaks both, and Vercel can take the site down without notice. The move that is safe is to
a **Pro team ($20 a month, with $20 of usage included)**. Only move to another Hobby team if the owner, having
read this, says so in that session.

The steps are the same for any destination:

1. **Run §3 steps 2 and 3 first**, so there is a verified copy of the database. Neon's docs say a connected
   database moves with the project; Vercel's say integrations must be added again. Do not rely on either.
2. The person moving it must be **Owner** of the current team and a member of the destination team.
3. Write down the **names** of all environment variables (Settings → Environment Variables).
4. Project → Settings → General → **Transfer Project** → choose the team. No downtime. Domains and environment
   variables go along; usage starts from zero. Logs do not move.
   If the destination belongs to a different login, use Vercel's transfer request instead
   (`POST /projects/{id}/transfer-request`, code valid for 24 hours).
5. In the new team, check:
   - every variable name from item 3 is there, then connect the database (§3 step 5);
   - Domains: the apex, `www`, `admin` and `pay` are all valid. If Vercel shows a new DNS target, update
     Cloudflare, and keep it **DNS only**;
   - Settings → Git is connected to this repo. **Linking a GitHub login to a second Vercel account removes it from
     the first**, and Hobby expects commits from the team's owner, so test that a push deploys;
   - Firewall rules, if any, and `STOREFRONT_URL` if the `vercel.app` address changed.
6. Redeploy, then run §3 step 6. Update §1 if anything there changed.

## 5. The script

Works with macOS's own bash. It never prints a connection string. For a test against a throwaway database, set
`PW_ROTATE_URL` instead of using the prompt.

```bash
# pw-rotate BEGIN
#!/usr/bin/env bash
# Usage: pw-rotate.sh dump | load | drift | clean      (docs/rotate-neon-vercel.md)
set -euo pipefail
umask 077
export PATH="/opt/homebrew/opt/libpq/bin:/usr/local/opt/libpq/bin:$PATH"
export PGCONNECT_TIMEOUT=20 PGTZ=UTC PGOPTIONS=""
OUT="${PW_ROTATE_DIR:-$HOME/pw-rotate}"
ENV_FILE="${PW_ROTATE_ENV:-$HOME/.pw-prod-db.env}"
CMD="${1:-}"
FAIL="$(printf '%s' "${CMD:-x}" | tr '[:lower:]' '[:upper:]')-FAILED"
die() { echo "$FAIL: $*"; exit 1; }
mkdir -p "$OUT"; chmod 700 "$OUT"

ask() { # $1 = OLD or NEW
  if [ -n "${PW_ROTATE_URL:-}" ]; then DBURL="$PW_ROTATE_URL"; else
    printf 'Paste the %s database DIRECT connection string (hidden), then Enter: ' "$1"
    IFS= read -rs DBURL </dev/tty; echo
  fi
  case "$DBURL" in postgres://*|postgresql://*) ;; *) die "that is not a postgresql:// address";; esac
  case "$DBURL" in *-pooler.*) die "that is the pooled address. Turn Connection pooling off and copy again";; esac
  HOST="$(printf '%s' "$DBURL" | sed -E 's#^[^:]+://([^@/]*@)?([^/?]+).*#\2#')"
  if ! psql "$DBURL" -XAtqc 'select 1' >/dev/null 2>"$OUT/err.txt"; then
    grep -qE '53000|quota' "$OUT/err.txt" && die "the database is locked by its quota. See §3 step 1"
    die "cannot connect: $(sed -E 's#postgres(ql)?://[^ ]*#[hidden]#g' "$OUT/err.txt" | head -3)"
  fi
  rm -f "$OUT/err.txt"
}
q() { psql "$DBURL" -XAtq -v ON_ERROR_STOP=1 -c "$1"; }

state() { # every table's row count and content hash, then sequences and object counts
  local t v
  q "select format('%I.%I', schemaname, tablename) from pg_tables
     where schemaname in ('public','drizzle') order by 1" > "$OUT/tables.txt"
  [ -s "$OUT/tables.txt" ] || return 0
  while IFS= read -r t; do
    v="$(q "select count(*) || ' ' || coalesce(sum(hashtextextended(x::text, 0)::numeric), 0) from $t x" </dev/null)" || die "could not read $t"
    echo "table $t $v"
  done < "$OUT/tables.txt"
  q "select 'sequence ' || schemaname || '.' || sequencename || ' ' || coalesce(last_value::text, 'unused')
     from pg_sequences where schemaname in ('public','drizzle') order by 1"
  q "select 'indexes ' || count(*) from pg_indexes where schemaname in ('public','drizzle')"
  q "select 'triggers ' || count(*) from pg_trigger where not tgisinternal"
  q "select 'constraints ' || count(*) from pg_constraint c join pg_namespace n on n.oid = c.connamespace
     where n.nspname in ('public','drizzle')"
  q "select 'functions ' || count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in ('public','drizzle') and not exists
       (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')"
}

case "$CMD" in
dump)
  command -v pg_dump >/dev/null || die "pg_dump not found: brew install libpq"
  ask OLD
  printf '%s' "$HOST" > "$OUT/old-host"
  q "show server_version_num" > "$OUT/old-version"
  state > "$OUT/old-state.txt"
  grep -q '^table public.products ' "$OUT/old-state.txt" || die "no products table here. Is this the old database?"
  grep -q '^table public.products 0 ' "$OUT/old-state.txt" && die "the products table is empty. Is this the old database?"
  pg_dump -Fc --no-owner --no-privileges -n public -n drizzle -f "$OUT/full.dump" "$DBURL"
  state > "$OUT/check.txt"
  cmp -s "$OUT/old-state.txt" "$OUT/check.txt" || die "someone wrote to the database during the dump. Run dump again"
  ls -lh "$OUT/full.dump"; cat "$OUT/old-state.txt"
  echo "DUMP-OK" ;;
load)
  [ -s "$OUT/full.dump" ] && [ -s "$OUT/old-state.txt" ] || die "run dump first"
  ask NEW
  [ "$HOST" != "$(cat "$OUT/old-host")" ] || die "that is the OLD database"
  [ "$(q "select count(*) from pg_tables where schemaname in ('public','drizzle')")" = 0 ] || die "this database already has tables. Use an empty one"
  [ "$(( $(q "show server_version_num") / 10000 ))" -ge "$(( $(cat "$OUT/old-version") / 10000 ))" ] || die "the new database runs an older Postgres"
  q "create extension if not exists pg_trgm" 2>/dev/null
  # "public" exists already on a new database, so its own CREATE line is left out.
  pg_restore --list "$OUT/full.dump" | grep -vE ' SCHEMA - public | COMMENT - SCHEMA public ' > "$OUT/list.txt"
  pg_restore --single-transaction --exit-on-error --no-owner --no-privileges -L "$OUT/list.txt" -d "$DBURL" "$OUT/full.dump" \
    || die "the restore stopped and was rolled back. The new database is still empty"
  q "analyze"
  state > "$OUT/new-state.txt"
  if ! diff "$OUT/old-state.txt" "$OUT/new-state.txt"; then die "old (<) and new (>) differ, see above. Do not switch the site"; fi
  if [ -f "$ENV_FILE" ]; then cp -p "$ENV_FILE" "${ENV_FILE%.env}.old.env"; fi
  { [ -f "$ENV_FILE" ] && grep -v '^\(export \)\{0,1\}IMPORT_DATABASE_URL=' "$ENV_FILE" || true
    printf "IMPORT_DATABASE_URL='%s'\n" "$DBURL"; } > "$OUT/env.tmp"
  mv "$OUT/env.tmp" "$ENV_FILE"; chmod 600 "$ENV_FILE"
  cat "$OUT/new-state.txt"
  echo "LOAD-OK" ;;
drift)
  [ -s "$OUT/old-state.txt" ] || die "run dump first"
  ask OLD
  [ "$HOST" = "$(cat "$OUT/old-host")" ] || die "that is not the database that was dumped"
  state > "$OUT/check.txt"
  if diff "$OUT/old-state.txt" "$OUT/check.txt"; then echo "DRIFT-NONE"; else echo "DRIFT-FOUND: changed since the dump, see above"; exit 1; fi ;;
clean)
  rm -f "$OUT/full.dump" "$OUT"/*-state.txt "$OUT"/check.txt "$OUT"/tables.txt "$OUT"/list.txt "$OUT"/old-host "$OUT"/old-version "$OUT"/err.txt "$OUT"/env.tmp "${ENV_FILE%.env}.old.env"
  echo "CLEAN-OK" ;;
*) echo "Usage: pw-rotate.sh dump | load | drift | clean"; exit 2 ;;
esac
# pw-rotate END
```

## 6. How to stop rotating

Mention this to the owner each time, in one line. Either one ends the cycle for Neon (Vercel's limits are separate, §4):

- **Let the database sleep.** Built 2026-12-27 (D203 in root `llm.md`): the proxy no longer reads the database for a
  known product, and stored pages last until the product changes. Watch the CU-hours for a week after it goes live;
  the estimate is 20 to 50 a month, not yet measured. **Each deploy clears the stored pages, so release in batches.**
- **Neon Launch plan.** Even if it never sleeps, 0.25 CU all month is about 183 CU-hours, or **about $20 a month**
  plus a little storage. No more rotations.

## 7. Log

Newest first. Dates, figures and reasons only: no account names, no addresses.

### Rotations

| Date | What | Why | Notes |
|---|---|---|---|
| about 2026-12-25 | Vercel, project moved to another team | ISR writes over | Seen on 2026-12-27; date not recorded |
| 2026-12-05 | Neon, new project in another account; Vercel, project moved to another Hobby team | Not recorded; both were over their October limits | Read off the dashboards on 2026-12-26, not logged at the time. Variables typed in by hand |
| 2026-10-21 | Neon, new project | 100 CU-hours used up, every catalogue page down | Prepared as a copy of the six catalogue tables, without payment data. The dump was taken; the switch itself was not recorded |

### Usage

Fill this in from the two Overview pages just before each rotation, so the trend shows. Free limits are in the header.

| Read on | Days covered | Neon compute (100 CU-h) | Neon transfer (5 GB) | Vercel Active CPU (4 h) | Vercel memory (360 GB-h) | Vercel ISR writes (200K) |
|---|---|---|---|---|---|---|
| 2026-12-26 | 20 (since 5 Dec) | 95.7 | 1.27 | 3 h 22 m | 178.7 | **260K, over** |
| 2026-10-21 to 26 | not recorded | **100, used up (21st)** | **5, used up (26th)** | **9 h, over** | **455, over** | not recorded |

Also in December: 101K function invocations of 1M, 3.2 GB origin transfer of 10 GB, 92K CDN requests of 1M,
91 MB of database storage.

**Share of the free limit used, October against December (%).** 100 is the limit.

```mermaid
xychart-beta horizontal
  title "Percent of the free limit used"
  x-axis ["Neon compute, Oct", "Neon compute, Dec", "Neon transfer, Oct", "Neon transfer, Dec", "Active CPU, Oct", "Active CPU, Dec", "Memory, Oct", "Memory, Dec", "ISR writes, Dec"]
  y-axis "%" 0 --> 240
  bar [100, 96, 100, 25, 225, 84, 126, 50, 130]
```

**Function invocations per day, 5 to 25 December (thousands).**

```mermaid
xychart-beta
  title "Function invocations per day, December 2026 (thousands)"
  x-axis [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25]
  y-axis "thousands" 0 --> 30
  bar [5.5, 1.3, 1.2, 3.4, 1.4, 0.8, 2.2, 2.1, 1.4, 2.5, 1.1, 2.2, 1.2, 1.3, 2.1, 1.3, 4.0, 13.0, 18.3, 28.7, 6.0]
```

**ISR writes per day, 5 to 25 December (thousands).**

```mermaid
xychart-beta
  title "ISR writes per day, December 2026 (thousands)"
  x-axis [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25]
  y-axis "thousands" 0 --> 90
  bar [5.1, 3.8, 3.8, 4.1, 1.3, 0.9, 1.9, 2.8, 2.2, 3.2, 3.2, 4.1, 3.5, 3.8, 3.5, 3.8, 12.0, 41.1, 49.9, 88.8, 17.1]
```

The daily values were measured off Vercel's charts, so they are close, not exact; the totals are Vercel's own.
The 25th was still being counted.

What the numbers say:
- **PR #70 helped.** It went live on 2026-12-05 and keeps product pages and listings between visits. Transfer, CPU
  and memory are all well below October. The two months cover different lengths of time, so treat it as a direction.
- **Neon compute did not improve.** It is still what runs out first, because it counts hours awake, not work done.
- **ISR writes are the new limit.** Keeping a page costs a write (one unit per 8 KB), so PR #70 moved some of the
  cost there.
- **22 to 24 December made most of it:** about 60% of the invocations and 69% of the ISR writes since the 5th.
  No deploy happened then. Crawlers are the likely cause, not confirmed: check Vercel → Observability or Firewall
  for the user agents.

October's figures come from PR #70, after crawlers were let in on 2026-10-20.

Limits and prices were read from the Neon and Vercel docs on 2026-12-26. Check them again if something does not
match: [Neon plans](https://neon.com/docs/introduction/plans) ·
[Neon on Vercel](https://neon.com/docs/guides/vercel-managed-integration) ·
[Vercel Hobby](https://vercel.com/docs/plans/hobby) ·
[Vercel fair use](https://vercel.com/docs/limits/fair-use-guidelines) ·
[Vercel project transfer](https://vercel.com/docs/projects/transferring-projects)
