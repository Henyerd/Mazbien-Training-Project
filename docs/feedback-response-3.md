# Feedback Response 3

## What I heard, and what I did about it

### 1. "The pricing is extreme, especially for the top model."

This was the sharpest piece of feedback in the round, and it came after I had already moved prices **up**. My first catalog was built from Mazbien's summer student packages, where the entry tier was $135 for three days. That was never going to read as serious to a manager buying training for staff, so I rebuilt the prices against what corporate AI training actually sells for: day-rate facilitation sits around $2,000 to $4,000 a day, and a one-day workshop for a team of 10 to 20 runs $2,500 to $9,000. That put my three tiers at $2,400, $5,500 and $11,000.

The feedback was that this had gone too far the other way. The objection was not that the numbers were indefensible against the market, it was that they were wrong for **this** market: small and mid-sized Calgary businesses, where $11,000 is a decision that goes to an owner and stalls.

I reset the top tier at $5,000 and scaled the rest to match: $1,200, $2,500, $5,000. Each tier is roughly double the one below, which is easy to explain and easy to remember in a sales conversation. It sits below the going rate, and I am treating that as deliberate positioning rather than something to apologise for: a $5,000 ceiling gets signed off without a board conversation, which is exactly the buyer Mazbien is going after.

**What changed:** all three package prices, the per-person rate above ten people, and every add-on.

### 2. "The add-ons are expensive."

I had priced add-ons as if they were products. They are upsells a consultant applies at the end of a conversation, and an upsell that makes the buyer stop and think is a failed upsell. I cut them roughly in half, then again when the package prices came down, so they stay proportionate: executive briefing $400, extra department breakout $300, industry examples workshop $350, custom AI policy $500, coaching check-ins at 30, 60 and 90 days $600.

### 3. "Go into more depth on each package when they actually select it."

The packages were four-word bullets. A manager cannot take "Prompting that gets usable output" to their boss and justify $2,500 with it.

I added a sentence of detail to every module, stored in the database alongside the module itself, and shown under each bullet on the package cards and on the recommendation page. "Prompting that gets usable output" now carries "A repeatable way to ask: give context, show an example, say what good looks like. Practised on your own emails and documents." The buyer can see what they are paying for before they talk to anyone, which is the entire point of the product.

### 4. "In-person pricing should depend on where they are. An expert needs to quote that."

I had a flat in-person fee. The feedback was that Mazbien does not know where a client is until someone asks, and travel to Airdrie is not travel to Canmore. A flat fee was either wrong or a guess dressed up as a price.

I removed it. Choosing in-person now says "Travel quoted by a consultant", and the quote explains that travel is priced once a consultant knows where the client is and is not in the total shown. The in-person option still exists and the client still books a half-day block; only the invented number is gone.

This is a better product decision than the one I had made. It is also more honest: every other number on the screen is one the site can actually stand behind.

### 5. "The main screen is boring. More colour and energy across the whole tool."

The landing page was a headline, a paragraph and two buttons. It explained the product but gave no reason to believe it.

I rebuilt it around a panel that cycles through one worked example per package: two real problems a team picked, an arrow, and the package and price those answers lead to. It reads from the live catalog, so it can never show a package or a price the site does not sell. It pauses when you hover or tab into it, and it does not move at all for anyone whose device asks for reduced motion.

Colour now carries meaning rather than decoration: coral for the step you are on and for anything you have selected, an accent bar on each package card that runs navy to coral up the ladder, a "Most popular" flag on the middle tier, and status pills a consultant can read at a glance.

### 6. "AI is advancing fast. The top tier should have the advanced material."

The top tier was a longer version of the middle one. I rebuilt it around what a business would actually struggle to buy elsewhere: building agents that finish multi-step work, connecting AI to the company's own documents, automations that run on a schedule or a trigger, an AI policy with a risk register, and a way to measure the return. That gives the ladder a real top end instead of three sizes of the same thing.

## What I chose not to act on

**Taking payment on the site.** It would be the obvious next step for a product that already shows a price, and I built it so the number is defensible. I left it out because the price shown is deliberately a starting estimate: travel is quoted separately, and a consultant may add add-ons after the client submits. Taking money against a number that is still going to move would be the wrong promise. Payment belongs after the consultant confirms the quote, which is a conversation the product does not host yet.

**Letting the AI choose the package outright.** It would be a better demo. The AI reads the free-text answers and proposes a package, but a rules check overrides it if it proposes something that does not cover the problems the client picked, and the price is never calculated by the model. I am not willing to let a language model decide what a client pays. The database recalculates every quote from the answers regardless of what the browser or the model sends.

**Writing confirmed bookings into Google Calendar.** The service account reads free/busy only. Giving an app write access to a company's real calendar is a bigger decision than this project should make on Mazbien's behalf, and a consultant adding one event by hand after confirming is not the bottleneck. It is on the roadmap, not in the build.

## Looking back across the three rounds

The most useful thing the company told me was in the first round, on the owner call: **tiers are set by content, not by team size, and each tier includes the one below it.** Agent building sits in the top tier only, the base price covers a small team, and headcount and location are add-ons rather than tiers of their own.

That one rule is the reason this product works. It meant packages could be a table with a rank, problems could point at the module that fixes them, and a recommendation could be a lookup rather than a judgement call. Everything that happened afterwards rests on it. When I rebuilt the entire catalog in the final week, I changed every package name, every module, every problem and every price, and I did not have to change the data model or the recommendation logic once, because the shape underneath was still the shape the owner described in September.

The second most useful thing was learning what the company would not give me. Mazbien was not available for the detail I needed on pricing in the final round, and waiting would have meant shipping the student-camp numbers. Setting prices myself against real market rates, then correcting them hard when the feedback said they were wrong for this buyer, got me to a better answer than waiting would have. The lesson I take from the term is that a defensible guess you are willing to throw away beats an empty field.
