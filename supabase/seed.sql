-- Mazbien Blueprint: seed data (v0.2, Step G)
--
-- WIPES every request and reloads 60 fake ones. Safe to run again: each run
-- ends in exactly the same state (the request ids and exact timestamps are
-- new each time, everything else is the same).
--
-- What it deletes: all rows in requests, request_pains, applied_add_ons and
-- consultant_notes.
-- What it never touches: packages, pains, add_ons, delivery_options, admins,
-- or any account in auth.users.
--
-- How to run: Supabase dashboard > SQL Editor > New query > paste this whole
-- file > Run. The Editor asks you to confirm because the file deletes rows;
-- confirm. The last thing it shows is a table of row counts.
--
-- Everything below is invented: companies, people, phone numbers (all in the
-- reserved fiction range 555-01xx), emails (on example.com / example.net,
-- which can never belong to anyone) and free-text answers. The one exception
-- is client@blueprint-demo.com, the demo client account you created: 4 requests use it.
--
-- Prices, recommended packages and starting totals are NOT typed in. They are
-- worked out here from the packages, pains, delivery_options and pricing_rules
-- tables, using the same rules as submit_request(): the recommended package is
-- the highest one needed by any selected pain or by the hands-on answer, and
--   total = base_price + max(0, headcount - included_seats) * per_seat_above
--         + delivery_fee (only if in-person).
--
-- Needs 001_schema.sql and 002_pricing_rules.sql to have been run.

begin;

-- ---------------------------------------------------------------------------
-- 0. Make sure the reference data is there (run 001_schema.sql first if not)
-- ---------------------------------------------------------------------------
do $$
begin
  if (select count(*) from public.packages where id in ('bronze', 'silver', 'gold')) <> 3
     or (select count(*) from public.pains where id in
           ('writing', 'visuals', 'video', 'audio', 'customer-questions', 'website',
            'marketing', 'opportunities', 'expert', 'other')) <> 10
     or (select count(*) from public.add_ons where id in
           ('chatbots', 'video', 'website', 'content', 'industry')) <> 5
     or (select count(*) from public.delivery_options where id in ('virtual', 'in-person')) <> 2
     or (select count(*) from public.pricing_rules where tier in ('bronze', 'silver', 'gold')) <> 3
  then
    raise exception 'The packages, pains, add-ons, delivery options or pricing rules are missing. Run 001 and 002 first. Nothing was changed.';
  end if;

  if not exists (select 1 from auth.users where lower(email) = 'client@blueprint-demo.com') then
    raise notice 'No account for client@blueprint-demo.com yet. Its 4 requests will still load and will show up once that account exists.';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 1. Wipe (children first, then the requests)
-- ---------------------------------------------------------------------------
delete from public.applied_add_ons where true;
delete from public.consultant_notes where true;
delete from public.request_pains where true;
delete from public.requests where true;

-- ---------------------------------------------------------------------------
-- 2. The fake requests, as typed in. One row per request.
--    days_ago and mins_into_day set when it was sent (Toronto time).
--    picked_package is only filled when the client chose a different package
--    than the recommended one on the recommendation page.
-- ---------------------------------------------------------------------------
create temp table seed_requests (
  n               integer primary key,
  request_type    text not null,
  status          text not null,
  days_ago        integer not null,
  mins_into_day   integer not null,
  contact_name    text not null,
  contact_email   text not null,
  contact_phone   text,
  company_name    text,
  team            text,
  headcount       integer,
  ai_comfort      text,
  hands_on        text,
  pains           text[],
  pain_other      text,
  blockers        text[] not null,
  blocker_other   text,
  success_text    text,
  tried_text      text,
  message         text,
  delivery        text,
  picked_package  text,
  add_ons         text[] not null,
  note            text,
  link_account    boolean not null,
  id              uuid not null default gen_random_uuid()
) on commit drop;

insert into seed_requests
  (n, request_type, status, days_ago, mins_into_day, contact_name, contact_email, contact_phone,
   company_name, team, headcount, ai_comfort, hands_on, pains, pain_other, blockers, blocker_other,
   success_text, tried_text, message, delivery, picked_package, add_ons, note, link_account)
