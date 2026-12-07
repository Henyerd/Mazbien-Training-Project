# Mazbien Blueprint — product documentation

**Live:** https://www.mazbienblueprint.com
**Built for:** Mazbien IntelliHub (Uzoma Ezenwa, owner), Calgary
**Built by:** Carter Hein, ENTR 3360, Mount Royal University, Fall 2026

---

## 1. The problem

Mazbien IntelliHub sells AI training, but it has no set menu. Nobody, inside the company or outside it, can say what training a team needs until a discovery call has been held and a quote built from scratch. Nothing is written down and nothing is fixed, so Mazbien spends a call on every enquiry before a price exists, and the client waits days to hear a number.

That costs Mazbien the enquiries that never convert, and it costs the client the time between wanting training and being able to ask for budget.

## 2. Who it is for

**Primary user: a manager at a small or mid-sized business.** They have been told to get their team using AI. They have budget, or can get it. They have nobody in-house who can say what training is actually needed, and they do not want to sit through a sales call to find out what it costs.

**Secondary user: a Mazbien consultant.** They pick up the request, apply add-ons and upcharges, confirm the final quote and run the training.

## 3. What it does

1. The manager answers a short intake: their team, its size, how it uses AI today, and which problems are costing them most.
2. The site matches those answers to a package by fixed rules, and shows why.
3. If they are signed in and wrote anything in their own words, Claude writes a short plain-language explanation of the fit. The price never comes from the AI.
4. They see a starting price, broken down: package, extra people, delivery.
5. They reserve the package or ask for a call. No account is required.
6. A consultant sees the request on the dashboard, applies add-ons, adds private notes and moves it through New, Contacted, Confirmed or Lost.

An account is optional. It lets a client follow their own requests and open any one of them in full.

## 3a. The MVP boundary

**What it does today.** Collects a team's answers, matches them to a package by fixed rules, explains the fit, shows a starting price, takes a reservation or a request for a call, and gives a consultant a dashboard to work the request through to confirmed or lost. Clients can optionally hold an account and follow their own requests.

**What it deliberately does not do yet.** It takes no payment. It does not let a client change or cancel a request from the site. It does not write confirmed bookings into Google Calendar. It does not let Mazbien edit packages or prices from the admin side; those are SQL changes. And it does not let the AI decide a price or a package on its own. Each of those is a deliberate choice, with the reasoning in section 11.

## 3b. User roles and test accounts

| Role | Test account | What this role can do |
|---|---|---|
| **Visitor** (no account) | none needed | Browse packages, complete the intake, get a recommendation and a starting price, reserve a package or request a call |
| **Client** (with an account) | `client@blueprint-demo.com` | Everything a visitor can do, plus a list of their own requests and the full detail of any one of them. Never sees another client's request, and never sees consultant notes |
| **Consultant** (admin) | `admin@blueprint-demo.com` | Every request, filtered and paged by status; change a status; apply and remove add-ons; write private notes; see the most common problems clients pick |

Passwords are on the cover page. Both accounts were checked on the live domain on 7 December 2026.

An account is never required to get a price. That was deliberate: the whole point of the product is removing the gate between wanting training and knowing what it costs.

## 4. The packages

Tiers are set by content, not team size, and each includes the one below it.

| Package | Starting price | Covers | Extra person | Length |
|---|---|---|---|---|
| Foundations | $1,200 | up to 10 people | $60 | 1 day |
| Workflows | $2,500 | up to 10 people | $110 | 2 days |
| Scale | $5,000 | up to 10 people | $200 | 3 days |

Add-ons a consultant applies: executive briefing $400, extra department breakout $300, industry examples workshop $350, custom AI use policy $500, coaching at 30/60/90 days $600. In-person delivery adds $400. All prices in CAD.

A client whose needs point past the catalog (a custom build, a company-wide rollout, their own data at scale) is routed to an expert instead of a package, with no price shown.

### How a price is worked out

```
starting total = base price
               + max(0, headcount - included seats) x per-seat price
               + delivery fee (in-person only)
```

Prices live in the `pricing_rules` table, one row per package, so Mazbien can change them without a deploy. The rule is written twice: in `lib/blueprint-logic.ts` for what the visitor sees, and inside the database function `submit_request()` for what gets saved. The database copy is the one that counts, so nothing the browser sends can set a price.

