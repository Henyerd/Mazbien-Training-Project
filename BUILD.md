# Mazbien Blueprint: Build Document for v0.1

## What we're building

Mazbien Blueprint is a web app for Mazbien IntelliHub. A manager who has been told to get their team using AI answers a few questions, gets a recommended training package with a plain reason why, sees a starting price, and either reserves the package or asks to talk to an expert. No account, no sales call needed to see a price.

A hidden admin side lets Mazbien consultants see incoming requests, update status, and apply add-ons.

This is v0.1. Clickable, consistent, one real interaction. No database writes, no login, no payments yet.

## Tech context (read before coding)

- Next.js App Router, TypeScript, Tailwind. Already set up in this repo.
- Supabase client files already exist in `utils/supabase/`. Keep them. Do not use them yet.
- `app/page.tsx` is currently a Supabase test page that reads `todos`. Replace it with the real landing page.
- Store all package, goal, and pricing data in one file: `lib/blueprint-data.ts`. Store the recommendation and pricing logic in `lib/blueprint-logic.ts`. Pages import from these. No hardcoded prices inside pages.
- Keep the client's answers across the intake steps with a React context provider in `app/(client)/` or the root layout, persisted to `sessionStorage` so a refresh doesn't wipe it. Wrap `sessionStorage` access in try/catch.
- If someone opens `/assess/goals`, `/assess/details`, `/recommendation`, or `/summary` without the earlier answers (for example a direct link or cleared session), redirect them to `/assess/team` instead of showing a broken or empty page.
- Set a proper browser tab title on every page (for example "Mazbien Blueprint | Your recommendation"). Remove the default "Create Next App" title.
- Admin pages must not be indexed by search engines: add `robots: { index: false, follow: false }` metadata to the admin layout.
- Every form field has a visible label, and every interactive element works with the keyboard.
- Build reusable components in `components/`: Header, Footer, Button (primary and secondary), TierCard, PriceBreakdown, StepProgress, GoalCard.

## Design system

Colours (use these only):
- Coral `#E8704A`: primary buttons only (Start, Continue, Reserve). Nothing else.
- Navy `#1F3A5F`: accents, recommended-tier border and badge, links, logo.
- Ink `#1A1A1A`: headings and body text.
- Stone `#6B6B6B`: secondary text, labels, fine print.
- Paper `#EEEDE8`: page background.
- White `#FFFFFF`: cards and form surfaces.

Typography: Plus Jakarta Sans via `next/font/google`. Bold for headings, regular for body. One font family everywhere. No serif or italic display text.

Shapes and spacing: white cards with `rounded-2xl` and a soft shadow, pill-shaped buttons (`rounded-full`), generous spacing, max content width around 1100px, centered.

Logo: `public/blueprint-mark.svg` (navy chamfered B with a coral dot). In the header show the mark, then "Blueprint" in bold, with "by Mazbien IntelliHub" small underneath in Stone. Use the mark as the favicon too.

Header on every client page: logo on the left (links to `/`), "Packages" link on the right. Nothing else. Footer: "© 2026 Mazbien IntelliHub. Prices shown are sample placeholders." in Stone.

Mobile: everything must work at phone width (375px). Tier cards stack vertically on mobile, three across on desktop.

## Do NOT include

- No trust badges, certifications, statistics, testimonials, ratings, or quotes. Do not invent any claims or numbers.
- No photos of people or stock images.
- No teal or any colour outside the list above.
- No link to the admin area anywhere on the client side.
- No "Buy" or "Purchase" button. No payment fields.
- No enterprise jargon ("architecture", "engine", "algorithm"). Write for a non-technical manager.

## Data (put in `lib/blueprint-data.ts`)

Tiers are cumulative: each includes everything in the tier below. Prices are sample placeholders based on Mazbien's summer packages. Base price covers 1 to 5 people.

| Tier | Tagline | Length | Base price | Inclusions added at this tier |
|---|---|---|---|---|
| Bronze | Perfect for teams new to AI | 3 days | $135 | Introduction to AI; AI Art & Image Creation; Creative Storytelling with AI; Certificate of Participation |
| Silver | Build and create with AI tools | 5 days | $225 | AI Video Creation; AI Audio & Podcast Creation; Introduction to Chatbots; Mini Project & Showcase |
| Gold | Develop real-world AI skills | 10 days | $395 | Build a Custom Chatbot; Website Creation with AI; AI Content Creation; Digital Entrepreneurship; Major Project Showcase |

On tier cards, show Silver as "Everything in Bronze, plus:" and Gold as "Everything in Silver, plus:".