values
  (1, 'reserved', 'confirmed', 47, 560, 'Casey Morgan', 'client@blueprint-demo.com', '+1 306 555 0107', 'Fernhill Home Services', 'Operations', 6, 'Not using AI yet', 'bronze', array['writing']::text[], null, array['start', 'no-time']::text[], null, 'Quotes and follow-up emails to homeowners go out faster and sound less stiff.', null, null, 'virtual', null, '{}'::text[], 'Booked a 3-day virtual session for the office team. Casey is the main contact; invoice goes to accounts.', false),
  (2, 'call', 'contacted', 29, 845, 'Casey Morgan', 'client@blueprint-demo.com', '+1 403 555 0114', 'Fernhill Home Services', 'Operations', 8, 'A few people try tools like ChatGPT', 'silver', array['video', 'writing']::text[], null, array['didnt-stick']::text[], null, 'Short how-to videos our crew leads can send to customers before a job.', 'A couple of us tried making videos with a free tool but the results looked amateur.', null, 'virtual', null, array['industry']::text[], 'Wants this for the field supervisors, separate from the office session. Added the industry workshop (home services examples). Waiting on dates from Casey.', false),
  (3, 'expert', 'contacted', 12, 700, 'Casey Morgan', 'client@blueprint-demo.com', '+1 416 555 0121', 'Fernhill Home Services', null, null, null, null, null, null, '{}'::text[], null, null, null, 'We keep our job schedule and customer records in three different spreadsheets. Is there a way to connect them so bookings update on their own?', null, null, '{}'::text[], 'Called Casey. Needs a proper look at the spreadsheets first. Booked a 30 minute discovery call.', true),
  (4, 'reserved', 'new', 2, 985, 'Casey Morgan', 'client@blueprint-demo.com', '+1 514 555 0128', 'Fernhill Home Services', 'Operations', 8, 'A few people try tools like ChatGPT', 'silver', array['audio', 'video']::text[], null, array['no-time']::text[], null, 'Be able to record short voice updates for customers without hiring anyone.', null, null, 'virtual', null, '{}'::text[], null, true),
  (5, 'reserved', 'confirmed', 52, 615, 'Priya Raman', 'priya.raman@tamarack-veterinary-clinic.example.com', '+1 604 555 0135', 'Tamarack Veterinary Clinic', 'Operations', 6, 'Not using AI yet', 'bronze', array['writing']::text[], null, array['start', 'no-time']::text[], null, 'Our front desk spends about an hour a day on reminder emails and client letters. I''d like that cut in half.', null, null, 'virtual', null, '{}'::text[], 'Confirmed for virtual delivery in two half-day blocks so the clinic stays open. Invoice to the practice manager.', false),
  (6, 'reserved', 'contacted', 21, 810, 'Devon Achterberg', 'devon.achterberg@lanternfish-marketing.example.com', '+1 613 555 0142', 'Lanternfish Marketing', 'Marketing', 4, 'A few people try tools like ChatGPT', 'bronze', array['visuals', 'writing']::text[], null, array['didnt-stick']::text[], null, 'Social posts that don''t take my designer all week.', 'Used an image generator for a month, but every picture came out looking the same.', null, 'virtual', 'silver', '{}'::text[], 'Recommended Bronze, but Devon chose Silver to get the video module. Asked whether they can pick the module order. Sent sample agenda.', false),
  (7, 'call', 'contacted', 18, 590, 'Mei-Ling Sutherland', 'mei-ling.sutherland@brightwater-credit-union.example.com', '+1 780 555 0149', 'Brightwater Credit Union', 'Finance', 12, 'Not using AI yet', 'bronze', array['writing', 'expert']::text[], null, array['data-safety', 'leadership']::text[], null, 'Staff understand what is safe to put into an AI tool and what isn''t.', null, null, 'in-person', null, '{}'::text[], 'Compliance has to sign off before anything starts. Talked about the data safety session. Chasing their legal contact.', false),
  (8, 'reserved', 'new', 1, 910, 'Tomasz Wierzbicki', 'tomasz.wierzbicki@oakridge-property-management.example.com', '+1 902 555 0156', 'Oakridge Property Management', 'Operations', 9, 'Not using AI yet', 'bronze', array['writing']::text[], null, array['start']::text[], null, 'Tenant notices and maintenance updates written in plain language, not legalese.', null, null, 'virtual', null, '{}'::text[], null, false),
  (9, 'call', 'new', 0, 665, 'Aisha Bandele', 'aisha.bandele@sparrowhawk-realty.example.com', '+1 519 555 0163', 'Sparrowhawk Realty', 'Sales', 5, 'A few people try tools like ChatGPT', 'bronze', array['visuals', 'writing']::text[], null, array['no-time']::text[], null, 'Listing descriptions and open-house flyers in minutes.', null, null, 'virtual', null, '{}'::text[], null, false),
  (10, 'reserved', 'lost', 44, 760, 'Gareth Llewellyn', 'gareth.llewellyn@cobblestone-cafe-catering.example.com', '+1 204 555 0170', 'Cobblestone Cafe & Catering', 'Operations', 3, 'Not using AI yet', 'bronze', array['visuals']::text[], null, array['no-time', 'leadership']::text[], null, 'Menus and social posts that look professional.', null, null, 'virtual', null, '{}'::text[], 'Owner decided it''s not the right season. Told them to reach out after the holidays.', false),
  (11, 'reserved', 'confirmed', 38, 600, 'Noor Haddad', 'noor.haddad@willowbrook-community-centre.example.com', '+1 306 555 0177', 'Willowbrook Community Centre', 'Leadership', 7, 'Not using AI yet', 'bronze', array['writing', 'other']::text[], 'Grant applications and reports to our funders', array['start', 'other']::text[], 'Our board wants to see what staff will actually use first', 'Staff spend less evening time on grant reports.', null, null, 'virtual', null, '{}'::text[], 'Confirmed Bronze for 7 staff, virtual. Board chair attending the first session. Asked for a short summary they can show the board.', false),
  (12, 'reserved', 'contacted', 15, 860, 'Callum Fitzgerald', 'callum.fitzgerald@pinecrest-dental-group.example.com', '+1 403 555 0184', 'Pinecrest Dental Group', 'HR', 10, 'Not using AI yet', 'bronze', array['writing']::text[], null, array['data-safety']::text[], null, 'Job postings and onboarding letters done faster, and everyone knows what not to paste in.', null, null, 'virtual', null, array['industry']::text[], 'Applied industry workshop at their request. Waiting for a start date after their audit.', false),
  (13, 'reserved', 'lost', 56, 575, 'Sana Qureshi', 'sana.qureshi@meridian-bookkeeping.example.com', '+1 416 555 0191', 'Meridian Bookkeeping', 'Finance', 4, 'A few people try tools like ChatGPT', 'bronze', array['writing']::text[], null, array['didnt-stick', 'no-time']::text[], null, null, 'Two of us have a ChatGPT account but we stopped using it after a month.', null, 'virtual', null, '{}'::text[], 'Went with an online course instead. No hard feelings, price was the main thing.', false),
  (14, 'reserved', 'new', 4, 650, 'Beatrix Lindqvist', 'beatrix.lindqvist@hollyhock-florist-studio.example.com', '+1 514 555 0198', 'Hollyhock Florist Studio', 'Marketing', 3, 'Not using AI yet', 'bronze', array['visuals']::text[], null, array['start']::text[], null, 'Make our own product photos look better without hiring anyone.', null, null, 'virtual', null, '{}'::text[], null, false),
  (15, 'reserved', 'confirmed', 33, 795, 'Rajesh Venkataraman', 'rajesh.venkataraman@alderbank-insurance-brokers.example.com', '+1 604 555 0105', 'Alderbank Insurance Brokers', 'Sales', 14, 'A few people try tools like ChatGPT', 'bronze', array['writing']::text[], null, array['data-safety', 'leadership']::text[], null, 'Quote follow-ups and renewal reminders that sound like a person wrote them.', null, null, 'in-person', null, array['industry']::text[], 'In-person at HQ for the sales team. Confirmed. Asked for a one-page data safety handout for clients.', false),
  (16, 'reserved', 'new', 3, 1050, 'Fiona McAllister', 'fiona.mcallister@example.net', null, null, 'Other', 2, 'Not using AI yet', 'bronze', array['writing', 'visuals', 'other']::text[], 'Chasing late invoices politely', array['start']::text[], null, 'I run a small tutoring business on my own and have no time for marketing.', null, null, 'virtual', null, '{}'::text[], null, false),
  (17, 'reserved', 'contacted', 10, 680, 'Idris Oyelaran', 'idris.oyelaran@copperfield-accounting.example.com', '+1 780 555 0119', 'Copperfield Accounting', 'Finance', 8, 'A few people try tools like ChatGPT', 'bronze', array['writing']::text[], null, array['didnt-stick']::text[], null, 'Client emails and year-end letters that don''t eat my evenings.', null, null, 'virtual', null, '{}'::text[], null, false),
  (18, 'reserved', 'new', 7, 545, 'Lucia Ferreira', 'lucia.ferreira@summit-ridge-outfitters.example.com', '+1 902 555 0126', 'Summit Ridge Outfitters', 'Marketing', 5, 'Not using AI yet', 'bronze', array['visuals', 'writing']::text[], null, array['start', 'no-time']::text[], null, 'Newsletter and product descriptions done in one afternoon, not two days.', null, null, 'virtual', null, '{}'::text[], null, false),
  (19, 'call', 'contacted', 25, 945, 'Hamish Tolliver', 'hamish.tolliver@greywood-schools-foundation.example.com', '+1 519 555 0133', 'Greywood Schools Foundation', 'Leadership', 11, 'Not using AI yet', 'bronze', array['writing', 'other']::text[], 'Parent newsletters in several languages', array['leadership', 'data-safety']::text[], null, null, null, null, 'in-person', null, '{}'::text[], 'Foundation wants a pilot first. Talked through student privacy. Will send an outline.', false),
  (20, 'reserved', 'lost', 41, 625, 'Yasmin Kader', 'yasmin.kader@pemberton-law-office.example.com', '+1 204 555 0140', 'Pemberton Law Office', 'Other', 4, 'Not using AI yet', 'bronze', array['writing']::text[], null, array['data-safety', 'leadership']::text[], null, null, null, null, 'virtual', null, '{}'::text[], 'Partners aren''t comfortable until they have a firm policy on client data. Suggested a call with a Mazbien expert later.', false),
  (21, 'call', 'new', 5, 730, 'Joaquin Almeida', 'joaquin.almeida@redstone-auto-group.example.com', '+1 306 555 0147', 'Redstone Auto Group', 'Sales', 15, 'A few people try tools like ChatGPT', 'bronze', array['writing', 'visuals']::text[], null, array['no-time']::text[], null, 'Ad copy and vehicle listing photos that don''t all look the same.', null, null, 'in-person', null, '{}'::text[], null, false),
  (22, 'reserved', 'contacted', 12, 535, 'Eleanor Whitcombe', 'eleanor.whitcombe@kingfisher-bakery.example.com', '+1 403 555 0154', 'Kingfisher Bakery', 'Operations', 2, 'Not using AI yet', 'bronze', array['visuals']::text[], null, array['start']::text[], null, 'Posters and Instagram posts for seasonal items.', null, null, 'virtual', null, '{}'::text[], 'Very small team. Reminded her pricing assumes up to 5 people. She''s fine with that.', false),
  (23, 'reserved', 'new', 9, 840, 'Dmitri Kozlov', 'dmitri.kozlov@harbourlight-shipping-agency.example.com', '+1 416 555 0161', 'Harbourlight Shipping Agency', 'Operations', 20, 'Not using AI yet', 'bronze', array['writing', 'expert']::text[], null, array['data-safety', 'start']::text[], null, 'Everyone writes shipping updates in their own style. Want a standard way.', 'IT blocked ChatGPT last year after someone pasted a contract into it.', null, 'virtual', null, '{}'::text[], null, false),
  (24, 'reserved', 'confirmed', 27, 640, 'Amara Nwosu', 'amara.nwosu@blue-heron-home-care.example.com', '+1 514 555 0168', 'Blue Heron Home Care', 'HR', 25, 'Not using AI yet', 'bronze', array['writing']::text[], null, array['data-safety', 'no-time']::text[], null, 'Staff schedules, care notes summaries and training handouts written faster.', null, null, 'virtual', null, '{}'::text[], 'Larger group, so Mazbien will confirm pricing for 25. Virtual, split into two cohorts. Confirmed verbally, waiting on paperwork.', false),
  (25, 'reserved', 'lost', 49, 830, 'Stefan Kowalczyk', 'stefan.kowalczyk@ironbridge-fabrication.example.com', '+1 604 555 0175', 'Ironbridge Fabrication', 'Operations', 6, 'Not using AI yet', 'bronze', array['writing', 'other']::text[], 'Safety procedure documents', array['start', 'leadership']::text[], null, null, null, null, 'virtual', null, '{}'::text[], 'Owner wants to see a plant in action before committing. Left it open.', false),
  (26, 'reserved', 'new', 6, 975, 'Naledi Mokoena', 'naledi.mokoena@silverleaf-spa-wellness.example.com', '+1 613 555 0182', 'Silverleaf Spa & Wellness', 'Marketing', 5, 'A few people try tools like ChatGPT', 'bronze', array['visuals', 'writing']::text[], null, array['didnt-stick']::text[], null, null, 'Tried a design tool for flyers. Nobody remembered how to use it after a week.', null, 'virtual', null, '{}'::text[], null, false),
  (27, 'reserved', 'confirmed', 45, 695, 'Marcus Delacroix', 'marcus.delacroix@ember-street-studios.example.com', '+1 780 555 0189', 'Ember Street Studios', 'Marketing', 6, 'A few people try tools like ChatGPT', 'silver', array['video', 'audio', 'visuals']::text[], null, array['didnt-stick']::text[], null, 'Short videos and a podcast intro we can make in-house.', 'Tried editing videos with an AI app but never figured out the workflow.', null, 'virtual', null, array['content']::text[], 'Confirmed Silver, virtual. Team is keen. Wants to finish with a mini showcase of their own episode.', false),
  (28, 'call', 'contacted', 23, 880, 'Annika Johansson', 'annika.johansson@northgate-public-library.example.com', '+1 902 555 0196', 'Northgate Public Library', 'Customer Service', 9, 'Not using AI yet', 'silver', array['audio', 'writing']::text[], null, array['start', 'leadership']::text[], null, 'Make a regular podcast for the community and write newsletters faster.', null, null, 'virtual', null, '{}'::text[], 'Library board has to approve spending. Sent them the one-pager. Follow up end of month.', false),
  (29, 'reserved', 'new', 1, 580, 'Rohan Deshpande', 'rohan.deshpande@quillfeather-print-co.example.com', '+1 519 555 0103', 'Quillfeather Print Co.', 'Sales', 7, 'A few people try tools like ChatGPT', 'silver', array['video']::text[], null, array['no-time']::text[], null, 'Product demo videos without a video team.', null, null, 'virtual', null, '{}'::text[], null, false),
  (30, 'call', 'contacted', 14, 610, 'Cecilia Brandt', 'cecilia.brandt@longview-wealth-partners.example.com', '+1 204 555 0110', 'Longview Wealth Partners', 'Marketing', 5, 'A few people try tools like ChatGPT', 'silver', array['video', 'writing']::text[], null, array['data-safety', 'leadership']::text[], null, 'Client education videos that still sound like our advisors.', null, null, 'in-person', null, '{}'::text[], 'Compliance review on anything client-facing. Discussed keeping real client details out of the tools.', false),
  (31, 'reserved', 'new', 2, 835, 'Tobias Eriksen', 'tobias.eriksen@rivermouth-brewing.example.com', '+1 306 555 0117', 'Rivermouth Brewing', 'Marketing', 6, 'Not using AI yet', 'silver', array['audio', 'visuals']::text[], null, array['start']::text[], null, 'A podcast about the brewery and good labels and posters.', null, null, 'virtual', 'bronze', '{}'::text[], null, false),
  (32, 'reserved', 'confirmed', 31, 565, 'Leopold Marchetti', 'leopold.marchetti@fairhaven-senior-living.example.com', '+1 403 555 0124', 'Fairhaven Senior Living', 'HR', 9, 'Not using AI yet', 'silver', array['video', 'writing']::text[], null, array['data-safety', 'no-time']::text[], null, 'Training videos for new caregivers that we can update ourselves.', null, null, 'virtual', null, array['industry']::text[], 'Confirmed Silver. Extra care taken on resident privacy. Added the industry workshop with elder care examples.', false),
  (33, 'reserved', 'new', 8, 765, 'Katarzyna Nowak', 'katarzyna.nowak@maplewood-elementary-pta.example.com', '+1 416 555 0131', 'Maplewood Elementary PTA', 'Other', 8, 'Not using AI yet', 'silver', array['audio', 'visuals']::text[], null, array['start', 'no-time']::text[], null, 'A school podcast the kids can help make.', null, null, 'virtual', null, '{}'::text[], null, false),
  (34, 'reserved', 'contacted', 11, 925, 'Oluwaseun Balogun', 'oluwaseun.balogun@copper-kettle-restaurants.example.com', '+1 514 555 0138', 'Copper Kettle Restaurants', 'Marketing', 4, 'A few people try tools like ChatGPT', 'silver', array['video']::text[], null, array['didnt-stick']::text[], null, 'Reels and short clips of our kitchen without a film crew.', 'Tried a few video apps. Nobody on staff had time to learn them.', null, 'virtual', null, '{}'::text[], null, false),
  (35, 'call', 'contacted', 20, 630, 'Penelope Hargreaves', 'penelope.hargreaves@stonehaven-engineering.example.com', '+1 604 555 0145', 'Stonehaven Engineering', 'Leadership', 10, 'A few people try tools like ChatGPT', 'silver', array['video', 'expert', 'writing']::text[], null, array['leadership', 'data-safety']::text[], null, 'Explainer videos for clients and a conversation about our project data.', null, null, 'virtual', null, '{}'::text[], 'Technical director wants to explore using their project files. Suggested an expert call alongside Silver.', false),
  (36, 'call', 'new', 0, 520, 'Anders Bergstrom', 'anders.bergstrom@tidewater-marine-supply.example.com', '+1 613 555 0152', 'Tidewater Marine Supply', 'Sales', 6, 'Not using AI yet', 'silver', array['video', 'writing']::text[], null, array['start']::text[], null, null, null, null, 'virtual', null, '{}'::text[], null, false),
  (37, 'reserved', 'lost', 36, 850, 'Zainab Mirza', 'zainab.mirza@orchard-row-accountants.example.com', '+1 780 555 0159', 'Orchard Row Accountants', 'Finance', 5, 'A few people try tools like ChatGPT', 'silver', array['writing', 'audio']::text[], null, array['no-time']::text[], null, null, null, null, 'virtual', null, '{}'::text[], 'Busy season. Asked us to check back in spring.', false),
  (38, 'reserved', 'confirmed', 22, 960, 'Henrik Paulsen', 'henrik.paulsen@crescent-moon-games.example.com', '+1 902 555 0166', 'Crescent Moon Games', 'Marketing', 7, 'We use AI regularly', 'silver', array['video', 'visuals', 'audio']::text[], null, array['didnt-stick']::text[], null, 'Trailers and store art without outsourcing every time.', 'We use AI a lot for ideas but nobody has a process for producing finished content.', null, 'virtual', null, array['website']::text[], 'Confirmed Silver for the marketing and community team. Good energy.', false),
  (39, 'reserved', 'new', 5, 655, 'Imani Okafor', 'imani.okafor@wren-thistle-interiors.example.com', '+1 519 555 0173', 'Wren & Thistle Interiors', 'Marketing', 3, 'Not using AI yet', 'silver', array['visuals', 'video']::text[], null, array['start', 'no-time']::text[], null, null, null, null, 'virtual', null, '{}'::text[], null, false),
  (40, 'reserved', 'contacted', 16, 785, 'Bartholomew Quince', 'bartholomew.quince@lakeshore-hotel-group.example.com', '+1 204 555 0180', 'Lakeshore Hotel Group', 'Customer Service', 18, 'A few people try tools like ChatGPT', 'silver', array['audio', 'writing']::text[], null, array['leadership']::text[], null, 'Guest emails and voice greetings in different languages.', null, null, 'in-person', null, '{}'::text[], 'Hotel manager is sold, group director isn''t yet. Offered to present a 20 minute overview.', false),
  (41, 'reserved', 'new', 13, 1025, 'Saoirse Gallagher', 'saoirse.gallagher@brightpath-tutoring.example.com', '+1 306 555 0187', 'Brightpath Tutoring', 'Other', 6, 'A few people try tools like ChatGPT', 'silver', array['video', 'audio']::text[], null, array['no-time']::text[], null, null, null, null, 'virtual', null, '{}'::text[], null, false),
  (42, 'reserved', 'contacted', 19, 555, 'Vikram Choudhury', 'vikram.choudhury@granite-peak-mortgage.example.com', '+1 403 555 0194', 'Granite Peak Mortgage', 'Sales', 9, 'Not using AI yet', 'silver', array['video', 'writing']::text[], null, array['data-safety', 'start']::text[], null, null, null, null, 'virtual', null, '{}'::text[], 'Wants video explainers for first-time buyers. Reviewed what can go into AI tools. Waiting on their compliance contact.', false),
  (43, 'reserved', 'confirmed', 40, 710, 'Marisol Vega', 'marisol.vega@sundial-language-school.example.com', '+1 416 555 0101', 'Sundial Language School', 'Operations', 12, 'Not using AI yet', 'silver', array['audio', 'video']::text[], null, array['start']::text[], null, 'Listening exercises and short lesson videos made by our own teachers.', null, null, 'virtual', null, '{}'::text[], 'Confirmed Silver, virtual, evening sessions. Teachers can finish with a showcase lesson.', false),
  (44, 'reserved', 'confirmed', 35, 620, 'Leonard Szymanski', 'leonard.szymanski@blackthorn-home-security.example.com', '+1 514 555 0108', 'Blackthorn Home Security', 'Customer Service', 10, 'A few people try tools like ChatGPT', 'gold', array['customer-questions']::text[], null, array['didnt-stick']::text[], null, 'A chatbot that answers the same ten questions so my team can handle real problems.', 'We tried the chatbot that came with our website. It gave wrong answers and we turned it off.', null, 'virtual', null, '{}'::text[], 'Confirmed Gold, virtual. Plan is to build the chatbot around their FAQ and warranty documents.', false),
  (45, 'call', 'contacted', 17, 740, 'Odette Fontaine', 'odette.fontaine@meadowlark-event-planning.example.com', '+1 604 555 0115', 'Meadowlark Event Planning', 'Sales', 5, 'A few people try tools like ChatGPT', 'gold', array['website', 'marketing', 'opportunities']::text[], null, array['no-time']::text[], null, 'A refreshed website and a content calendar that runs itself.', null, null, 'virtual', null, '{}'::text[], 'Wants to start after wedding season. Sent availability for January.', false),
  (46, 'reserved', 'new', 4, 875, 'Samuel Adeleke', 'samuel.adeleke@sterling-wharf-logistics.example.com', '+1 613 555 0122', 'Sterling Wharf Logistics', 'Leadership', 14, 'Not using AI yet', 'gold', array['opportunities', 'marketing', 'website']::text[], null, array['start', 'leadership']::text[], null, 'Find new customers and stop depending on two big accounts.', null, null, 'in-person', null, '{}'::text[], null, false),
  (47, 'reserved', 'confirmed', 24, 550, 'Ingrid Halvorsen', 'ingrid.halvorsen@foxglove-online-boutique.example.com', '+1 780 555 0129', 'Foxglove Online Boutique', 'Marketing', 3, 'We use AI regularly', 'gold', array['website', 'customer-questions']::text[], null, array['no-time']::text[], null, 'Keep the shop updated and answer shipping questions automatically.', null, null, 'virtual', null, array['industry']::text[], 'Smaller team than we usually see for Gold, but they have strong AI habits. Confirmed.', false),
  (48, 'call', 'contacted', 13, 660, 'Kwame Asante', 'kwame.asante@beacon-hill-community-bank.example.com', '+1 902 555 0136', 'Beacon Hill Community Bank', 'Customer Service', 16, 'A few people try tools like ChatGPT', 'gold', array['customer-questions', 'writing']::text[], null, array['data-safety', 'leadership']::text[], null, 'An internal assistant that answers branch staff questions about products and forms.', null, null, 'in-person', null, '{}'::text[], 'Asked whether anything runs on their own systems. Booked an expert conversation about that, separate from Gold.', false),
  (49, 'reserved', 'lost', 51, 820, 'Philippa Strand', 'philippa.strand@ashgrove-consulting.example.com', '+1 519 555 0143', 'Ashgrove Consulting', 'Leadership', 6, 'A few people try tools like ChatGPT', 'gold', array['opportunities']::text[], null, array['didnt-stick', 'leadership']::text[], null, null, null, null, 'virtual', null, '{}'::text[], 'Partner decided to hire a marketing coordinator instead.', false),
  (50, 'call', 'new', 1, 635, 'Tariq Hussein', 'tariq.hussein@brickyard-coffee-roasters.example.com', '+1 204 555 0150', 'Brickyard Coffee Roasters', 'Sales', 8, 'A few people try tools like ChatGPT', 'gold', array['marketing', 'website']::text[], null, array['no-time']::text[], null, null, null, null, 'virtual', null, '{}'::text[], null, false),
  (51, 'call', 'contacted', 26, 900, 'Winifred Okoye', 'winifred.okoye@peregrine-staffing.example.com', '+1 306 555 0157', 'Peregrine Staffing', 'HR', 30, 'A few people try tools like ChatGPT', 'gold', array['marketing', 'opportunities']::text[], null, array['leadership', 'data-safety']::text[], null, 'Source clients and candidates in less time and write job ads that get replies.', null, null, 'virtual', null, '{}'::text[], 'Bigger cohort (30). Mazbien needs to confirm pricing for that headcount. Splitting into two groups of 15.', false),
  (52, 'reserved', 'new', 6, 1150, 'Evander Cole', 'evander.cole@example.net', null, null, 'Other', 2, 'A few people try tools like ChatGPT', 'gold', array['website', 'opportunities']::text[], null, array['start']::text[], null, 'I''m a freelance photographer and I want to build my own site and find clients.', null, null, 'virtual', null, '{}'::text[], null, false),
  (53, 'reserved', 'lost', 47, 775, 'Rebekah Thornton', 'rebekah.thornton@ledger-lime-bookkeeping.example.com', '+1 416 555 0171', 'Ledger & Lime Bookkeeping', 'Finance', 4, 'A few people try tools like ChatGPT', 'gold', array['customer-questions', 'marketing']::text[], null, array['no-time', 'leadership']::text[], null, null, null, null, 'virtual', null, '{}'::text[], 'Wanted a lower price. Told her the Silver package could cover part of it. She''s thinking about it.', false),
  (54, 'reserved', 'contacted', 30, 645, 'Mohammed Rahimi', 'mohammed.rahimi@westbrook-dental-studio.example.com', '+1 514 555 0178', 'Westbrook Dental Studio', 'Customer Service', 6, 'Not using AI yet', 'bronze', array['writing', 'video']::text[], null, array['start']::text[], null, 'Patient emails, and maybe a chatbot on our site later.', null, null, 'virtual', 'gold', '{}'::text[], 'Picked Gold on the recommendation page. Walked through what Gold includes. Fine with it.', false),
  (55, 'reserved', 'new', 3, 800, 'Charlotte Beaumont', 'charlotte.beaumont@hartley-finch-realty.example.com', '+1 604 555 0185', 'Hartley & Finch Realty', 'Sales', 7, 'A few people try tools like ChatGPT', 'silver', array['video', 'marketing']::text[], null, array['no-time']::text[], null, null, null, null, 'virtual', 'silver', '{}'::text[], null, false),
  (56, 'expert', 'new', 1, 750, 'Winston Achebe', 'winston.achebe@delaney-freight-brokers.example.com', '+1 613 555 0192', 'Delaney Freight Brokers', null, null, null, null, null, null, '{}'::text[], null, null, null, 'We want to connect our load board, invoicing and driver app so dispatchers stop re-typing the same details. Can someone talk to us about what''s realistic?', null, null, '{}'::text[], null, false),
  (57, 'expert', 'contacted', 20, 890, 'Harriet Lowell', 'harriet.lowell@rosedale-medical-billing.example.com', '+1 780 555 0199', 'Rosedale Medical Billing', null, null, null, null, null, null, '{}'::text[], null, null, null, 'We process thousands of claims a month and a lot of it is checking the same fields. Is AI an option for that and how do we keep patient data inside our systems?', null, null, '{}'::text[], 'Booked an expert call. Needs privacy review before anything else. Not a package fit yet.', false),
  (58, 'expert', 'new', 7, 570, 'Yusuf Demir', 'yusuf.demir@tallgrass-farm-co-op.example.com', '+1 902 555 0106', 'Tallgrass Farm Co-op', null, null, null, null, null, null, '{}'::text[], null, null, null, 'We have years of crop and weather spreadsheets. I''d like to find out what we can learn from them.', null, null, '{}'::text[], null, false),
  (59, 'expert', 'lost', 43, 1000, 'Cordelia Ashworth', 'cordelia.ashworth@marlowe-daughters-hardware.example.com', '+1 519 555 0113', 'Marlowe & Daughters Hardware', null, null, null, null, null, null, '{}'::text[], null, null, null, 'Wondering if we can automate stock reordering based on past sales.', null, null, '{}'::text[], 'Spoke twice. Their inventory system doesn''t export data. Parked until they upgrade.', false),
  (60, 'expert', 'confirmed', 34, 685, 'Bram van Leeuwen', 'bram.van-leeuwen@example.net', '+1 204 555 0120', null, null, null, null, null, null, null, '{}'::text[], null, null, null, 'I''m the IT person for a small firm. Management wants an internal assistant that can search our shared drive. Need advice on doing this safely.', null, null, '{}'::text[], 'Expert engagement confirmed: scoping workshop at Mazbien HQ. Sent an agreement.', false);

