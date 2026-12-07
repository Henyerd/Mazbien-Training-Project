-- 006_industry_catalog.sql
-- Replaces the student-camp catalog (AI art, storytelling, certificates) with a
-- workplace one priced at market rates, and gives every module a sentence of
-- detail so a client can see what they are actually buying.
--
-- Nothing is deleted. Old packages keep their ids, so requests already sent
-- still show the package they were quoted. Old problems and add-ons are
-- switched off rather than removed, for the same reason.
--
-- Runs as one all-or-nothing transaction. Run it once.

begin;

-- ===========================================================================
-- 1. A sentence of detail per module
-- ===========================================================================

alter table public.packages
  add column if not exists inclusion_details text[] not null default '{}';

comment on column public.packages.inclusion_details is
  'One sentence per entry in inclusions, in the same order. Empty means no details.';

alter table public.packages
  drop constraint if exists packages_details_match_inclusions;
alter table public.packages
  add constraint packages_details_match_inclusions check (
    cardinality(inclusion_details) = 0
    or cardinality(inclusion_details) = cardinality(inclusions)
  );

-- ===========================================================================
-- 2. The three packages
-- ===========================================================================

update public.packages set
  name = 'Foundations',
  tagline = 'Get the whole team using AI well',
  length_days = 1,
  inclusions = array[
    'ChatGPT, Claude and Copilot for daily work',
    'Prompting that gets usable output',
    'What is safe to put in',
    'Quick wins for every role'
  ],
  inclusion_details = array[
    'Which tool to reach for and how they differ, set up so your team works in one place instead of five.',
    'A repeatable way to ask: give context, show an example, say what good looks like. Practised on your own emails and documents.',
    'Plain rules for client data, staff data and anything confidential, with the mistakes people make in their first month.',
    'Everyone leaves with three tasks from their own week that AI now does faster, tested in the room.'
  ]
where id = 'bronze';

update public.packages set
  name = 'Workflows',
  tagline = 'Turn AI into how the work gets done',
  length_days = 2,
  inclusions = array[
    'Playbooks for each department',
    'A shared prompt library your team reuses',
    'Custom assistants for recurring jobs',
    'Documents and meetings end to end'
  ],
  inclusion_details = array[
    'Sales, operations, finance and marketing each build the handful of prompts their own work actually needs.',
    'Stop everyone reinventing the same prompt: a library with a naming system and someone who owns it.',
    'Build assistants that already know your tone, your templates and your rules, so routine work takes one step.',
    'Notes, summaries, follow-ups and first drafts handled from the meeting through to the sent email.'
  ]
where id = 'silver';

update public.packages set
  name = 'Scale',
  tagline = 'Build the advanced work, and the rules around it',
  length_days = 3,
  inclusions = array[
    'Agents that finish multi-step work',
    'Connecting AI to your own documents',
    'Automations that run without anyone watching',
    'An AI policy and a risk register',
    'Measuring what it is actually worth'
  ],
  inclusion_details = array[
    'Build an agent that plans, uses tools and checks its own output, then hand it a real job from your business.',
    'Point a tool at your policies, contracts or product data so answers come from your material, not the open internet.',
    'Link AI into the tools you already pay for, so routine work happens on a schedule or a trigger.',
    'Leave with a written policy, an approval route for new tools, and a record of what could go wrong and who owns it.',
    'Pick the numbers to track, set a baseline on day one, and brief leadership against it.'
  ]
where id = 'gold';

-- ===========================================================================
-- 3. Prices, at market rates
-- ===========================================================================

update public.pricing_rules set
  base_price = 2400.00, included_seats = 10, per_seat_above = 120.00, delivery_fee = 750.00
where tier = 'bronze';

update public.pricing_rules set
  base_price = 5500.00, included_seats = 10, per_seat_above = 220.00, delivery_fee = 750.00
where tier = 'silver';

update public.pricing_rules set
  base_price = 11000.00, included_seats = 10, per_seat_above = 400.00, delivery_fee = 750.00
where tier = 'gold';

-- ===========================================================================
-- 4. The problems a client picks
-- ===========================================================================

-- Switch off the camp-era problems. Requests that chose them still read fine.
update public.pains set is_active = false where kind = 'package';

insert into public.pains (id, label, package_id, fixed_by, kind, sort_order, is_active) values
  ('tool-confusion',   'Nobody is sure which AI tool to use, or how',          'bronze', 'ChatGPT, Claude and Copilot for daily work',   'package', 1, true),
  ('slow-writing',     'Writing emails, reports and documents eats the day',   'bronze', 'Prompting that gets usable output',           'package', 2, true),
  ('data-worry',       'We do not know what is safe to put into AI',           'bronze', 'What is safe to put in',                      'package', 3, true),
  ('meetings',         'Meetings, notes and follow-ups pile up',               'silver', 'Documents and meetings end to end',           'package', 4, true),
  ('repeat-work',      'The same work gets redone from scratch every time',    'silver', 'A shared prompt library your team reuses',    'package', 5, true),
  ('marketing-output', 'We cannot keep up with marketing and content',         'silver', 'Playbooks for each department',               'package', 6, true),
  ('customer-queries', 'We answer the same customer questions over and over',  'gold',   'Connecting AI to your own documents',         'package', 7, true),
  ('manual-steps',     'Routine admin still runs on copy and paste',           'gold',   'Automations that run without anyone watching', 'package', 8, true)
on conflict (id) do update set
  label = excluded.label,
  package_id = excluded.package_id,
  fixed_by = excluded.fixed_by,
  kind = excluded.kind,
  sort_order = excluded.sort_order,
  is_active = true;

update public.pains set
  label = 'Something bigger: a custom build, a company-wide rollout, or our own data at scale',
  sort_order = 9,
  is_active = true
where id = 'expert';

update public.pains set label = 'Something else', sort_order = 10, is_active = true where id = 'other';

-- ===========================================================================
-- 5. Add-ons a consultant applies
-- ===========================================================================

update public.add_ons set is_active = false;

insert into public.add_ons (id, label, price, included_in_package_id, sort_order, is_active) values
  ('exec-briefing', 'Executive briefing (90 minutes)',      750.00,  null,   1, true),
  ('dept-breakout', 'Extra department breakout',            500.00,  null,   2, true),
  ('industry-lab',  'Industry examples workshop',           600.00,  null,   3, true),
  ('ai-policy',     'Custom AI use policy',                 900.00,  'gold', 4, true),
  ('coaching-90',   'Coaching check-ins at 30, 60, 90 days', 1200.00, null,  5, true)
on conflict (id) do update set
  label = excluded.label,
  price = excluded.price,
  included_in_package_id = excluded.included_in_package_id,
  sort_order = excluded.sort_order,
  is_active = true;

-- ===========================================================================
-- 6. Delivery
-- ===========================================================================

update public.delivery_options set label = 'In person at your workplace' where id = 'in-person';
update public.delivery_options set label = 'Virtual (live, online)' where id = 'virtual';

commit;
