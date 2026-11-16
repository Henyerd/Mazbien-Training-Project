-- Mazbien Blueprint: reprice the fake requests (one-off, after migration 002)
--
-- The fake requests loaded by seed.sql before the per-person pricing change
-- still carry their old totals (extra-people charge = 0). This recomputes the
-- price of those fake requests from pricing_rules, so they match what
-- seed.sql would now produce:
--   total = base_price + max(0, headcount - included_seats) * per_seat_above
--         + delivery_fee (only for in-person delivery)
--
-- It ONLY touches fake data: requests whose email ends in .example.com or
-- @example.net, plus the demo client (client@blueprint-demo.com). Real
-- requests, and anything else, are left exactly as they were quoted. Nothing
-- is deleted, and "last updated" dates on the fake requests don't change.
--
-- Safe to run more than once. How to run: Supabase dashboard > SQL Editor >
-- New query > paste > Run. The last result shows what it did.

begin;

do $$
begin
  if (select count(*) from public.pricing_rules where tier in ('bronze', 'silver', 'gold')) <> 3
     or not exists (select 1 from information_schema.columns
                     where table_schema = 'public' and table_name = 'requests' and column_name = 'seat_fee')
  then
    raise exception 'Run 002_pricing_rules.sql first. Nothing was changed.';
  end if;
end $$;

-- Without this, the update would stamp every fake request "updated just now".
alter table public.requests disable trigger requests_set_updated_at;

update public.requests r
   set base_price     = pr.base_price,
       seat_fee       = greatest(0, r.headcount - pr.included_seats) * pr.per_seat_above,
       delivery_fee   = case when r.delivery_id = 'in-person' then pr.delivery_fee else 0 end,
       starting_total = pr.base_price
                        + greatest(0, r.headcount - pr.included_seats) * pr.per_seat_above
                        + case when r.delivery_id = 'in-person' then pr.delivery_fee else 0 end
  from public.pricing_rules pr
 where pr.tier = r.package_id
   and r.request_type <> 'expert'
   and (r.contact_email like '%.example.com'
        or r.contact_email like '%@example.net'
        or lower(r.contact_email) = 'client@blueprint-demo.com');

alter table public.requests enable trigger requests_set_updated_at;

commit;

-- What it did (this is the result you see in the Editor)
select * from (
  select 1 as sort, 'fake requests with a package (repriced)' as what,
         count(*)::text as value
    from public.requests
   where request_type <> 'expert'
     and (contact_email like '%.example.com' or contact_email like '%@example.net'
          or lower(contact_email) = 'client@blueprint-demo.com')
  union all
  select 2, 'of those, with an extra-people charge', count(*)::text
    from public.requests
   where request_type <> 'expert' and seat_fee > 0
     and (contact_email like '%.example.com' or contact_email like '%@example.net'
          or lower(contact_email) = 'client@blueprint-demo.com')
  union all
  select 3, 'NOT touched: ' || contact_name || ' <' || contact_email || '>',
         coalesce('$' || starting_total::text, 'no price') || ' as quoted'
    from public.requests
   where not (contact_email like '%.example.com' or contact_email like '%@example.net'
              or lower(contact_email) = 'client@blueprint-demo.com')
) result
order by sort, what;
