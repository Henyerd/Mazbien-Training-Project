# Mazbien Blueprint: Build Document v0.2 (Technical Foundation)

Read this together with `BUILD.md`. Everything in `BUILD.md` still applies (design system, "Do NOT include" list, routes) unless this document changes it.

## What changes in v0.2

1. The intake asks about the team's pains instead of goal checkboxes.
2. Requests, packages, pains and add-ons move from code and browser storage into Supabase tables.
3. Visitors can create an account, sign in, sign out, and stay signed in after refresh. Signed-in clients get a "My requests" page. Admins get the admin pages; everyone else is locked out.
4. The admin list gets a "Top pains" card.
5. The database is seeded with realistic fake data that can be wiped and reloaded.

The core promise stays: a client can get a recommendation, a starting price, and reserve without an account. An account is optional.

## New intake

Step 1, Your team (unchanged): team, headcount, company name (optional).

Step 2, Your pains:

Q1 "Where does your team lose the most time?" Pick up to 3. Each pain maps to one package module or to the expert path.

| Pain | Fixed by | Package |
|---|---|---|
| Writing emails, reports and documents | Creative Storytelling with AI | Bronze |
| Making visuals for presentations or social media | AI Art & Image Creation | Bronze |
| Producing video content | AI Video Creation | Silver |
| Audio, podcasts or voiceovers | AI Audio & Podcast Creation | Silver |
| Answering the same customer questions over and over | Build a Custom Chatbot | Gold |
| Keeping our website up to date | Website Creation with AI | Gold |
| Keeping up with marketing content | AI Content Creation | Gold |
| Finding new business opportunities | Digital Entrepreneurship | Gold |
| Automating whole workflows or working with company data | (no package) | Expert |
| Something else | (no package) | none |

"Something else" shows a required short text box when selected. It does not affect the package.

Q2 "What's held you back from using AI?" Pick any: Don't know where to start; Worried about data safety; Tried it and it didn't stick; No time to learn; Leadership isn't sold yet. Context for the consultant only. "Worried about data safety" adds a soft note: "A Mazbien expert can walk you through keeping your data safe."

Step 3, Your goals and delivery:

Q3 "How hands-on should the training be?" (required, one choice): Understand the basics (Bronze); Make things with AI (Silver); Build our own tools (Gold).
Q4 "How comfortable is your team with AI today?" (existing three options, context only).
Q5 "What would success look like in 3 months?" (optional text).
Q6 "Anything you've tried that didn't work?" (optional text).
Q7 Delivery: Virtual (included) or In-person at Mazbien headquarters (+$400).

Remove the old goal checkbox step and the old details step. The flow becomes: `/assess/team` → `/assess/pains` → `/assess/goals` → `/recommendation` → `/summary` → `/confirmation`. Keep `/packages`, `/expert`.

## Recommendation rule

Recommended package = the highest package needed by either (a) any selected pain or (b) the hands-on answer. Same answers always give the same package.

Reasons shown on the "Your match" box and `/recommendation`:
- One line per selected pain: "Producing video content → AI Video Creation (Silver)".
- If the hands-on answer raises the package: "Your pains fit Bronze, but you want to build your own tools, which is in Gold."
- If the expert pain is selected: the existing expert banner.

The "Your match" box stays live on steps 2 and 3. Tier switching on `/recommendation` stays exactly as it works now.

## Database

Propose the schema before building it (see Build order, Step A). These decisions are mine and must be in the proposal:

1. **Packages, pains, and add-ons live in tables, not code.** Mazbien should be able to change a price or add a pain without a developer. Package inclusions can be a text list on the package row. Each pain points to the package that fixes it (or none for expert / something else). Each add-on points to the package that already includes it (or none for the industry workshop), so add-ons already in a request's package stay hidden.
2. **Requests save a snapshot of the quote.** Each request stores the package it was quoted and the base price, delivery fee and starting total at that moment. If package prices change later, old requests keep their original numbers.
3. **Selected pains get their own linking table** (a request can have up to 3 pains, a pain appears on many requests). This is what powers the "Top pains" card.
4. **Blockers are a simple list column on the request**, not their own table, because they don't drive any logic.
5. **Admins are a table** of user ids, used by both the app and the database security rules. No hardcoded admin email list in the frontend.
6. **Applied add-ons get their own linking table** between requests and add-ons.