-- ---------------------------------------------------------------------------
-- 3. Requests, with the quote worked out from the live tables
-- ---------------------------------------------------------------------------
insert into public.requests (
  id, user_id, created_at, updated_at, request_type, status,
  contact_name, contact_email, contact_phone, company_name,
  team, headcount, ai_comfort,
  hands_on_package_id, pain_other_text, blockers, blocker_other_text, success_text, tried_text, message,
  delivery_id, recommended_package_id, package_id, base_price, seat_fee, delivery_fee, starting_total
)
select
  s.id,
  case when s.link_account
       then (select u.id from auth.users u where lower(u.email) = 'client@blueprint-demo.com') end,
  s.created_at,
  case when s.status = 'new' then s.created_at
       else least(now() - interval '1 minute',
                  s.created_at + (1 + s.n % 6) * interval '1 day' + (s.n % 5) * interval '37 minutes')
  end,
  s.request_type, s.status,
  s.contact_name, s.contact_email, s.contact_phone, s.company_name,
  s.team, s.headcount, s.ai_comfort,
  s.hands_on, s.pain_other, s.blockers, s.blocker_other, s.success_text, s.tried_text, s.message,
  s.delivery,
  s.recommended,
  s.chosen_package,
  pr.base_price,
  greatest(0, s.headcount - pr.included_seats) * pr.per_seat_above,
  case when s.request_type = 'expert' then null
       when s.delivery = 'in-person' then pr.delivery_fee else 0 end,
  pr.base_price
    + greatest(0, s.headcount - pr.included_seats) * pr.per_seat_above
    + case when s.delivery = 'in-person' then pr.delivery_fee else 0 end
