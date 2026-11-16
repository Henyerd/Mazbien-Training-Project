-- Mazbien Blueprint: drop the old price columns (v0.2 addendum, migration 003)
--
-- Prices now live only in pricing_rules (see 002_pricing_rules.sql). This
-- removes the two old copies so they can never disagree with it:
--   packages.base_price          -> pricing_rules.base_price
--   delivery_options.fee         -> pricing_rules.delivery_fee
--
-- Run it AFTER 002 and AFTER the new version of the site is deployed. The old
-- version of the site reads these columns, so dropping them earlier would
-- break the live site. It refuses to run if any package has no pricing rule.

begin;

do $$
begin
  if exists (
    select 1 from public.packages pk
     where not exists (select 1 from public.pricing_rules pr where pr.tier = pk.id)
  ) then
    raise exception 'Some packages have no row in pricing_rules. Nothing was changed.';
  end if;
end $$;

alter table public.packages drop column base_price;
alter table public.delivery_options drop column fee;

commit;
