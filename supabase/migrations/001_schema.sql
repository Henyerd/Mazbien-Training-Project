-- Mazbien Blueprint: database schema (v0.2, Step C)
--
-- Creates every table, the security rules (Row Level Security), two helper
-- functions, the submit_request() function the app calls to send a request,
-- and the reference data (3 packages, 10 pains, 5 add-ons, 2 delivery options).
--
-- Run this ONCE on a fresh project. It runs as a single all-or-nothing
-- transaction: if anything fails, nothing is created.
--
-- Money is in CAD. Prices are sample placeholders.

begin;

-- ===========================================================================
-- 1. Reference tables (Mazbien edits these without a developer)
-- ===========================================================================

create table public.packages (
  id          text primary key,                         -- 'bronze', 'silver', 'gold'
  name        text not null,
  tagline     text not null,
  length_days integer not null check (length_days > 0),
  base_price  numeric(10,2) not null check (base_price >= 0),
  -- Only the modules added at this tier. Tiers are cumulative, so the app
  -- shows "Everything in Bronze, plus:" for higher tiers.
  inclusions  text[] not null default '{}',
  rank        integer not null unique check (rank > 0), -- 1 = lowest. Used for "highest package wins".
  is_active   boolean not null default true
);

create table public.pains (
  id         text primary key,
  label      text not null,
  -- The package that fixes this pain. Null for the expert and "something else" pains.
  package_id text references public.packages (id),
  fixed_by   text,                                       -- the module name shown in the reason line
  kind       text not null check (kind in ('package', 'expert', 'other')),
  sort_order integer not null default 0,
  is_active  boolean not null default true,
  -- A package pain points at a package and a module; the other two kinds point at neither.
  constraint pains_kind_matches_package check (
    (kind = 'package' and package_id is not null and fixed_by is not null)
    or (kind <> 'package' and package_id is null and fixed_by is null)
  )
);

create table public.add_ons (
  id                     text primary key,
  label                  text not null,
  price                  numeric(10,2) not null check (price >= 0),
  -- The package that already includes this module (and so every package above it).
  -- Null for the industry workshop, which no package includes.
  included_in_package_id text references public.packages (id),
  sort_order             integer not null default 0,
  is_active              boolean not null default true
);

create table public.delivery_options (
  id         text primary key,                           -- 'virtual', 'in-person'
  label      text not null,
  fee        numeric(10,2) not null check (fee >= 0),
  sort_order integer not null default 0,
  is_active  boolean not null default true
);

create index pains_package_id_idx on public.pains (package_id);
create index add_ons_included_in_package_id_idx on public.add_ons (included_in_package_id);

-- ===========================================================================
-- 2. Admins
-- ===========================================================================

-- Used by both the app and the security rules. The first admin is added with
-- one line of SQL (or the seed script), never from the app.
create table public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ===========================================================================
-- 3. Requests and what hangs off them
-- ===========================================================================

create table public.requests (
  id         uuid primary key default gen_random_uuid(),
  -- Set when a signed-in client sends the request. Null for visitors without an account.
  user_id    uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- 'reserved' and 'call' come from the summary page; 'expert' from the /expert page.
  request_type text not null check (request_type in ('reserved', 'call', 'expert')),
  status       text not null default 'new' check (status in ('new', 'contacted', 'confirmed', 'lost')),

  -- Contact
  contact_name  text not null check (btrim(contact_name) <> '' and char_length(contact_name) <= 200),
  contact_email text not null check (contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(contact_email) <= 254),
  contact_phone text check (char_length(contact_phone) <= 50),
  company_name  text check (char_length(company_name) <= 200),

  -- Team (empty for 'expert' requests)
  team       text check (char_length(team) <= 100),
  headcount  integer check (headcount between 1 and 100000),
  ai_comfort text check (char_length(ai_comfort) <= 200),

  -- Intake answers
  hands_on_package_id text references public.packages (id),   -- "How hands-on should the training be?"
  pain_other_text     text check (char_length(pain_other_text) <= 1000),
  blockers            text[] not null default '{}',            -- a simple list, no logic hangs off it
  blocker_other_text  text check (char_length(blocker_other_text) <= 1000),
  success_text        text check (char_length(success_text) <= 4000),
  tried_text          text check (char_length(tried_text) <= 4000),
  message             text check (char_length(message) <= 4000), -- the message on the /expert page

  delivery_id text references public.delivery_options (id),

  -- Snapshot of the quote at the moment the request was sent. Later price
  -- changes never touch these numbers.
  recommended_package_id text references public.packages (id),
  package_id             text references public.packages (id),   -- what the client picked
  base_price             numeric(10,2) check (base_price >= 0),
  delivery_fee           numeric(10,2) check (delivery_fee >= 0),
  starting_total         numeric(10,2) check (starting_total >= 0),

  constraint requests_blockers_size check (cardinality(blockers) <= 10),
  constraint requests_total_adds_up check (
    starting_total is null or starting_total = base_price + delivery_fee
  ),
  -- Expert requests carry a message and no package or price. Every other
  -- request carries the full intake and quote.
  constraint requests_shape check (
    (request_type = 'expert' and message is not null and btrim(message) <> '')
    or (
      request_type <> 'expert'
      and team is not null
      and headcount is not null
      and hands_on_package_id is not null
      and delivery_id is not null
      and recommended_package_id is not null
      and package_id is not null
      and base_price is not null
      and delivery_fee is not null
      and starting_total is not null
    )
  )
);