from (
  select
    t.*,
    -- When it was sent: this many days ago at this time of day, but never in the future.
    least(
      ((date_trunc('day', now() at time zone 'America/Toronto') - make_interval(days => t.days_ago)
          + make_interval(mins => t.mins_into_day)) at time zone 'America/Toronto'),
      now() - interval '10 minutes'
    ) as created_at,
    -- The same rule as submit_request(): the highest package needed by any pain or by the hands-on answer.
    case when t.request_type = 'expert' then null else (
      select pk2.id from public.packages pk2
       where pk2.id = t.hands_on
          or pk2.id in (select pn.package_id from public.pains pn
                         where pn.id = any (t.pains) and pn.package_id is not null)
       order by pk2.rank desc limit 1
    ) end as recommended,
    case when t.request_type = 'expert' then null else coalesce(t.picked_package, (
      select pk2.id from public.packages pk2
       where pk2.id = t.hands_on
          or pk2.id in (select pn.package_id from public.pains pn
                         where pn.id = any (t.pains) and pn.package_id is not null)
       order by pk2.rank desc limit 1
    )) end as chosen_package
  from seed_requests t
) s
-- Expert requests have no package, so no rule matches and their price columns stay empty.
left join public.pricing_rules pr on pr.tier = s.chosen_package;