Goals the client can select (each maps to a tier, or to `expert`):

| id | Goal label | Maps to inclusion | Tier |
|---|---|---|---|
| ai-basics | Understand what AI is and how to use it safely | Introduction to AI | Bronze |
| images | Create images and visuals with AI | AI Art & Image Creation | Bronze |
| writing | Write better content with AI | Creative Storytelling with AI | Bronze |
| video | Create videos with AI | AI Video Creation | Silver |
| audio | Produce audio or podcast content | AI Audio & Podcast Creation | Silver |
| chatbot-basics | Understand chatbots and AI assistants | Introduction to Chatbots | Silver |
| custom-chatbot | Build our own custom chatbot | Build a Custom Chatbot | Gold |
| website | Build or update a website with AI | Website Creation with AI | Gold |
| marketing | Run marketing content at scale | AI Content Creation | Gold |
| opportunities | Use AI to find new business opportunities | Digital Entrepreneurship | Gold |
| advanced | AI agents, governance, policy, or company data | (not in any package) | expert |

Delivery options (sample prices):
- Virtual: included, +$0
- In-person at Mazbien headquarters: +$400

All prices are in CAD. Show "CAD" next to totals.

Team options: Operations, Marketing, Sales, Customer Service, HR, Finance, Leadership, Other.

Current AI use options: "Not using AI yet", "A few people try tools like ChatGPT", "We use AI regularly".

