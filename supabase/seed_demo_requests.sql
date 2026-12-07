-- seed_demo_requests.sql
-- Fills the database with 52 realistic requests so the consultant dashboard,
-- its filters, its paging and the "most common problems" card all have
-- something real to show. Companies, people and emails are invented.
--
-- Safe to run twice: it checks for one of its own companies first and does
-- nothing if the demo data is already there. Nothing existing is changed.

begin;

do $$
declare
  companies text[] := array[
    'Bow River Dental Group','Chinook Ridge Logistics','Stampede City Roofing','Elbow Park Accounting',
    'Nose Hill Veterinary','Kensington Physio','Inglewood Print Co','Bridgeland Bakery Group',
    'Foothills Insurance Brokers','Mount Royal Property Management','Deerfoot Auto Group','Marda Loop Dental',
    'Silver Springs Landscaping','Crowfoot Family Law','Riverbend Manufacturing','Signal Hill Realty',
    'Tuscany Home Services','Glenmore Catering','Beltline Design Studio','Airdrie Plumbing & Heating',
    'Okotoks Family Clinic','Cochrane Feed & Supply','Canmore Adventure Tours','High River Dairy',
    'Seton Pharmacy Group'
  ];
  firsts text[] := array['Priya','Marcus','Dana','Owen','Leah','Ahmed','Sofia','Grant','Nadia','Tyler',
                         'Amara','Colin','Rosa','Devin','Mei','Jordan','Hannah','Luc','Rae','Omar'];
  lasts  text[] := array['Nair','Whitfield','Okonkwo','Beaulieu','Sandhu','Haddad','Moreno','Dyck',
                         'Rahimi','Lafleur','Osei','Thibault','Vasquez','Novak','Chen','Ferris',
                         'Boyko','Tremblay','Kowalski','Aziz'];
  teams  text[] := array['Operations','Marketing','Sales','Customer Service','HR','Finance','Leadership'];
  ai_use text[] := array['Not using AI yet','A few people try tools like ChatGPT','We use AI regularly'];
  blockers_pool text[] := array['start','data-safety','didnt-stick','no-time','leadership'];
  tiers  text[] := array['bronze','silver','gold'];
  pains_by_tier jsonb := jsonb_build_object(
    'bronze', jsonb_build_array('tool-confusion','slow-writing','data-worry'),
    'silver', jsonb_build_array('meetings','repeat-work','marketing-output'),
    'gold',   jsonb_build_array('customer-queries','manual-steps')
  );
  successes text[] := array[
    'Everyone drafts their own first version instead of waiting on one person.',
    'We stop losing a day a week to writing the same things twice.',
    'Our quotes go out the same day instead of three days later.',
    'The team stops asking me whether something is allowed.',
    'We answer customers in minutes, not the next morning.'
  ];
  trieds text[] := array[
    'A couple of us pay for ChatGPT but nobody shares what works.',
    'We watched some videos last year and nothing stuck.',
    'Nothing yet. We did not know where to start.',
    'One of our team built something clever and then left.',
    ''
  ];
  messages text[] := array[
    'We want to connect AI to our job management system and have it draft quotes from site notes.',
    'Looking for something company-wide across three locations, with reporting for the owners.',
    'We handle health records, so we need a plan that our privacy officer will sign off on.',
    'We want an assistant trained on ten years of our own project documents.'
  ];
  i int; v_tier text; v_rec text; v_type text; v_status text;
  v_base numeric; v_seat numeric; v_fee numeric; v_seats int; v_per numeric;
  v_head int; v_delivery text; v_company text; v_first text; v_last text;
  v_id uuid; v_pain_ids jsonb; v_created timestamptz; v_domain text;