Security (Row Level Security on every table):
- Packages, pains, add-ons: anyone can read. Only admins can change.
- Requests: anyone, signed in or not, can create one. A signed-in client can read only their own requests: rows where `user_id` is theirs, or where the request email matches their verified account email (so a request made before signing up shows up once they create an account with the same email). Admins can read and update all requests.
- Request pains and applied add-ons: follow the same rules as their request.
- Admins table: only admins can read it.

Clients never see consultant notes or add-ons that haven't been applied, and can't change status.

## Accounts and sign-in

Use Supabase email and password auth, following the AuthContext pattern from Session 9.

- `/signup`: email, password, confirm password. `/login`: email, password. Both with clear error messages.
- Sign out from the header.
- Session persists across refresh.
- Header, signed out: logo, Packages, Sign in. Signed in: logo, Packages, My requests, Sign out. Admins also see Admin.
- `/my-requests`: only the signed-in user's requests (company, package, starting price, status, date). Empty state: "No requests yet. Start your plan to get a recommendation." with a Start button. Signed out: "Sign in to see your requests."
- `/confirmation`: if signed out, add "Create an account to track this request" linking to `/signup` with the email pre-filled.
- `/admin/*`: signed out → send to `/login`. Signed in but not an admin → "Admin access only" with a lock icon. Admin → full access.
- Explain what I need to set in the Supabase dashboard (Site URL and redirect URLs for `mazbien-training-project.vercel.app`) and in Vercel, step by step, in plain language.

## Admin changes

- Requests come from the database, not localStorage. Remove the localStorage request store and the "Clear demo requests" button. Update the banner to: "Live requests from the database."
- Status changes, applied add-ons and consultant notes save to the database.
- Add a "Top pains" card above the list: the 5 most common pains across all requests, with counts.

## Seed data

Write a seed script I can run to wipe and reload all fake data in one command, and tell me exactly how to run it.

- Reference data: the 3 packages, 10 pains, 5 add-ons.
- Fake requests: number to be confirmed after Session 12 (default 60 until I say otherwise).
- Clearly fictional company and contact names, fictional emails on a domain like `example.com`. No real people, no real Mazbien information.
- Realistic variety: all teams represented, headcounts mostly 2 to 15, packages weighted toward Bronze and Silver, statuses mixed (mostly New and Contacted, some Confirmed and Lost), dates spread over the last 60 days, some with add-ons, some with notes, some with free-text answers that sound like real managers.
- Starting totals must match the recommendation rule and prices.
- One demo client account with a few requests, and one demo admin account, with throwaway passwords I'll list in my submission.

## Build order (stop after each step and tell me how to test it)

A. **Propose the schema only.** Plain-language explanation of each table, one example row, how tables connect, and who can read or change what. Do not create anything.
B. New intake (pains, goals) and the new recommendation rule, still using in-code data.
C. Create the tables, security rules and reference data in Supabase. Switch the app to read packages, pains and add-ons from the database.
D. Save requests to the database. Admin pages read and update the database.
E. Accounts: sign up, sign in, sign out, My requests, admin lock. Dashboard and Vercel setup instructions.
F. Top pains card.
G. Seed script and demo accounts.
H. Final pass on the live Vercel URL: every requirement below works there, not only on localhost.

## Done when

- A new visitor can create an account, sign in, sign out, and stay signed in after refresh on the live URL.
- Signed-in clients see only their own requests on `/my-requests`.
- Non-admins can't open admin pages; admins can.
- Every table has a primary key, linked tables use foreign keys, and Row Level Security is on.
- Requests save to the database and show on the admin side for anyone, from any browser.
- The seeded data meets the agreed minimum and looks like it came from Mazbien's world.
- `npm run build` passes.