Sample add-ons for the admin side (consultant applies these after a request comes in; they are single modules from higher tiers, tailored to the client's industry). Sample price +$75 each:
- Introduction to Chatbots (single module)
- AI Video Creation (single module)
- Website Creation with AI (single module)
- AI Content Creation (single module)
- Industry-specific examples workshop

## Logic (put in `lib/blueprint-logic.ts`)

Recommendation:
1. Look at the selected goals, ignoring `advanced`.
2. Recommend the lowest tier that covers every selected goal (Gold > Silver > Bronze, since tiers are cumulative).
3. If no goals are selected, show nothing yet ("Pick at least one goal to see your match").
4. If `advanced` is selected, also flag `needsExpert = true`.

Reason summary: list each selected goal with the inclusion that covers it, for example: "Create videos with AI → covered by AI Video Creation (Silver)". Open with one sentence: "Silver covers all 3 of your goals."

Price:
- Total = selected tier base price + delivery fee.
- If headcount is more than 5, show: "Pricing shown covers up to 5 people. Your consultant will confirm pricing for your team size."
- Always label totals as "Starting at" and add the note: "Your consultant may tailor this with add-ons for your industry."

## Routes

### `/` Landing
Headline "Your team's AI training plan, priced in minutes." One supporting line: "Answer a few questions, get a recommended package, and see a starting price. No sales call needed." Coral "Start" button → `/assess/team`. Secondary "Browse packages" link → `/packages`. Below: a simple 3-step "How it works" row: Answer a few questions, Get a recommendation, See your starting price.

### `/packages` Catalog
All three tier cards with tagline, length, base price, and inclusions. One "Start" button at the bottom → `/assess/team`. Footnote that prices are samples.

### `/assess/team` Step 1 of 3
StepProgress showing 1 of 3. Team select, headcount number input (min 1), company name (optional). Continue → `/assess/goals`. Continue disabled until team and headcount are filled.

### `/assess/goals` Step 2 of 3 (main interaction)
StepProgress 2 of 3. Question "What do you want your team to be able to do?" Goals as selectable GoalCards in a grid (2 columns desktop, 1 mobile). Clicking a card toggles it, with a visible checked state.

A "Your match" panel (sticky on desktop, below the grid on mobile) updates live as goals are toggled: shows the recommended tier name, its price, and how many goals it covers. If `advanced` is selected, the panel also shows: "Some of your goals need a custom plan. A Mazbien expert can help." with a link to `/expert`.

Free-text box "Anything else we should know?" (optional). Back → `/assess/team`. Continue → `/assess/details`, disabled until at least one goal is selected.

### `/assess/details` Step 3 of 3
StepProgress 3 of 3. "How does your team use AI today?" (radio). "How would you like the training delivered?" Virtual (included) or "In-person at Mazbien headquarters" (+$400) as two selectable cards. No address or city field is needed. Back and "See my recommendation" → `/recommendation`.

### `/recommendation` Recommendation (second interaction)
Heading "We recommend [Tier] for your team" plus the reason summary. Three TierCards side by side. Recommended tier has a navy border and "Recommended" badge. Each card has a "Select" button. The selected tier shows a "Selected" state. The client can switch tiers, and the PriceBreakdown below updates instantly: base price, delivery, "Starting at" total, headcount note if needed, and the add-ons note. If the client picks a tier that doesn't cover all their goals, show a small Stone note: "This tier doesn't cover: [goal names]." Coral "Continue" → `/summary`. If `needsExpert`, show the expert banner here too.

### `/summary` Summary
Recap: team, headcount, selected tier, inclusions, delivery, starting price. Contact fields: name, work email, phone (optional). Two buttons: coral "Reserve this package" → `/confirmation?type=reserved`, and secondary "Talk to a Mazbien expert" → `/confirmation?type=call`. Both require name and a valid email. Small note: "No payment now. A Mazbien consultant will confirm your final price."

### `/confirmation`
If `type=reserved`: "Your package is reserved. A Mazbien consultant will email you within 1 business day to confirm details and pricing." If `type=call`: "Thanks. A Mazbien expert will reach out to book a call." Show the selected tier and starting price. Button "Back to home" → `/`.

### `/expert`
For goals outside the current packages. Heading "Let's build a custom plan." Explain that agents, governance, policy, and company data work is tailored by a Mazbien expert. Contact fields (name, email, short message) and a "Request a call" button → `/confirmation?type=call`.

### `/admin/quotes` Admin list (not linked anywhere on the client side)
Simple admin header: logo + "Admin". Table of 6 sample requests with clearly fictional names (for example "Sample Co. A"): company, team, headcount, tier, starting price, status, date. Status shown as a coloured pill (New, Contacted, Confirmed, Lost) using only the palette. Clicking a row → `/admin/quotes/[id]`. Small banner: "Sample data. Login and live requests come next."

### `/admin/quotes/[id]` Admin detail
Client card at top (company, contact, team, headcount, goals selected, free-text answer, delivery). Status dropdown that updates the status pill on the page. Add-ons list with checkboxes; checking one updates the quote summary total instantly. Consultant notes text area. Quote summary: tier base, delivery, each add-on, updated total. "Back to all requests" link. No send or export buttons.

## Demo readiness

These make the app work end to end for a live demo or video.

1. **Requests show up on the admin side.** When a client clicks "Reserve this package" or "Talk to a Mazbien expert", save the full request (answers, tier, price, contact, request type, timestamp, status "New") to `localStorage` under one key, wrapped in try/catch. `/admin/quotes` shows these saved requests at the top, marked "New", above the 6 sample requests. `/admin/quotes/[id]` works for them too. Status changes and add-on choices made on the admin detail page are saved back to the same request so they survive a refresh. This is temporary until Supabase is connected, and the admin banner should say: "Requests are stored in this browser for the demo. Database and login come next."
2. **Start over.** On `/confirmation`, a secondary "Start a new request" button clears the intake answers from `sessionStorage` and goes to `/assess/team`. Saved requests in `localStorage` stay.
3. **Admin reset.** On `/admin/quotes`, a small "Clear demo requests" text button removes the saved requests (sample requests remain).
4. **Custom 404 page.** `app/not-found.tsx` in the same style: "This page doesn't exist" and a button back to `/`.
5. **Selections carry forward.** The tier the client selects on `/recommendation` is the tier shown on `/summary`, `/confirmation`, and in the saved request.
6. **Form validation messages.** Disabled buttons alone are confusing. Show a short Stone message under a field when it's missing or invalid (for example "Enter a valid work email").

## Build order (commit and push after each step)

1. Design system: fonts, colours, Header, Footer, Button, layout, logo, favicon. Replace the test home page with the landing page.
2. Data and logic files, plus `/packages`.
3. Intake context provider and `/assess/team`.
4. `/assess/goals` with the live "Your match" panel.
5. `/assess/details`.
6. `/recommendation` with tier switching and live price.
7. `/summary`, `/confirmation`, `/expert`.
8. `/admin/quotes` and `/admin/quotes/[id]` with sample data, plus the Demo readiness items (saved requests, start over, admin reset, 404 page, validation messages).
9. Final pass: click every link, check every page at 375px width, check consistency, run `npm run build` with no errors.

## Done when

- Every route above exists and every button goes somewhere real.
- Toggling goals changes the "Your match" panel live.
- Switching tiers on `/recommendation` changes the price breakdown live.
- All pages use the same header, footer, font, colours, and spacing.
- Reserving a package on the client side makes it appear on `/admin/quotes` in the same browser.
- `npm run build` passes and the live Vercel URL works in a private browser window with no login prompt.