begin
  if exists (select 1 from public.requests where company_name = 'Bow River Dental Group') then
    raise notice 'Demo requests already present. Nothing inserted.';
    return;
  end if;

  for i in 1..52 loop
    v_company  := companies[1 + (i * 7) % array_length(companies, 1)];
    v_first    := firsts[1 + (i * 3) % array_length(firsts, 1)];
    v_last     := lasts[1 + (i * 5) % array_length(lasts, 1)];
    v_domain   := lower(regexp_replace(split_part(v_company, ' ', 1) || split_part(v_company, ' ', 2), '[^a-z]', '', 'gi')) || '.ca';
    v_tier     := tiers[1 + i % 3];
    -- Most clients take the package they were recommended; some trade up or down.
    v_rec      := case when i % 7 = 0 then tiers[1 + (i + 1) % 3] else v_tier end;
    v_type     := case when i % 13 = 0 then 'expert' when i % 3 = 0 then 'call' else 'reserved' end;
    v_status   := case when i % 8 = 0 then 'lost' when i % 4 = 0 then 'confirmed'
                       when i % 2 = 0 then 'contacted' else 'new' end;
    v_head     := 4 + (i * 11) % 55;
    v_delivery := case when i % 5 = 0 then 'in-person' else 'virtual' end;
    v_created  := now() - ((i * 37) % 90) * interval '1 day' - (i % 11) * interval '1 hour';

    if v_type = 'expert' then
      insert into public.requests (
        created_at, updated_at, request_type, status, contact_name, contact_email, contact_phone,
        company_name, message
      ) values (
        v_created, v_created, 'expert', v_status, v_first || ' ' || v_last,
        lower(v_first) || '.' || lower(v_last) || '@' || v_domain,
        '403-' || lpad(((i * 137) % 900 + 100)::text, 3, '0') || '-' || lpad(((i * 523) % 9000 + 1000)::text, 4, '0'),
        v_company, messages[1 + i % array_length(messages, 1)]
      ) returning id into v_id;
    else
      select base_price, included_seats, per_seat_above, delivery_fee
        into v_base, v_seats, v_per, v_fee
        from public.pricing_rules where tier = v_tier;
      v_seat := greatest(0, v_head - v_seats) * v_per;
      if v_delivery <> 'in-person' then v_fee := 0; end if;

      insert into public.requests (
        created_at, updated_at, request_type, status, contact_name, contact_email, contact_phone,
        company_name, team, headcount, ai_comfort, hands_on_package_id, blockers, success_text,
        tried_text, delivery_id, recommended_package_id, package_id, base_price, seat_fee,
        delivery_fee, starting_total
      ) values (
        v_created, v_created, v_type, v_status, v_first || ' ' || v_last,
        lower(v_first) || '.' || lower(v_last) || '@' || v_domain,
        case when i % 3 = 0 then '403-' || lpad(((i * 137) % 900 + 100)::text, 3, '0') || '-' || lpad(((i * 523) % 9000 + 1000)::text, 4, '0') else null end,
        v_company, teams[1 + i % array_length(teams, 1)], v_head,
        ai_use[1 + i % 3], v_tier,
        array[blockers_pool[1 + i % array_length(blockers_pool, 1)]],
        successes[1 + i % array_length(successes, 1)],
        trieds[1 + i % array_length(trieds, 1)],
        v_delivery, v_rec, v_tier, v_base, v_seat, v_fee, v_base + v_seat + v_fee
      ) returning id into v_id;

      -- One to three problems, taken from the ones this package fixes.
      v_pain_ids := pains_by_tier -> v_tier;
      insert into public.request_pains (request_id, pain_id)
      select v_id, p
      from jsonb_array_elements_text(v_pain_ids) with ordinality as t(p, n)
      where n <= 1 + i % 3;

      -- Confirmed quotes usually picked up an add-on or two.
      if v_status = 'confirmed' then
        insert into public.applied_add_ons (request_id, add_on_id)
        select v_id, a.id from public.add_ons a
        where a.is_active and (a.included_in_package_id is null)
        order by a.sort_order
        limit 1 + i % 2;
      end if;
    end if;

    if v_status in ('contacted', 'confirmed') then
      insert into public.consultant_notes (request_id, notes)
      values (v_id, case v_status
        when 'contacted' then 'Left a voicemail and emailed times for a 20-minute call.'
        else 'Dates agreed with the client. Invoice raised and room booked.' end);
    end if;
  end loop;

  raise notice 'Inserted 52 demo requests.';
end $$;

commit;
