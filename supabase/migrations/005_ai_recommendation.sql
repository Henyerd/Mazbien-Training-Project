-- Mazbien Blueprint: AI-proposed package and rationale (migration 005)
--
-- Supports the AI recommendation on the recommendation page. Run it AFTER
-- 004_booking_slots.sql, in the Supabase SQL Editor. Run it once.
--
-- What it does:
--   1. Creates ai_proposals: what the AI proposed (or that it had nothing
--      usable) for one person's answers. The site uses it so the same answers
--      are never paid for twice, and to limit how many new proposals one person
--      can get in a day. Each person can read and add only their own rows.
--   2. Adds requests.ai_package_id and requests.ai_rationale: the AI's proposal
--      as the client saw it, shown to the consultant on the admin page.
--   3. Replaces submit_request() so it saves them, but only when they match a
--      stored proposal for the same signed-in person. The price and the
--      rules-based recommendation are worked out exactly as before and are not
--      affected by anything the AI said.
--
-- Only adds things and is safe to run while the current site is live: the
-- current site never sends an AI recommendation.

begin;

-- ===========================================================================
-- 1. Stored proposals (a cache, and the daily-limit counter)
-- ===========================================================================

create table public.ai_proposals (
  user_id     uuid        not null references auth.users (id) on delete cascade,
  -- SHA-256 of the answers that were read, so the same answers find the same result.
  inputs_hash text        not null check (char_length(inputs_hash) = 64),
  -- Both empty means "asked, and nothing usable came back".
  tier        text references public.packages (id),
  rationale   text check (char_length(rationale) <= 1500),
  created_at  timestamptz not null default now(),
  primary key (user_id, inputs_hash),
  constraint ai_proposals_pair check ((tier is null) = (rationale is null))
);

create index ai_proposals_user_created_idx on public.ai_proposals (user_id, created_at desc);

alter table public.ai_proposals enable row level security;
revoke all on public.ai_proposals from anon, authenticated;
-- No update or delete: a stored proposal (and what it counts toward the daily limit) can't be undone.
grant select, insert on public.ai_proposals to authenticated;

create policy "People read their own proposals" on public.ai_proposals
  for select to authenticated using (user_id = (select auth.uid()));
create policy "People add their own proposals" on public.ai_proposals
  for insert to authenticated with check (user_id = (select auth.uid()));

-- ===========================================================================
-- 2. The AI's proposal, saved on the request
-- ===========================================================================

alter table public.requests
  add column ai_package_id text references public.packages (id),
  add column ai_rationale  text check (char_length(ai_rationale) <= 1500);

alter table public.requests
  add constraint requests_ai_pair check ((ai_package_id is null) = (ai_rationale is null));

-- ===========================================================================
-- 3. submit_request(): the same function, now also saving a matching AI proposal
-- ===========================================================================

