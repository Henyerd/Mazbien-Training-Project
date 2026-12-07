-- 008_in_person_quoted.sql
-- In-person travel is priced by a consultant, not by the site.
--
-- Mazbien does not know where a client is until someone asks, and travel to
-- Airdrie is not travel to Canmore. A flat fee was either wrong or a guess, so
-- the fee is set to zero and the site tells the client that a consultant prices
-- the travel. The in-person option stays, and the chosen half-day still saves.
--
-- Runs as one all-or-nothing transaction. Run it once.

begin;

update public.pricing_rules set delivery_fee = 0.00;

update public.delivery_options
  set label = 'In person at your workplace'
  where id = 'in-person';

commit;
