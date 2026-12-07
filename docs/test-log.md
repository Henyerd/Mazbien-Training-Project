# Test log

All testing below was done on the live domain, **https://www.mazbienblueprint.com**, not on localhost or a preview build.

---

## 1. Workflow tests on the live domain

Run 7 December 2026 on a laptop (1280px) and at phone width (390px), signed out unless stated.

| # | Workflow | Steps | Result | Found | Fixed |
|---|---|---|---|---|---|
| 1 | Landing page loads | Open the live URL signed out, laptop and phone | Pass | Home page renders, no sideways scroll at 390px | — |
| 2 | Browse packages | Home → Packages | Pass | All three packages, prices and module detail load from the database | — |
| 3 | Intake step 1 | Team, headcount 15, company name, Continue | Pass | Continue stays disabled until the required answers are given | — |
| 4 | Intake step 2 | Pick two problems, pick a blocker, Continue | Pass | Match panel updated live to Workflows, $2,500, with the reason | — |
| 5 | Intake step 3, virtual | Hands-on, AI comfort, free text, virtual delivery | Pass | Delivery shows "Included" | — |
| 6 | Intake step 3, in person | Switch delivery to in person | **Fail** | Delivery option read "**+$0**" after travel became consultant-quoted | Yes — now reads "Travel quoted by a consultant" |
| 7 | Date picker | Pick a half-day block | **Fail** | Note said training is "**At Mazbien headquarters**", contradicting in-person at the client's workplace | Yes — now reads "A consultant comes to you" |
| 8 | Recommendation | Review the three cards, select Workflows | Pass | Recommended flag on Workflows, every module shows its detail line | — |
| 9 | Price breakdown | Check the maths for 15 people, in person | Pass | $2,500 + (5 × $110) = $3,050, delivery shown as "Quoted by a consultant" with an explanation | — |
| 10 | Consent gate | Summary page, fill name and email only | Pass | Reserve stays disabled until the consent box is ticked | — |
| 11 | Reserve a package | Tick consent, Reserve | Pass | Confirmation page shows the price breakdown and the booked half-day | — |
| 12 | Privacy notice | Footer link on every page | Pass | Opens, readable on a phone | — |
| 13 | Password reset | Request a reset, open the emailed link | **Fail** | The link landed on the **home page** instead of the reset page | Yes — see finding A below |
| 14 | My requests | Sign in, open My requests | Pass | Own requests listed, newest first | — |
| 15 | Open one request | Click a company name in My requests | **Fail** | Rows were not clickable; there was no client detail view at all | Yes — see finding B below |
| 16 | Admin dashboard | Sign in as the consultant account | Pass | Request list, status counts and Top pains card all load | — |
| 17 | Admin actions | Change a status, apply and remove an add-on, save a note | Pass | All persist after a refresh | — |
| 18 | Access control | Call an admin endpoint while signed out and while signed in as a client | Pass | 401 signed out, 403 as a client | — |
| 19 | Phone layout | Home, Packages, Intake, Privacy at 390px | Pass | No horizontal scrolling on any page | — |
| 20 | Test accounts | Sign in with both demo accounts on the live domain | Pass | Each role sees what it should | — |

## 2. The three findings worth writing up

### A. Password reset links landed on the home page

**What happened.** A reset email arrived, looked right, and the button went to the home page instead of the reset page. The reset page itself was deployed and working.

**How I tracked it down.** I checked three things in order rather than guessing. The email template in Supabase was correct and saved. The live site was sending the right redirect: I watched it send `redirect_to=https://www.mazbienblueprint.com/reset-password`. The reset page loaded correctly when opened directly. That ruled out the frontend and the configuration I controlled, which left the link itself. Copying the actual link out of the email showed it:

```
https://www.mazbienblueprint.com/?token_hash=…&type=recovery
```

It pointed at `/`, the home page. Supabase had built the address from the project's Site URL rather than the redirect the site sent it.

**What I changed.** Two fixes, deliberately belt and braces. The home page now recognises a recovery token and passes it straight to the reset page, so even a link that arrives in the wrong place works. Then I changed the email template to point directly at `/reset-password`, so the link is right in the first place. I also removed a bare domain from the email footer that Gmail was turning into a link to the home page, sitting right under the reset button.

### B. Clients could see their requests but not open one

**What happened.** My requests showed a list of a client's requests, but the rows were not clickable. A client could see that they had sent a request without being able to see what they had actually asked for.

**How I found it.** Testing the client journey end to end rather than screen by screen. The screen looked finished in isolation; it was only following the path a real client takes, submit then come back later, that the dead end showed up.

**What I changed.** Built a client request detail page: the answers they gave, their quote broken down, any add-ons a consultant applied, and the AI's explanation of the package. Consultant notes are never sent to the client side, and asking for a request that is not yours returns "not found", consultants included.

### C. In-person delivery showed "+$0"

**What happened.** After in-person travel became consultant-quoted rather than a flat fee, the delivery choice in the intake read "+$0" and the date picker still said training happens at Mazbien's offices.

**How I found it.** Running the whole workflow on the live domain straight after a pricing change, rather than only checking the screen the change was aimed at. The price breakdown had been updated correctly; two other places that read the same number had not.

**What I changed.** The delivery option now reads "Travel quoted by a consultant" and the date picker reads "A consultant comes to you".

## 3. Watching two people use it

> **To complete before submission.** Two people, each given two jobs with no help: get a price for a team of 15, and find that request again afterwards. For each: who they are, the device they used, where they paused, what they clicked expecting something else, any word they did not understand, whether they could tell what the site was for within about ten seconds, and what they said out loud.

| Tester | Device | What they struggled with | What I changed |
|---|---|---|---|
| | | | |
| | | | |

## 4. Peer usability testing (Session 21)

> **To complete before submission.** The findings from the in-class peer testing session, and what changed as a result.

## 5. What I would test next

- A client who used one email address without an account and later signed up with a different one. Requests are matched by confirmed email, so this person sees nothing, and nothing in the product explains why.
- Two clients booking the same half-day block at the same moment. The database prevents it; the message the second client sees has not been tested with a real person.
- The AI explanation under failure: with the key removed, the page falls back to the rules-based recommendation, but I have not watched a non-technical person go through that path and tell me whether the result still reads as trustworthy.