## 4a. The main workflows, step by step

### Workflow 1 — A manager gets a price without talking to anyone

1. **Landing page.** The headline says what the product does, and a panel beside it cycles through worked examples: two real problems a team picked, and the package and price those answers lead to.
   *(Screenshot 1: home page)*
2. **Step 1 of 3, the team.** Which team, how many people, company name. Continue stays disabled until the required answers are there.
   *(Screenshot 3 shows the intake)*
3. **Step 2 of 3, the problems.** Up to three problems, plus what has held them back. A panel updates live as they pick, showing the package they are heading for and why.
   *(Screenshot 3: step 2 with the match panel)*
4. **Step 3 of 3, goals and delivery.** How hands-on, how comfortable the team is with AI, two optional free-text questions, and virtual or in person. Choosing in person opens a date picker of free half-day blocks read from Mazbien's calendar.
5. **Recommendation.** The matched package is flagged, with each picked problem shown against the module that fixes it. All three packages are side by side, so the client can trade up or down. If they are signed in and wrote free text, Claude adds a short explanation of the fit.
   *(Screenshot 4: recommendation page)*
6. **Summary.** Everything they chose, what is included, the price broken down, and the contact fields. The Reserve button stays disabled until the consent box is ticked.
   *(Screenshot 5: summary with the price breakdown)*
7. **Confirmation.** The quote, the booked half-day, and an optional offer to create an account to follow the request.
   *(Screenshot 6: confirmation page)*

Elapsed time for a first-time visitor: about three minutes.

### Workflow 2 — A consultant works the request

1. **Dashboard.** Every request, newest first, with counts per status and a card showing the problems clients pick most often.
   *(Screenshot 7: admin dashboard)*
2. **Open a request.** Everything the client answered, the quote as it stood when they sent it, and the AI's explanation if there was one.
   *(Screenshot 8: admin request detail)*
3. **Apply add-ons.** The database fills in each add-on's price at the moment it is applied, so the browser never sets it, and an add-on the package already includes is refused.
4. **Write private notes.** Visible to consultants only.
5. **Move the status.** New, Contacted, Confirmed or Lost. The client sees the status, in plain words, on their own request page.

### Workflow 3 — A client follows their request

1. **Create an account**, or sign in. Requests sent before the account existed are matched by confirmed email.
2. **My requests** lists their own requests, newest first.
3. **Open one** to see the answers they gave, their quote broken down, any add-ons a consultant has applied, and what the status means.

### Workflow 4 — Password reset

Request a link from the sign-in page, open it from the email, choose a new password, and land signed in. Links work once and expire. A link that arrives at the home page instead of the reset page is passed through automatically.

## 5. Architecture

```
  Browser (Next.js App Router, Tailwind)
      |
      |  fetch, same origin only
      v
  API routes  (app/api/**, Node runtime, server only)
      |                    |                      |
      | Supabase as the    | Anthropic            | Google Calendar
      | signed-in person   | (Claude Sonnet 5.5)  | (freeBusy, read only)
      v                    v                      v
  Postgres + Auth      explanation text       busy half-days
  (Row Level Security
   on all 11 tables)
```

Keys for Anthropic and Google exist only on the server. The browser never calls either one directly, and never holds a key.

Hosting: Vercel (Production and per-branch Previews). Database, sign-in and email: Supabase. Email delivery: Resend, sending from `hello@mazbienblueprint.com`.

## 6. Data model

```mermaid
erDiagram
    packages ||--o| pricing_rules : "priced by"
    packages ||--o{ pains : "fixed by a module in"
    packages ||--o{ add_ons : "already includes"
    packages ||--o{ requests : "quoted as"
    delivery_options ||--o{ requests : "delivered as"
    requests ||--o{ request_pains : "picked"
    pains ||--o{ request_pains : "picked in"
    requests ||--o{ applied_add_ons : "has"
    add_ons ||--o{ applied_add_ons : "applied as"
    requests ||--o| consultant_notes : "has"
    auth_users ||--o{ requests : "sent by"
    auth_users ||--o{ ai_proposals : "asked for"
    auth_users ||--o| admins : "may be"
```

