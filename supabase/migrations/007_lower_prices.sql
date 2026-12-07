-- 007_lower_prices.sql
-- Brings the catalog down to what a small or mid-sized Calgary business will
-- actually sign off. Scale is set at $5,000 and the other two are scaled to
-- match, keeping the same shape: each package is roughly double the one below.
--
--   Foundations  $2,400 -> $1,200   (1 day)
--   Workflows    $5,500 -> $2,500   (2 days)
--   Scale       $11,000 -> $5,000   (3 days)
--
-- Add-ons and the in-person fee come down by about the same amount, so they
-- stay sensible next to a smaller package. Only prices change here: the
-- packages, modules and problems from 006 stay as they are.
--
-- Runs as one all-or-nothing transaction. Run it once.

begin;

update public.pricing_rules set base_price = 1200.00, per_seat_above = 60.00,  delivery_fee = 400.00 where tier = 'bronze';
update public.pricing_rules set base_price = 2500.00, per_seat_above = 110.00, delivery_fee = 400.00 where tier = 'silver';
update public.pricing_rules set base_price = 5000.00, per_seat_above = 200.00, delivery_fee = 400.00 where tier = 'gold';

update public.add_ons set price = 400.00 where id = 'exec-briefing';
update public.add_ons set price = 300.00 where id = 'dept-breakout';
update public.add_ons set price = 350.00 where id = 'industry-lab';
update public.add_ons set price = 500.00 where id = 'ai-policy';
update public.add_ons set price = 600.00 where id = 'coaching-90';

commit;