create index requests_user_id_idx on public.requests (user_id);
create index requests_contact_email_idx on public.requests (lower(contact_email));
create index requests_status_idx on public.requests (status);
create index requests_created_at_idx on public.requests (created_at desc);

-- The pains a request selected (up to 3). A pain appears on many requests.
-- This is what powers the "Top pains" card.
create table public.request_pains (
  request_id uuid not null references public.requests (id) on delete cascade,
  pain_id    text not null references public.pains (id),
  primary key (request_id, pain_id)
);

create index request_pains_pain_id_idx on public.request_pains (pain_id);

-- Add-ons a consultant applied to a request. The price is copied at the time,
-- so changing an add-on's price later doesn't change past quotes.
-- The updated total is requests.starting_total + the sum of price_at_apply.
create table public.applied_add_ons (
  request_id     uuid not null references public.requests (id) on delete cascade,
  add_on_id      text not null references public.add_ons (id),
  price_at_apply numeric(10,2) not null check (price_at_apply >= 0),
  applied_at     timestamptz not null default now(),
  primary key (request_id, add_on_id)
);

create index applied_add_ons_add_on_id_idx on public.applied_add_ons (add_on_id);

-- Consultant notes live apart from the request so a client who can read their
-- own request can never read them (Row Level Security works on rows, not columns).
create table public.consultant_notes (
  request_id uuid primary key references public.requests (id) on delete cascade,
  notes      text not null default '' check (char_length(notes) <= 20000),
  updated_at timestamptz not null default now()
);

-- ===========================================================================
-- 4. Helper functions and triggers
-- ===========================================================================

-- True when the signed-in user is in the admins table. SECURITY DEFINER so it
-- can read admins without the security rules blocking (or looping on) itself.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- The signed-in user's email, lowercased, but only if they have confirmed it.
-- This is what lets a request made before signing up show up once the client
-- creates an account with the same email. It reads the confirmed email from
-- the accounts table, not from user-editable profile data.
create function public.verified_email()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select lower(u.email)
  from auth.users u
  where u.id = auth.uid() and u.email_confirmed_at is not null;
$$;

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger requests_set_updated_at
  before update on public.requests
  for each row execute function public.set_updated_at();

create trigger consultant_notes_set_updated_at
  before update on public.consultant_notes
  for each row execute function public.set_updated_at();

-- A request can have at most 3 pains.
create function public.enforce_max_pains()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.request_pains where request_id = new.request_id) >= 3 then
    raise exception 'A request can have at most 3 pains';
  end if;
  return new;
end;
$$;

create trigger request_pains_max_three
  before insert on public.request_pains
  for each row execute function public.enforce_max_pains();

-- When a consultant applies an add-on: copy its current price, and refuse an
-- add-on the request's package already includes (tiers are cumulative, so a
-- Silver module is also included in Gold).
create function public.applied_add_on_defaults()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_price          numeric(10,2);
  v_included_rank  integer;
  v_package_rank   integer;
begin
  select a.price, ip.rank
    into v_price, v_included_rank
    from public.add_ons a
    left join public.packages ip on ip.id = a.included_in_package_id
   where a.id = new.add_on_id;

  select pk.rank
    into v_package_rank
    from public.requests r
    left join public.packages pk on pk.id = r.package_id
   where r.id = new.request_id;

  if v_included_rank is not null and v_package_rank is not null
     and v_included_rank <= v_package_rank then
    raise exception 'This request''s package already includes that add-on';
  end if;

  new.price_at_apply := coalesce(new.price_at_apply, v_price);
  return new;
end;
$$;

create trigger applied_add_ons_defaults
  before insert on public.applied_add_ons
  for each row execute function public.applied_add_on_defaults();