create or replace function public.submit_request(payload jsonb)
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
  v_included      integer;          -- people the package price already covers
  v_per_seat      numeric(10,2);    -- price of each person above that
  v_rate          numeric(10,2);    -- delivery fee for in-person training
  v_seat_fee      numeric(10,2);
  v_fee           numeric(10,2);    -- delivery fee actually charged
  v_want_day      date;             -- the training date the client asked for, if any
  v_want_part     text;
  v_slot_day      date;             -- what gets saved (null when there is no valid, free date)
  v_slot_part     text;
  v_today         date := (now() at time zone 'utc')::date;
  v_ai_package    text;             -- the AI's proposed package, kept only if it is a stored, real one
  v_ai_rationale  text;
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

  -- Delivery: must be an active option. What it costs comes from pricing_rules below.
  v_delivery := payload ->> 'delivery_id';
  if not exists (select 1 from public.delivery_options where id = v_delivery and is_active) then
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

  -- Every price comes from pricing_rules (nothing is taken from the browser):
  --   total = base_price
  --         + max(0, headcount - included_seats) * per_seat_above
  --         + delivery_fee (only for in-person delivery)
  select pr.base_price, pr.included_seats, pr.per_seat_above, pr.delivery_fee
    into v_base, v_included, v_per_seat, v_rate
    from public.pricing_rules pr
    join public.packages pk on pk.id = pr.tier
   where pr.tier = v_package and pk.is_active;
  if v_base is null then
    raise exception 'That package is not available';
  end if;
  v_seat_fee := greatest(0, v_headcount - v_included) * v_per_seat;
  v_fee := case when v_delivery = 'in-person' then v_rate else 0 end;

  -- ---- The training date (in-person only) ----
  -- A booking is a local date plus "morning" or "afternoon". Nothing here depends
  -- on time zone rules: the site worked out the exact blocks, and this only
  -- checks that what arrives is a plausible, still-free one. If it is not, the
  -- request is still saved, just without a date, and a consultant confirms one.
  if v_delivery = 'in-person'
     and coalesce(payload ->> 'slot_day', '') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
     and payload ->> 'slot_part' in ('morning', 'afternoon') then
    begin
      v_want_day := (payload ->> 'slot_day')::date;
    exception when others then
      v_want_day := null;
    end;
    v_want_part := payload ->> 'slot_part';
    -- Monday to Friday, from today (UTC) to a day past the 30-day window. The bounds are loose
    -- on purpose: Mountain Time is always a few hours behind UTC, so "tomorrow" there is never
    -- earlier than today's UTC date.
    if v_want_day is not null
       and extract(isodow from v_want_day) between 1 and 5
       and v_want_day >= v_today
       and v_want_day <= v_today + 31 then
      -- One request at a time per block, so two clients choosing the same one can't both get it.
      perform pg_advisory_xact_lock(hashtextextended('slot:' || v_want_day::text || ':' || v_want_part, 0));
      if not exists (
        select 1 from public.requests
         where slot_day = v_want_day and slot_part = v_want_part and status <> 'lost'
      ) then
        v_slot_day := v_want_day;
        v_slot_part := v_want_part;
      end if;
    end if;
  end if;

  -- ---- The AI recommendation (signed-in clients only) ----
  -- Kept only when it matches a proposal the site really stored for this same
  -- person, for a real, active package. Anything else is dropped without an
  -- error: the request is saved with no AI recommendation. It never changes the
  -- price or the rules-based recommendation, which are worked out above.
  v_ai_package := nullif(btrim(coalesce(payload ->> 'ai_package_id', '')), '');
  v_ai_rationale := nullif(btrim(coalesce(payload ->> 'ai_rationale', '')), '');
  if auth.uid() is null
     or v_ai_package is null
     or v_ai_rationale is null
     or char_length(v_ai_rationale) > 1500
     or not exists (select 1 from public.packages where id = v_ai_package and is_active)
     or not exists (
          select 1 from public.ai_proposals p
           where p.user_id = auth.uid() and p.tier = v_ai_package and p.rationale = v_ai_rationale
        ) then
    v_ai_package := null;
    v_ai_rationale := null;
  end if;

  insert into public.requests (
    user_id, request_type, status,
    contact_name, contact_email, contact_phone, company_name,
    team, headcount, ai_comfort,
    hands_on_package_id, pain_other_text, blockers, blocker_other_text, success_text, tried_text,
    delivery_id,
    recommended_package_id, package_id, base_price, seat_fee, delivery_fee, starting_total,
    slot_day, slot_part, ai_package_id, ai_rationale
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
    v_recommended, v_package, v_base, v_seat_fee, v_fee, v_base + v_seat_fee + v_fee,
    v_slot_day, v_slot_part, v_ai_package, v_ai_rationale
  )
  returning id into v_id;

  insert into public.request_pains (request_id, pain_id)
  select v_id, unnest(v_pain_ids);

  return jsonb_build_object(
    'id', v_id,
    'package_id', v_package,
    'base_price', v_base,
    'seat_fee', v_seat_fee,
    'delivery_fee', v_fee,
    'starting_total', v_base + v_seat_fee + v_fee,
    'slot_saved', v_slot_day is not null,
    'slot_day', v_slot_day,
    'slot_part', v_slot_part,
    'ai_saved', v_ai_package is not null
  );
end;
$$;

commit;
