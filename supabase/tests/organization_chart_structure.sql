-- Run against a migrated local database. All fixtures are rolled back.
BEGIN;
CREATE TEMP TABLE chart_fixture AS SELECT gen_random_uuid() org_a, gen_random_uuid() org_b,
  gen_random_uuid() household_a, gen_random_uuid() household_b,
  gen_random_uuid() person_a, gen_random_uuid() person_b,
  gen_random_uuid() ministry_a, gen_random_uuid() ministry_b,
  gen_random_uuid() team_a, gen_random_uuid() team_b, gen_random_uuid() user_a;
INSERT INTO public.organizations(id, name, slug)
SELECT org_a, 'Chart A', 'chart-a-' || org_a FROM chart_fixture
UNION ALL SELECT org_b, 'Chart B', 'chart-b-' || org_b FROM chart_fixture;
INSERT INTO public.subscriptions(organization_id)
SELECT org_a FROM chart_fixture UNION ALL SELECT org_b FROM chart_fixture;
INSERT INTO public.households(id, organization_id, name)
SELECT household_a, org_a, 'Chart A' FROM chart_fixture
UNION ALL SELECT household_b, org_b, 'Chart B' FROM chart_fixture;
INSERT INTO public.people(id, organization_id, household_id, first_name, last_name, birthdate)
SELECT person_a, org_a, household_a, 'Chart', 'A', '2000-01-01'::date FROM chart_fixture
UNION ALL SELECT person_b, org_b, household_b, 'Chart', 'B', '2000-01-01'::date FROM chart_fixture;
INSERT INTO public.work_ministries(id, organization_id, name)
SELECT ministry_a, org_a, 'Chart A' FROM chart_fixture
UNION ALL SELECT ministry_b, org_b, 'Chart B' FROM chart_fixture;
INSERT INTO public.work_ministry_teams(id, work_ministry_id, name)
SELECT team_a, ministry_a, 'Chart A' FROM chart_fixture
UNION ALL SELECT team_b, ministry_b, 'Chart B' FROM chart_fixture;

CREATE FUNCTION pg_temp.box(id text, parent text DEFAULT NULL, source text DEFAULT 'heading', source_id text DEFAULT NULL)
RETURNS jsonb LANGUAGE SQL AS $$ SELECT jsonb_build_object(
 'id', id, 'parentId', parent, 'source', source, 'sourceId', source_id, 'label', id, 'sortOrder', 0) $$;

DO $$
DECLARE f record; invalid jsonb; source text; source_id text; accepted boolean;
BEGIN
  SELECT * INTO f FROM chart_fixture;
  INSERT INTO public.organization_chart_structures(organization_id, nodes)
  VALUES (f.org_a, jsonb_build_array(pg_temp.box('pastor', NULL, 'head_pastor'),
    pg_temp.box('secretary', 'pastor', 'position', 'Secretary'), pg_temp.box('finance'),
    pg_temp.box('treasurer', 'finance', 'position', 'Treasurer'),
    pg_temp.box('ministry', 'pastor', 'ministry', f.ministry_a::text),
    pg_temp.box('team', 'ministry', 'team', f.team_a::text),
    pg_temp.box('person', 'team', 'person', f.person_a::text)));
  IF (SELECT jsonb_array_length(nodes) FROM public.organization_chart_structures WHERE organization_id = f.org_a) <> 7 THEN
    RAISE EXCEPTION 'Chart did not round trip';
  END IF;

  FOR invalid IN SELECT value FROM jsonb_array_elements(jsonb_build_array(
    '{}'::jsonb, '[null]'::jsonb,
    jsonb_build_array(pg_temp.box('a', 'a')),
    jsonb_build_array(pg_temp.box('a', 'b'), pg_temp.box('b', 'a')),
    jsonb_build_array(pg_temp.box('a', 'missing')),
    jsonb_build_array(pg_temp.box('a'), pg_temp.box('a')),
    jsonb_build_array(pg_temp.box('a') || '{"sortOrder":-1}'::jsonb),
    jsonb_build_array(pg_temp.box('a') || '{"sortOrder":0.5}'::jsonb),
    jsonb_build_array(pg_temp.box('a') || '{"label":" "}'::jsonb),
    jsonb_build_array(pg_temp.box('a') || '{"source":"unknown"}'::jsonb),
    jsonb_build_array(pg_temp.box('a') - 'parentId'),
    jsonb_build_array(pg_temp.box('a') || '{"sourceId":"unexpected"}'::jsonb),
    (SELECT jsonb_agg(pg_temp.box(i::text)) FROM generate_series(1,201) i),
    (SELECT jsonb_agg(pg_temp.box(i::text, CASE WHEN i=1 THEN NULL ELSE (i-1)::text END)) FROM generate_series(1,31) i)
  )) LOOP
    accepted := false;
    BEGIN
      UPDATE public.organization_chart_structures SET nodes = invalid WHERE organization_id = f.org_a;
      accepted := true;
    EXCEPTION WHEN raise_exception THEN NULL;
    END;
    IF accepted THEN RAISE EXCEPTION 'An invalid chart was accepted: %', invalid; END IF;
  END LOOP;
  FOR source, source_id IN SELECT * FROM (VALUES
    ('ministry', f.ministry_b::text), ('team', f.team_b::text), ('person', f.person_b::text),
    ('position', 'Nonexistent role'), ('person', 'missing')) refs LOOP
    BEGIN
      UPDATE public.organization_chart_structures SET nodes = jsonb_build_array(pg_temp.box('foreign', NULL, source, source_id)) WHERE organization_id = f.org_a;
      RAISE EXCEPTION 'A foreign or missing source was accepted';
    EXCEPTION WHEN raise_exception THEN
      IF SQLERRM <> 'Choose a source in this organization' THEN RAISE; END IF;
    END;
  END LOOP;
END $$;

-- Match the existing organization's membership shape; no real user is changed.
INSERT INTO auth.users(id, email) SELECT user_a, 'chart-test-' || user_a || '@example.invalid' FROM chart_fixture;
INSERT INTO public.organization_members(organization_id, user_id, role, status)
SELECT org_a, user_a, 'admin', 'active' FROM chart_fixture;
INSERT INTO public.organization_chart_structures(organization_id, nodes) SELECT org_b, '[]' FROM chart_fixture;
SELECT set_config('request.jwt.claim.sub', user_a::text, true) FROM chart_fixture;
GRANT SELECT ON chart_fixture TO authenticated;
SET LOCAL ROLE authenticated;
DO $$
DECLARE f record; changed integer;
BEGIN
  SELECT * INTO f FROM chart_fixture;
  IF (SELECT count(*) FROM public.organization_chart_structures) <> 1 THEN
    RAISE EXCEPTION 'RLS exposed another organization chart';
  END IF;
  UPDATE public.organization_chart_structures SET nodes = '[]' WHERE organization_id = f.org_a;
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'A member could not update their chart'; END IF;
  UPDATE public.organization_chart_structures SET nodes = '[]' WHERE organization_id = f.org_b;
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 0 THEN RAISE EXCEPTION 'RLS allowed a foreign chart update'; END IF;
  BEGIN
    INSERT INTO public.organization_chart_structures(organization_id, nodes) VALUES(f.org_b, '[]');
    RAISE EXCEPTION 'RLS allowed a foreign chart insert';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;
ROLLBACK;
