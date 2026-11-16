# Mazbien Blueprint

A web app for Mazbien IntelliHub. A manager answers a few questions about their team's pains, gets a recommended AI training package with the reasons why, sees a starting price, and either reserves the package or asks to talk to an expert. No account is needed. An account is optional and lets a client follow their requests.

Built with Next.js (App Router), Tailwind CSS and Supabase (database and sign-in). Deployed on Vercel at https://mazbien-training-project.vercel.app.

> This project uses a newer Next.js than most documentation describes. Read `AGENTS.md` and the guides in `node_modules/next/dist/docs/` before changing framework code.

## Run it locally

1. `npm install`
2. Create `.env.local` with the two values from Supabase (Project Settings > API):
   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
   ```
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
| `/my-requests` | A signed-in client's own requests |
| `/admin/quotes`, `/admin/quotes/[id]` | Admin only: all requests, Top pains, status, add-ons, notes |

## Database (Supabase)

- `supabase/migrations/` holds the schema, run in order in the SQL Editor (each once):
  1. `001_schema.sql` creates every table, the security rules (Row Level Security on every table), `submit_request()` and the reference data (3 packages, 10 pains, 5 add-ons, 2 delivery options).
  2. `002_pricing_rules.sql` adds the `pricing_rules` table, a `seat_fee` column on requests, and replaces `submit_request()` with the new pricing. Safe to run while the previous version of the site is live.
  3. `003_drop_old_price_columns.sql` removes the old `packages.base_price` and `delivery_options.fee` columns. Run it only after the version of the site that reads `pricing_rules` is deployed.
  4. `004_booking_slots.sql` adds the training date (`slot_day`, `slot_part`) to requests, the `taken_slots()` lookup, and updates `submit_request()` to save a date. Safe to run before the site that sends dates is deployed.
  5. `005_ai_recommendation.sql` adds the `ai_proposals` table (stored AI proposals, also the daily-limit counter), `ai_package_id` and `ai_rationale` on requests, and updates `submit_request()` to save an AI proposal only when it matches a stored one for the same signed-in person. Safe to run before the site that uses it is deployed.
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

## Sign-in setup (Supabase and Vercel)

- Supabase > Authentication > URL Configuration: set **Site URL** to the live URL and add `https://mazbien-training-project.vercel.app/**` and `http://localhost:3000/**` under **Redirect URLs**.
- Keep **Confirm email** on (Authentication > Sign In / Providers > Email). Requests made before an account existed are matched by confirmed email.
- Vercel > Settings > Environment Variables: the two `NEXT_PUBLIC_SUPABASE_*` values above, for Production (and Preview if you use previews).