-- ===========================================================================
-- 5. submit_request(): how the app sends a request
-- ===========================================================================
--
-- Visitors without an account aren't allowed to read rows back, so a plain
-- insert-and-return can't work for them. They also shouldn't be able to post
-- their own prices. So the public can't insert into requests directly. They
-- call this function instead, which:
--   * checks every answer,
--   * works out the recommended package and the prices from the tables
--     (never from what the browser says),
--   * forces status = 'new' and user_id = the signed-in user (or none),
--   * saves the request and its pains together, or not at all.
--
-- It takes one JSON object. Keys for request_type 'reserved' or 'call':
--   request_type, contact_name, contact_email, contact_phone, company_name,
--   team, headcount, ai_comfort, hands_on_package_id,
--   pain_ids (array, 1 to 3), pain_other_text,
--   blockers (array), blocker_other_text, success_text, tried_text,
--   delivery_id, package_id (optional: the tier the client picked; defaults
--   to the recommended one)
-- Keys for request_type 'expert':
--   request_type, contact_name, contact_email, contact_phone, company_name, message
--
-- It returns { id, package_id, base_price, delivery_fee, starting_total }
-- (just { id } for an expert request).

create function public.submit_request(payload jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_type          text := payload ->> 'request_type';
  v_name          text := btrim(coalesce(payload ->> 'contact_name', ''));
  v_email         text := btrim(coalesce(payload ->> 'contact_email', ''));
  v_phone         text := nullif(btrim(coalesce(payload ->> 'contact_phone', '')), '');
  v_company       text := nullif(btrim(coalesce(payload ->> 'company_name', '')), '');
  v_id            uuid;
  v_team          text;
  v_headcount     integer;
  v_ai_comfort    text;
  v_hands_on      text;
  v_pain_ids      text[];
  v_pain_other    text;
  v_blockers      text[];
  v_blocker_other text;
  v_success       text;
  v_tried         text;
  v_message       text;
  v_delivery      text;
  v_recommended   text;
  v_package       text;
  v_base          numeric(10,2);
  v_fee           numeric(10,2);
begin
  if v_type is null or v_type not in ('reserved', 'call', 'expert') then
    raise exception 'Unknown request type';
  end if;
  if v_name = '' then
    raise exception 'Enter your name';
  end if;
  if v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Enter a valid work email';
  end if;

  -- ---- Expert page: a message and contact details, no package or price ----
  if v_type = 'expert' then
    v_message := btrim(coalesce(payload ->> 'message', ''));
    if v_message = '' then
      raise exception 'Enter a short message';
    end if;

    insert into public.requests
      (user_id, request_type, status, contact_name, contact_email, contact_phone, company_name, message)
    values
      (auth.uid(), 'expert', 'new', v_name, v_email, v_phone, v_company, v_message)
    returning id into v_id;

    return jsonb_build_object('id', v_id);
  end if;

  -- ---- Package requests ----
  v_team := nullif(btrim(coalesce(payload ->> 'team', '')), '');
  if v_team is null then
    raise exception 'Choose a team';
  end if;

  if coalesce(payload ->> 'headcount', '') !~ '^[0-9]{1,6}$' then
    raise exception 'Enter a whole number of 1 or more for headcount';
  end if;
  v_headcount := (payload ->> 'headcount')::integer;
  if v_headcount < 1 then
    raise exception 'Enter a whole number of 1 or more for headcount';
  end if;

  v_ai_comfort := nullif(btrim(coalesce(payload ->> 'ai_comfort', '')), '');
  v_pain_other := nullif(btrim(coalesce(payload ->> 'pain_other_text', '')), '');
  v_blocker_other := nullif(btrim(coalesce(payload ->> 'blocker_other_text', '')), '');
  v_success := nullif(btrim(coalesce(payload ->> 'success_text', '')), '');
  v_tried := nullif(btrim(coalesce(payload ->> 'tried_text', '')), '');

  -- Hands-on answer: must be an active package.
  v_hands_on := payload ->> 'hands_on_package_id';
  if not exists (select 1 from public.packages where id = v_hands_on and is_active) then
    raise exception 'Choose how hands-on the training should be';
  end if;

  -- Pains: 1 to 3, all real and active.
  select coalesce(array_agg(distinct t.p), '{}')
    into v_pain_ids
    from jsonb_array_elements_text(coalesce(payload -> 'pain_ids', '[]'::jsonb)) as t(p);
  if cardinality(v_pain_ids) < 1 or cardinality(v_pain_ids) > 3 then
    raise exception 'Pick between 1 and 3 pains';
  end if;
  if (select count(*) from public.pains where id = any (v_pain_ids) and is_active) <> cardinality(v_pain_ids) then
    raise exception 'One of the pains is not available';
  end if;
  if 'other' = any (v_pain_ids) and v_pain_other is null then
    raise exception 'Describe the "something else" pain';
  end if;

  -- Blockers: a simple list of up to 10 short entries.
  select coalesce(array_agg(distinct t.b), '{}')
    into v_blockers
    from jsonb_array_elements_text(coalesce(payload -> 'blockers', '[]'::jsonb)) as t(b);
  if cardinality(v_blockers) > 10
     or exists (select 1 from unnest(v_blockers) as t(b) where char_length(t.b) > 60) then
    raise exception 'Too many blockers';
  end if;
  if 'other' = any (v_blockers) and v_blocker_other is null then
    raise exception 'Describe the "something else" blocker';
  end if;

  -- Delivery: must be an active option. Its fee comes from the table.
  v_delivery := payload ->> 'delivery_id';
  select fee into v_fee from public.delivery_options where id = v_delivery and is_active;
  if v_fee is null then
    raise exception 'Choose how you would like the training delivered';
  end if;

  -- Recommended package: the highest one needed by any pain or by the hands-on answer.
  select pk.id
    into v_recommended
    from public.packages pk
   where pk.id = v_hands_on
      or pk.id in (select pn.package_id from public.pains pn
                    where pn.id = any (v_pain_ids) and pn.package_id is not null)
   order by pk.rank desc
   limit 1;

  -- The package the client picked defaults to the recommended one.
  v_package := coalesce(nullif(payload ->> 'package_id', ''), v_recommended);
  select base_price into v_base from public.packages where id = v_package and is_active;
  if v_base is null then
    raise exception 'That package is not available';
  end if;

  insert into public.requests (
    user_id, request_type, status,
    contact_name, contact_email, contact_phone, company_name,
    team, headcount, ai_comfort,
    hands_on_package_id, pain_other_text, blockers, blocker_other_text, success_text, tried_text,
    delivery_id,
    recommended_package_id, package_id, base_price, delivery_fee, starting_total
  ) values (
    auth.uid(), v_type, 'new',
    v_name, v_email, v_phone, v_company,
    v_team, v_headcount, v_ai_comfort,
    v_hands_on,
    case when 'other' = any (v_pain_ids) then v_pain_other end,
    v_blockers,
    case when 'other' = any (v_blockers) then v_blocker_other end,
    v_success, v_tried,
    v_delivery,
    v_recommended, v_package, v_base, v_fee, v_base + v_fee
  )
  returning id into v_id;

  insert into public.request_pains (request_id, pain_id)
  select v_id, unnest(v_pain_ids);

  return jsonb_build_object(
    'id', v_id,
    'package_id', v_package,
    'base_price', v_base,
    'delivery_fee', v_fee,
    'starting_total', v_base + v_fee
  );
end;
$$;

-- Functions are open to everyone by default. Lock that down, then allow only
-- what each one is for.
revoke all on function public.is_admin() from public;
revoke all on function public.verified_email() from public;
revoke all on function public.submit_request(jsonb) from public;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.verified_email() to anon, authenticated;
grant execute on function public.submit_request(jsonb) to anon, authenticated;

-- ===========================================================================
-- 6. Security: Row Level Security on every table
-- ===========================================================================
--
-- Two layers: GRANT says which kinds of action a role may even attempt;
-- the policies say which rows. Anything not granted or not covered by a
-- policy is refused.

alter table public.packages         enable row level security;
alter table public.pains            enable row level security;
alter table public.add_ons          enable row level security;
alter table public.delivery_options enable row level security;
alter table public.admins           enable row level security;
alter table public.requests         enable row level security;
alter table public.request_pains    enable row level security;
alter table public.applied_add_ons  enable row level security;
alter table public.consultant_notes enable row level security;

revoke all on public.packages, public.pains, public.add_ons, public.delivery_options,
              public.admins, public.requests, public.request_pains,
              public.applied_add_ons, public.consultant_notes
  from anon, authenticated;

-- ---- Packages, pains, add-ons, delivery options: anyone reads, only admins change ----

grant select on public.packages, public.pains, public.add_ons, public.delivery_options
  to anon, authenticated;
grant insert, update, delete on public.packages, public.pains, public.add_ons, public.delivery_options
  to authenticated;

create policy "Anyone can read packages" on public.packages
  for select to anon, authenticated using (true);
create policy "Admins manage packages" on public.packages
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Anyone can read pains" on public.pains
  for select to anon, authenticated using (true);
create policy "Admins manage pains" on public.pains
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Anyone can read add-ons" on public.add_ons
  for select to anon, authenticated using (true);
create policy "Admins manage add-ons" on public.add_ons
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Anyone can read delivery options" on public.delivery_options
  for select to anon, authenticated using (true);
create policy "Admins manage delivery options" on public.delivery_options
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---- Admins: only admins can read. Nobody changes it from the app. ----

grant select on public.admins to authenticated;

create policy "Admins can read admins" on public.admins
  for select to authenticated using ((select public.is_admin()));

-- ---- Requests ----
-- Nobody inserts directly (see submit_request). A signed-in client reads rows
-- that are theirs by user_id, or whose contact email matches their confirmed
-- account email. Admins read everything and can change only the status
-- (the quote snapshot never changes).

grant select on public.requests to authenticated;
grant update (status) on public.requests to authenticated;

create policy "Clients read their own requests, admins read all" on public.requests
  for select to authenticated
  using (
    (select public.is_admin())
    or user_id = (select auth.uid())
    or lower(contact_email) = (select public.verified_email())
  );

create policy "Admins update requests" on public.requests
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---- Request pains and applied add-ons: same visibility as their request ----
-- The subquery runs under the requests rules above, so a row is visible
-- exactly when its request is.

grant select on public.request_pains to authenticated;
grant select, insert, update, delete on public.applied_add_ons to authenticated;

create policy "Read pains of visible requests" on public.request_pains
  for select to authenticated
  using (exists (select 1 from public.requests r where r.id = request_pains.request_id));

create policy "Read add-ons of visible requests" on public.applied_add_ons
  for select to authenticated
  using (exists (select 1 from public.requests r where r.id = applied_add_ons.request_id));

create policy "Admins manage applied add-ons" on public.applied_add_ons
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---- Consultant notes: admins only ----

grant select, insert, update on public.consultant_notes to authenticated;

create policy "Admins manage consultant notes" on public.consultant_notes
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ===========================================================================
-- 7. Reference data
-- ===========================================================================

insert into public.packages (id, name, tagline, length_days, base_price, inclusions, rank) values
  ('bronze', 'Bronze', 'Perfect for teams new to AI', 3, 135.00,
    array['Introduction to AI', 'AI Art & Image Creation', 'Creative Storytelling with AI', 'Certificate of Participation'], 1),
  ('silver', 'Silver', 'Build and create with AI tools', 5, 225.00,
    array['AI Video Creation', 'AI Audio & Podcast Creation', 'Introduction to Chatbots', 'Mini Project & Showcase'], 2),
  ('gold', 'Gold', 'Develop real-world AI skills', 10, 395.00,
    array['Build a Custom Chatbot', 'Website Creation with AI', 'AI Content Creation', 'Digital Entrepreneurship', 'Major Project Showcase'], 3);

insert into public.pains (id, label, package_id, fixed_by, kind, sort_order) values
  ('writing',            'Writing emails, reports and documents',                   'bronze', 'Creative Storytelling with AI', 'package', 1),
  ('visuals',            'Making visuals for presentations or social media',        'bronze', 'AI Art & Image Creation',       'package', 2),
  ('video',              'Producing video content',                                 'silver', 'AI Video Creation',             'package', 3),
  ('audio',              'Audio, podcasts or voiceovers',                           'silver', 'AI Audio & Podcast Creation',   'package', 4),
  ('customer-questions', 'Answering the same customer questions over and over',     'gold',   'Build a Custom Chatbot',        'package', 5),
  ('website',            'Keeping our website up to date',                          'gold',   'Website Creation with AI',      'package', 6),
  ('marketing',          'Keeping up with marketing content',                       'gold',   'AI Content Creation',           'package', 7),
  ('opportunities',      'Finding new business opportunities',                      'gold',   'Digital Entrepreneurship',      'package', 8),
  ('expert',             'Automating whole workflows or working with company data', null,     null,                            'expert',  9),
  ('other',              'Something else',                                          null,     null,                            'other',   10);

insert into public.add_ons (id, label, price, included_in_package_id, sort_order) values
  ('chatbots', 'Introduction to Chatbots (single module)', 75.00, 'silver', 1),
  ('video',    'AI Video Creation (single module)',        75.00, 'silver', 2),
  ('website',  'Website Creation with AI (single module)', 75.00, 'gold',   3),
  ('content',  'AI Content Creation (single module)',      75.00, 'gold',   4),
  ('industry', 'Industry-specific examples workshop',      75.00, null,     5);

insert into public.delivery_options (id, label, fee, sort_order) values
  ('virtual',   'Virtual',                           0.00,   1),
  ('in-person', 'In-person at Mazbien headquarters', 400.00, 2);

commit;