-- ---------------------------------------------------------------------------
-- 4. What hangs off each request
-- ---------------------------------------------------------------------------
-- The pains each package request selected.
insert into public.request_pains (request_id, pain_id)
select s.id, p.pain_id
  from seed_requests s
  cross join lateral unnest(s.pains) as p(pain_id)
 where s.request_type <> 'expert';

-- Consultant notes (only some requests have one).
insert into public.consultant_notes (request_id, notes, updated_at)
select s.id, s.note, r.updated_at
  from seed_requests s
  join public.requests r on r.id = s.id
 where s.note is not null;

-- Add-ons a consultant applied. The price is copied from the add-on, and the
-- database refuses an add-on the request's package already includes.
insert into public.applied_add_ons (request_id, add_on_id, price_at_apply, applied_at)
select s.id, a.id, a.price, r.updated_at
  from seed_requests s
  join public.requests r on r.id = s.id
  cross join lateral unnest(s.add_ons) as x(add_on_id)
  join public.add_ons a on a.id = x.add_on_id;

commit;

-- ---------------------------------------------------------------------------
-- 5. Show what is in the tables now (this is the result you see in the Editor)
-- ---------------------------------------------------------------------------
select * from (
  select 'requests' as table_name, count(*) as row_count from public.requests
  union all select 'request_pains', count(*) from public.request_pains
  union all select 'consultant_notes', count(*) from public.consultant_notes
  union all select 'applied_add_ons', count(*) from public.applied_add_ons
  union all select 'packages (not touched)', count(*) from public.packages
  union all select 'pains (not touched)', count(*) from public.pains
  union all select 'add_ons (not touched)', count(*) from public.add_ons
  union all select 'delivery_options (not touched)', count(*) from public.delivery_options
  union all select 'admins (not touched)', count(*) from public.admins
) counts;

