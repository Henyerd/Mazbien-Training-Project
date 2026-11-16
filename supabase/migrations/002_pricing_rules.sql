-- Mazbien Blueprint: pricing rules (v0.2 addendum, migration 002)
--
-- Moves every price into one table, pricing_rules, and changes how a quote is
-- worked out. Run it AFTER 001_schema.sql, in the Supabase SQL Editor.
--
--   total = base_price
--         + max(0, headcount - included_seats) * per_seat_above
--         + delivery_fee            (only for in-person delivery)
--
-- What it does:
--   1. Creates pricing_rules (one row per package) with the starting prices.
--      Anyone can read it; only admins can change it (same as the other
--      reference tables).
--   2. Adds requests.seat_fee, so a saved quote shows base, extra people and
--      delivery separately. Requests saved before this change get seat_fee = 0,
--      so they keep the totals they were quoted.
--   3. Replaces submit_request() so the database works out the new total. The
--      recommendation rule inside it is unchanged.
--
-- This file is safe to run while the old version of the site is still live: it
-- only adds things. The old base_price / fee columns on packages and
-- delivery_options are removed by 003_drop_old_price_columns.sql, which you run
-- AFTER the new version of the site is deployed.
--
-- Runs as one all-or-nothing transaction. Run it once.

begin;

-- ===========================================================================
-- 1. The pricing rules
-- ===========================================================================

create table public.pricing_rules (
  id              uuid primary key default gen_random_uuid(),
  tier            text not null unique references public.packages (id),
  base_price      numeric(10,2) not null check (base_price >= 0),
  included_seats  integer       not null check (included_seats >= 1),
  per_seat_above  numeric(10,2) not null check (per_seat_above >= 0),
  delivery_fee    numeric(10,2) not null check (delivery_fee >= 0)   -- charged for in-person only
);

insert into public.pricing_rules (tier, base_price, included_seats, per_seat_above, delivery_fee) values
  ('bronze', 135.00, 5, 27.00, 400.00),
  ('silver', 225.00, 5, 45.00, 400.00),
  ('gold',   395.00, 5, 79.00, 400.00);

alter table public.pricing_rules enable row level security;
revoke all on public.pricing_rules from anon, authenticated;
grant select on public.pricing_rules to anon, authenticated;
grant insert, update, delete on public.pricing_rules to authenticated;

create policy "Anyone can read pricing rules" on public.pricing_rules
  for select to anon, authenticated using (true);
create policy "Admins manage pricing rules" on public.pricing_rules
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ===========================================================================
-- 2. Saved quotes get a line for extra people
-- ===========================================================================

alter table public.requests
  add column seat_fee numeric(10,2) check (seat_fee >= 0);

-- Quotes made before this change had no per-person charge.
update public.requests set seat_fee = 0 where request_type <> 'expert';

alter table public.requests
  drop constraint requests_total_adds_up,
  drop constraint requests_shape;

alter table public.requests
  add constraint requests_total_adds_up check (
    starting_total is null or starting_total = base_price + seat_fee + delivery_fee
  ),
  -- Expert requests carry a message and no package or price. Every other
  -- request carries the full intake and quote.
  add constraint requests_shape check (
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
      and seat_fee is not null
      and delivery_fee is not null
      and starting_total is not null
    )
  );

-- ===========================================================================
-- 3. submit_request(): the same function, with the new pricing
-- ===========================================================================
-- Same inputs and checks as before. Only the price lines changed, and it now
-- also returns seat_fee. The recommendation rule is untouched.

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

  insert into public.requests (
    user_id, request_type, status,
    contact_name, contact_email, contact_phone, company_name,
    team, headcount, ai_comfort,
    hands_on_package_id, pain_other_text, blockers, blocker_other_text, success_text, tried_text,
    delivery_id,
    recommended_package_id, package_id, base_price, seat_fee, delivery_fee, starting_total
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
    v_recommended, v_package, v_base, v_seat_fee, v_fee, v_base + v_seat_fee + v_fee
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
    'starting_total', v_base + v_seat_fee + v_fee
  );
end;
$$;

commit;