| Table | What it holds |
|---|---|
| `packages` | The three packages: name, tagline, length, the modules added at that tier and a sentence about each |
| `pricing_rules` | One row per package: base price, included seats, per-seat price, delivery fee |
| `pains` | The problems a client can pick, each pointing at the package and module that fixes it |
| `add_ons` | Extras a consultant applies, and which package already includes one |
| `delivery_options` | Virtual or in person |
| `requests` | One client request: contact details, intake answers, the quote as it stood when sent, status, and any booked half-day |
| `request_pains` | Which problems a request picked (at most 3, enforced in the database) |
| `applied_add_ons` | Add-ons a consultant applied, with the price at the moment they applied it |
| `consultant_notes` | Private notes. Consultants only, never sent to a client |
| `admins` | Which accounts are consultants |
| `ai_proposals` | AI proposals already written, which also acts as the per-person daily counter |
| `auth_users` | Supabase's own accounts table (`auth.users`) |

A quote is stored as a snapshot. Later price changes never alter a request that has already been sent.

**Synthetic data.** The database holds 122 requests. Of these, **52 are synthetic records** created by `supabase/seed_demo_requests.sql`: invented Calgary-area companies, contacts and email addresses, spread across the four statuses and the last 90 days, with problems, add-ons and consultant notes attached. They exist so the dashboard, its filters, its paging and the Top pains card show something meaningful. The remaining 70 came from my own testing across the term. No real client data is in the system.

## 7. Security

Two layers, and the second does not depend on the first being right.

**In the database.** Row Level Security is on for all 11 tables. A client can read a request only when it is theirs by account or by confirmed email. Only consultants read everything or change a status. Consultant notes are consultants-only. Nobody inserts a request directly: it goes through `submit_request()`, which re-checks every answer and works out the price itself.

**In the API routes.** Every route checks the caller before touching data: `401` when nobody is signed in, `403` when someone is signed in but is not a consultant. The client routes return `404` for a request that is not the caller's own, consultants included, so the client view cannot be used to open someone else's request.

Because each route talks to Supabase as the signed-in person rather than with a master key, a mistake in a route still cannot hand over data the database would refuse.

**Accounts.** Email and password through Supabase Auth, with email confirmation on and password reset by emailed link. Passwords are only ever stored hashed by Supabase and are never visible to the app.

## 8. The AI workflow

On the recommendation page, a signed-in client who wrote anything in their own words gets a short explanation of why a package fits, written by Claude Sonnet 5.5 at `POST /api/ai-recommendation`.

What is enforced in code, not merely asked for in the prompt (`lib/ai-validate.ts`, `lib/ai-handler.ts`):

- The proposed package must be a real, active one, and never below what the picked problems require.
- The expert path never reaches the model at all.
- The explanation is rejected if it mentions money, or contains a number the client did not write.
- No price is ever sent to the model, and no price ever comes back from it.
- Names, emails and company names are never sent.

If anything fails — a model error, a timeout, a rejected answer, the daily limit, no session — the page falls back to the rules-based recommendation and the intake carries on. The client is never blocked by the AI. Each set of answers is asked once per person, with a limit of 10 new proposals per person per 24 hours.

The saved explanation appears on the consultant's view beside the rules-based recommendation, labelled as AI-written and not checked by a person.

## 9. External data

**Google Calendar.** When a client picks in-person delivery, the intake shows open half-day blocks from Mazbien's booking calendar for the next 30 days, read through Google's freeBusy API with a read-only service account. freeBusy returns busy times only, never event titles. Blocks already held by another active request are hidden, so two clients cannot book the same half-day. If the calendar cannot be reached for any reason, the intake says a consultant will confirm the date and the request still saves.

## 10. API endpoints

See the table in [README.md](../README.md#api-endpoints) for all 14 routes, what each does and who can call it.

## 11. Known limits

- Consultants add the agreed date to Google Calendar by hand; the service account can only read.
- Clients cannot change or cancel a request from the site.
- No payment is taken. "Reserve" records interest; a consultant confirms the final quote.
- The pricing rule exists in two places and must be changed in both.
- Prices shown are starting estimates; add-ons applied later change the total.

## 12. What comes next

1. Let a client change or cancel a request, and see add-ons a consultant has applied as they are applied.
2. Write the agreed date to Google Calendar once a request is confirmed.
3. Take a deposit at the point of reserving.
4. Let Mazbien edit packages, modules and prices from the admin side instead of in SQL.
5. Report on which problems clients pick most, so Mazbien can shape future packages around real demand.
