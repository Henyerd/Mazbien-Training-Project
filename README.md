# Mazbien Blueprint

A web app for Mazbien IntelliHub. A manager answers a few questions about their team's pains, gets a recommended AI training package with the reasons why, sees a starting price, and either reserves the package or asks to talk to an expert. No account is needed. An account is optional and lets a client follow their requests.

Built with Next.js (App Router), Tailwind CSS and Supabase (database and sign-in). Deployed on Vercel at **https://www.mazbienblueprint.com** (the Vercel address https://mazbien-training-project.vercel.app still works).

> This project uses a newer Next.js than most documentation describes. Read `AGENTS.md` and the guides in `node_modules/next/dist/docs/` before changing framework code.

## Run it locally

1. `npm install`
2. Create `.env.local` with the values in [Environment variables](#environment-variables). Only the two `NEXT_PUBLIC_SUPABASE_*` values are needed to start the site; the rest switch on the booking calendar and the AI explanation.
3. `npm run dev`, then open http://localhost:3000.

`npm run build` makes the production build and `npm run lint` checks the code.

## Pages

| Page | What it is |
|---|---|
| `/` , `/packages` | Home and the three packages |
| `/assess/team` > `/assess/pains` > `/assess/goals` | The intake |
| `/recommendation` > `/summary` > `/confirmation` | Recommendation, recap and reserve, thank you |
| `/expert` | Message to a Mazbien expert (no package or price) |
| `/signup`, `/login` | Optional accounts (email and password) |
| `/forgot-password`, `/reset-password` | Password reset by emailed link |
| `/my-requests`, `/my-requests/[id]` | A signed-in client's own requests, and one in full |
| `/privacy` | What is collected, why, who sees it, how long it is kept |
| `/admin/quotes`, `/admin/quotes/[id]` | Admin only: all requests, Top pains, status, add-ons, notes |

A password reset link can arrive at `/` instead of `/reset-password`, because Supabase builds it from the project's Site URL. The home page spots a recovery token and passes it on, so those links still work.

## Environment variables

Set these in `.env.local` for local work and in Vercel (Settings > Environment Variables) for Production and Preview. Only the two `NEXT_PUBLIC_` ones are sent to browsers; never add that prefix to any of the others.

| Name | Required | What it is |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL (Project Settings > API) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Supabase publishable (anon) key |
| `ANTHROPIC_API_KEY` | For the AI explanation | Anthropic API key. Without it the site falls back to the rules-based recommendation |
| `ANTHROPIC_MODEL` | No | Defaults to `claude-sonnet-5-5` |
| `AI_DAILY_LIMIT` | No | New AI proposals per person per 24 hours. Default 10 |
| `AI_RECOMMENDATIONS_ENABLED` | No | `false` switches the AI off without a deploy |
| `GOOGLE_SERVICE_ACCOUNT_JSON_BASE64` | For booking dates | Service account key file as one base64 line |
| `GOOGLE_CALENDAR_ID` | For booking dates | The calendar to read free/busy from |

## API endpoints

Every route below answers in JSON and checks who is calling before it touches data. Each one talks to Supabase as the signed-in person, so the database's Row Level Security still applies underneath: a mistake in a route cannot hand over data the database would refuse. Shared helpers live in `lib/api.ts`.

| Method and path | What it does | Who can call it |
|---|---|---|
| `GET /api/catalog` | Active packages, prices, problems, add-ons, delivery options | Anyone |
| `POST /api/requests` | Sends a request (reserve, call or custom plan) | Anyone |
| `GET /api/availability` | Open half-day blocks for in-person training | Anyone |
| `POST /api/ai-recommendation` | AI-written explanation of the package fit | Signed in |
| `GET /api/my-requests` | The caller's own requests | Signed in |
| `GET /api/my-requests/:id` | One of the caller's own requests, in full | Signed in, and theirs |
| `GET /api/admin/requests` | One page of requests, filtered by status | Consultants |
| `GET /api/admin/requests/counts` | How many requests have each status | Consultants |
| `GET /api/admin/insights/pains` | The most common problems clients pick | Consultants |
| `GET /api/admin/requests/:id` | One request with problems, add-ons and notes | Consultants |
| `PATCH /api/admin/requests/:id` | Changes a request's status | Consultants |
| `PUT /api/admin/requests/:id/notes` | Saves the consultant's private notes | Consultants |
| `PUT /api/admin/requests/:id/add-ons/:addOnId` | Applies an add-on to a quote | Consultants |
| `DELETE /api/admin/requests/:id/add-ons/:addOnId` | Removes an applied add-on | Consultants |

Not signed in gets `401`. Signed in but not a consultant gets `403`. A request that is not the caller's own gets `404` from the client routes, consultants included, so the client view can never open someone else's request. Consultant notes are never selected by any client route.

## Database (Supabase)

- `supabase/migrations/` holds the schema, run in order in the SQL Editor (each once):
  1. `001_schema.sql` creates every table, the security rules (Row Level Security on every table), `submit_request()` and the reference data (3 packages, 10 pains, 5 add-ons, 2 delivery options).
  2. `002_pricing_rules.sql` adds the `pricing_rules` table, a `seat_fee` column on requests, and replaces `submit_request()` with the new pricing. Safe to run while the previous version of the site is live.
  3. `003_drop_old_price_columns.sql` removes the old `packages.base_price` and `delivery_options.fee` columns. Run it only after the version of the site that reads `pricing_rules` is deployed.
  4. `004_booking_slots.sql` adds the training date (`slot_day`, `slot_part`) to requests, the `taken_slots()` lookup, and updates `submit_request()` to save a date. Safe to run before the site that sends dates is deployed.
  5. `005_ai_recommendation.sql` adds the `ai_proposals` table (stored AI proposals, also the daily-limit counter), `ai_package_id` and `ai_rationale` on requests, and updates `submit_request()` to save an AI proposal only when it matches a stored one for the same signed-in person. Safe to run before the site that uses it is deployed.
  6. `006_industry_catalog.sql` replaces the camp-era catalog with the workplace one: Foundations, Workflows and Scale, a sentence of detail per module (`packages.inclusion_details`), workplace problems, service add-ons, and market prices. Old packages keep their ids and old problems and add-ons are switched off rather than deleted, so requests already sent still read correctly.
  7. `007_lower_prices.sql` brings the prices down to what a small or mid-sized business signs off: $1,200 / $2,500 / $5,000, with add-ons and the in-person fee scaled to match.
- `supabase/seed_demo_requests.sql` adds 52 invented requests with their problems, add-ons and consultant notes, spread across the four statuses and the last 90 days, so the dashboard, its filters, its paging and the Top pains card all have something real to show. Safe to run twice: it checks for one of its own companies first and does nothing if the demo data is already there. It changes nothing that already exists.
- `supabase/seed.sql` wipes all requests (and their pains, add-ons and notes) and loads 60 fake ones. Paste it into the SQL Editor and run it; run it again any time to reset. It needs 001 and 002 run first. It never touches the packages, pains, add-ons, delivery options, pricing rules or admins. Everything in it is invented. Four requests use `client@blueprint-demo.com`, so that demo account's My requests page has data.
- Prices live in the `pricing_rules` table (one row per package), so Mazbien can change them without code. A quote total is:
  `base_price + max(0, headcount - included_seats) * per_seat_above + delivery_fee` (the delivery fee only for in-person training).
  The rule is written twice, in `lib/blueprint-logic.ts` (what the visitor sees) and in `submit_request()` (what gets saved). The database copy is the one that counts. Change both together.
- Pains and add-ons live in tables too.
- Clients send requests through the `submit_request()` function, which checks every answer and works out the package and price itself.

### Making someone an admin

Create the account first (sign up on the site), then run this in the SQL Editor with their email:

```sql
insert into public.admins (user_id)
select id from auth.users where email = 'someone@example.com';
```

## In-person training dates (Google Calendar)

When a client picks in-person delivery, the intake shows open half-day blocks from Mazbien's shared booking calendar (Mon-Fri, 9-1 and 1-5 Mountain Time, the next 30 days, starting tomorrow). If any come back, picking one is required. If none come back for any reason (Google down, a slow answer, a missing key, a fully booked calendar), the intake says "A consultant will confirm your date" and carries on, and the request saves without a date.

- The browser only calls our own `GET /api/availability`. That route (server only) asks Google's freeBusy API, which returns busy times and never event titles, using a service account. Errors are logged on the server; the key never is.
- The service account only has read access, so it can't create calendar events. A chosen block is saved on the request (`slot_day` + `slot_part`) and shown on the admin request page; a consultant adds it to the calendar by hand. To avoid double bookings, blocks already requested by another active request are hidden.
- Set two environment variables, in `.env.local` and in Vercel (Settings > Environment Variables, Production). Do not prefix them with `NEXT_PUBLIC_`, which would send them to browsers:
  - `GOOGLE_SERVICE_ACCOUNT_JSON_BASE64`: the service account key file as one base64 line. Make it with `base64 -i path/to/key.json | tr -d '\n' | pbcopy`, then paste.
  - `GOOGLE_CALENDAR_ID`: the calendar to read (for a Google calendar, its email address; for the prototype, the calendar that stands in for Mazbien's).
- The Google Calendar API must be enabled on the Google Cloud project, and the calendar shared with the service account's email ("See only free/busy" is enough).
- The hours are read in the zone set by `BOOKING_TIMEZONE` in `lib/availability.ts` (`America/Edmonton`). Time zone rules differ between systems for Alberta, so change that one line if "Mountain Time" should mean something else (for example `America/Denver`). Dates are stored as a local date plus morning/afternoon, so the database never depends on time zone rules.

## AI-written recommendation (Anthropic)

On the recommendation page, a **signed-in** client who wrote free text (the "something else" pain, "what would success look like", or "anything you've tried") gets a short plain-language explanation of why a package fits, written by Claude Sonnet 5.5. Everyone else sees the rules-based recommendation exactly as before, and signed-out clients who wrote free text see a "sign in for a personalised explanation" nudge.

- The browser only calls our own `POST /api/ai-recommendation`. That route (server only, requires a Supabase session) is the only place Anthropic is called.
- Rules enforced in code (`lib/ai-validate.ts`, `lib/ai-handler.ts`), not just in the prompt:
  - The proposed package must be a real, active package and never below what the selected pains need.
  - The expert-path pain skips the AI entirely.
  - The explanation is rejected if it mentions money or contains a number the client didn't write.
  - Prices are never sent to the model and never come from it: the price is always worked out from `pricing_rules`.
- If anything fails (model error, timeout, refusal, malformed or rejected answer, daily limit, no session) the page shows the rules-based recommendation and the intake carries on. The full error is logged on the server, with keys scrubbed.
- Each set of answers is asked once per person (`ai_proposals`), and one person gets at most 10 new proposals per 24 hours. The call costs roughly half a cent or less.
- Environment variables (Vercel and `.env.local`; never `NEXT_PUBLIC_`):
  - `ANTHROPIC_API_KEY` (required).
  - `ANTHROPIC_MODEL` (optional, default `claude-sonnet-5-5`).
  - `AI_DAILY_LIMIT` (optional, default 10).
  - `AI_RECOMMENDATIONS_ENABLED=false` switches the feature off without a deploy.
- The saved explanation appears on the admin request page with the rules-based recommendation beside it. It is labelled as AI-written and not checked by a person.

## Accounts, email and privacy

**Sign-in setup (Supabase and Vercel)**

- Supabase > Authentication > URL Configuration: **Site URL** is `https://www.mazbienblueprint.com`. Under **Redirect URLs**: `https://www.mazbienblueprint.com/**`, `https://mazbienblueprint.com/**`, `https://mazbien-training-project.vercel.app/**`, `https://*-mazbien-project.vercel.app/**` (preview builds) and `http://localhost:3000/**`.
- Keep **Confirm email** on (Authentication > Sign In / Providers > Email). Requests made before an account existed are matched by confirmed email.
- Vercel > Settings > Environment Variables: the values in [Environment variables](#environment-variables), for Production and Preview.

**Email delivery (Resend)**

Supabase's built-in email only sends a few messages an hour and is not meant for real use, so signup and reset emails go out through Resend on the project's own domain.

- The domain `mazbienblueprint.com` is verified in Resend; its DNS records sit in Vercel (Resend's Auto configure added them).
- Supabase > Authentication > Emails > SMTP Settings: sender `hello@mazbienblueprint.com`, host `smtp.resend.com`, port `465`, username `resend`, password a Resend API key with sending access.
- The **Confirm signup** and **Reset password** templates are branded. The reset button points straight at `https://www.mazbienblueprint.com/reset-password?token_hash={{ .TokenHash }}&type=recovery` rather than relying on the redirect the site sends, because Supabase falls back to the Site URL.
- Work email systems often hold or rewrite mail from a new domain. Use a personal address when testing.

**Privacy and consent**

- `/privacy` says what is collected, why, who can see it, what the AI does and does not receive, and how to ask for deletion.
- A tick box is required before contact details are stored: on the summary page, the expert form and signup. The buttons stay disabled until it is ticked.
- Only what the quote needs is collected. No payment details, no home addresses, nothing about individual employees. The AI never receives names, emails, company names or prices.

## Where the code lives

```
app/(client)/        Everything a client sees: home, packages, the three intake
                     steps, recommendation, summary, confirmation, sign-in,
                     password reset, My requests, privacy
app/admin/           The consultant side: request list and one request in full
app/api/             All 14 endpoints (see the table above)
components/          Shared UI: buttons, cards, the home page panel, the price
                     breakdown, the date picker, status pills
lib/                 The logic (below)
supabase/migrations/ The database, in order. Run them once each, in sequence
```

The pieces worth knowing in `lib/`:

| File | What it holds |
|---|---|
| `blueprint-data.ts` | The shapes everything else uses: `Tier`, `Pain`, `AddOn`, plus fixed copy and the in-person delivery id |
| `catalog.ts` | Reads the catalog out of the database and caches it for a request |
| `blueprint-logic.ts` | **The recommendation and the price the visitor sees.** Which package covers which problems, extra-seat maths, totals |
| `requests.ts` | One saved request and its quote, shared by the client and consultant views |
| `request-row.ts` | Turns a database row into that shape. Used by the API routes |
| `api.ts` | **Shared by every endpoint:** `requireUser()`, `requireAdmin()`, JSON replies, error handling that never leaks a key |
| `submit-request.ts` | Sends a client's answers to `POST /api/requests` |
| `admin-requests.ts` | The consultant screens' data: lists, counts, status changes, add-ons, notes |
| `ai-prompt.ts`, `ai-inputs.ts` | What Claude is asked, and what it is allowed to see |
| `ai-validate.ts`, `ai-handler.ts` | **The guardrails.** Rejects a proposal below what the problems need, or any answer mentioning money or an invented number |
| `anthropic-call.ts` | The call itself, with the timeout and the daily limit |
| `google-freebusy.ts`, `availability.ts` | Free half-day blocks from Mazbien's calendar, and the blocks already held |
| `safe-error.ts` | Scrubs keys and tokens out of anything logged |

**The two places the price rule lives.** `lib/blueprint-logic.ts` works out what the visitor sees. The database function `submit_request()` works it out again when the request is saved, and the saved copy is the one that counts. Change both together, and change the database one first.

## Known limits

- **Consultants add calendar events by hand.** The service account can only read free/busy, so a chosen block is saved on the request and shown to the consultant, not written to Google Calendar.
- **The pricing rule is written twice**, in `lib/blueprint-logic.ts` (what the visitor sees) and in `submit_request()` (what gets saved). The database copy is the one that counts. Change both together.
- **Clients cannot change or cancel a request** from the site; they reply to the consultant.
- **No payment is taken.** "Reserve" records interest; a consultant confirms the final quote.
- **A reset link works once.** Asking for a second one cancels the first.
- **Prices are starting estimates.** Add-ons applied by a consultant change the total after the client sees it.
