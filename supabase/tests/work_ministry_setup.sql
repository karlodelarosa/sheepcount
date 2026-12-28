-- Run against a migrated local database: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/work_ministry_setup.sql
-- All fixtures and edits are rolled back. No pgTAP extension is required.
BEGIN;

CREATE TEMP TABLE ministry_setup_fixture AS
SELECT gen_random_uuid() AS org_a, gen_random_uuid() AS org_b,
       gen_random_uuid() AS household_a, gen_random_uuid() AS household_b,
       gen_random_uuid() AS person_a, gen_random_uuid() AS person_b,
       gen_random_uuid() AS ministry_a, gen_random_uuid() AS ministry_b,
       gen_random_uuid() AS team_a, gen_random_uuid() AS team_b,
       gen_random_uuid() AS role_a, gen_random_uuid() AS role_b,
       gen_random_uuid() AS member_a, gen_random_uuid() AS member_b,
       gen_random_uuid() AS user_a;

INSERT INTO public.organizations (id, name, slug)
SELECT org_a, 'Ministry setup test A', 'ministry-test-' || org_a FROM ministry_setup_fixture
UNION ALL SELECT org_b, 'Ministry setup test B', 'ministry-test-' || org_b FROM ministry_setup_fixture;
INSERT INTO public.households (id, organization_id, name)
SELECT household_a, org_a, 'Test household A' FROM ministry_setup_fixture
UNION ALL SELECT household_b, org_b, 'Test household B' FROM ministry_setup_fixture;
INSERT INTO public.people (id, organization_id, household_id, first_name, last_name, birthdate)
SELECT person_a, org_a, household_a, 'Test', 'A', '2000-01-01'::date FROM ministry_setup_fixture
UNION ALL SELECT person_b, org_b, household_b, 'Test', 'B', '2000-01-01'::date FROM ministry_setup_fixture;
INSERT INTO public.work_ministries (id, organization_id, name)
SELECT ministry_a, org_a, 'Test Ministry' FROM ministry_setup_fixture
UNION ALL SELECT ministry_b, org_b, 'Test Ministry' FROM ministry_setup_fixture;
INSERT INTO public.work_ministry_teams (id, work_ministry_id, name)
SELECT team_a, ministry_a, 'Test Team' FROM ministry_setup_fixture
UNION ALL SELECT team_b, ministry_b, 'Test Team' FROM ministry_setup_fixture;
INSERT INTO public.work_ministry_team_roles (id, work_ministry_team_id, name)
SELECT role_a, team_a, 'Musician' FROM ministry_setup_fixture
UNION ALL SELECT role_b, team_b, 'Musician' FROM ministry_setup_fixture;
INSERT INTO public.work_ministry_members (id, work_ministry_id, person_id, team_id, service_role)
SELECT member_a, ministry_a, person_a, team_a, 'Musician' FROM ministry_setup_fixture
UNION ALL SELECT member_b, ministry_b, person_b, team_b, 'Musician' FROM ministry_setup_fixture;

DO $$
DECLARE f RECORD;
BEGIN
  SELECT * INTO f FROM ministry_setup_fixture;
  UPDATE public.work_ministries SET name = 'Edited Ministry', description = 'Edited description', head_person_id = f.person_a WHERE id = f.ministry_a;
  UPDATE public.work_ministry_teams SET name = 'Edited Team', description = 'Team description', head_person_id = f.person_a WHERE id = f.team_a;
  IF NOT EXISTS (SELECT 1 FROM public.work_ministry_teams WHERE id = f.team_a AND head_person_id = f.person_a AND description = 'Team description') THEN
    RAISE EXCEPTION 'Team details and head were not persisted';
  END IF;
  UPDATE public.work_ministry_teams SET head_person_id = NULL WHERE id = f.team_a;
  UPDATE public.work_ministries SET head_person_id = NULL WHERE id = f.ministry_a;
  IF EXISTS (SELECT 1 FROM public.work_ministries WHERE id = f.ministry_a AND head_person_id IS NOT NULL)
    OR EXISTS (SELECT 1 FROM public.work_ministry_teams WHERE id = f.team_a AND head_person_id IS NOT NULL) THEN
    RAISE EXCEPTION 'Heads were not cleared';
  END IF;
  BEGIN
    UPDATE public.work_ministry_teams SET head_person_id = f.person_b WHERE id = f.team_a;
    RAISE EXCEPTION 'Cross-organization team head was accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'The head must belong to the same organization' THEN RAISE; END IF;
  END;
  BEGIN
    UPDATE public.work_ministries SET head_person_id = f.person_b WHERE id = f.ministry_a;
    RAISE EXCEPTION 'Cross-organization ministry head was accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'The head must belong to the same organization' THEN RAISE; END IF;
  END;
  BEGIN
    UPDATE public.work_ministry_members SET team_id = f.team_b WHERE id = f.member_a;
    RAISE EXCEPTION 'Cross-ministry team was accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'The team must belong to the selected ministry' THEN RAISE; END IF;
  END;
  BEGIN
    UPDATE public.work_ministry_members SET person_id = f.person_b WHERE id = f.member_a;
    RAISE EXCEPTION 'Cross-organization member was accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'The person must belong to the ministry organization' THEN RAISE; END IF;
  END;
  BEGIN
    UPDATE public.work_ministry_members SET service_role = 'Unconfigured' WHERE id = f.member_a;
    RAISE EXCEPTION 'Unconfigured role was accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Choose a configured service role for the selected team' THEN RAISE; END IF;
  END;
  BEGIN
    DELETE FROM public.work_ministry_team_roles WHERE id = f.role_a;
    RAISE EXCEPTION 'Assigned role was removed';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'This role is assigned to members. Change their assignments before removing it' THEN RAISE; END IF;
  END;

  UPDATE public.work_ministry_team_roles SET name = 'Guitar', description = 'Acoustic and electric' WHERE id = f.role_a;
  IF NOT EXISTS (SELECT 1 FROM public.work_ministry_members WHERE id = f.member_a AND service_role = 'Guitar')
    OR NOT EXISTS (SELECT 1 FROM public.work_ministry_members WHERE id = f.member_b AND service_role = 'Musician') THEN
    RAISE EXCEPTION 'Role rename did not remain scoped to its own team';
  END IF;
  BEGIN
    INSERT INTO public.work_ministry_team_roles (work_ministry_team_id, name) VALUES (f.team_a, 'Guitar');
    RAISE EXCEPTION 'Duplicate role name was accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  BEGIN
    UPDATE public.work_ministry_team_roles SET name = ' ' WHERE id = f.role_a;
    RAISE EXCEPTION 'Blank role name was accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  -- Failed rename must leave both the role and its member assignment intact.
  IF NOT EXISTS (SELECT 1 FROM public.work_ministry_team_roles WHERE id = f.role_a AND name = 'Guitar')
    OR NOT EXISTS (SELECT 1 FROM public.work_ministry_members WHERE id = f.member_a AND service_role = 'Guitar') THEN
    RAISE EXCEPTION 'Failed rename changed an assignment';
  END IF;

  DELETE FROM public.work_ministry_teams WHERE id = f.team_a;
  IF NOT EXISTS (SELECT 1 FROM public.work_ministry_members WHERE id = f.member_a AND team_id IS NULL)
    OR EXISTS (SELECT 1 FROM public.work_ministry_team_roles WHERE id = f.role_a) THEN
    RAISE EXCEPTION 'Team deletion did not preserve unassigned membership';
  END IF;
  DELETE FROM public.work_ministries WHERE id = f.ministry_b;
  IF EXISTS (SELECT 1 FROM public.work_ministry_members WHERE id = f.member_b) THEN
    RAISE EXCEPTION 'Ministry deletion did not cascade';
  END IF;
  RAISE NOTICE 'PASS: details, heads, organization boundaries, role rename/delete, duplicate/blank names, and cascading deletion';
END;
$$;

-- Restore a foreign ministry so tenant isolation is tested against existing data.
INSERT INTO public.work_ministries (id, organization_id, name)
SELECT ministry_b, org_b, 'Foreign ministry' FROM ministry_setup_fixture;

-- Exercise the original RLS policies as an authenticated member of org A.
INSERT INTO auth.users (id) SELECT user_a FROM ministry_setup_fixture;
INSERT INTO public.organization_members (user_id, organization_id, role, status)
SELECT user_a, org_a, 'admin', 'active' FROM ministry_setup_fixture;
GRANT SELECT ON ministry_setup_fixture TO authenticated;
SELECT set_config('request.jwt.claim.sub', user_a::text, true) FROM ministry_setup_fixture;
SET LOCAL ROLE authenticated;
DO $$
DECLARE f RECORD;
BEGIN
  SELECT * INTO f FROM ministry_setup_fixture;
  IF NOT EXISTS (SELECT 1 FROM public.work_ministries WHERE id = f.ministry_a) THEN
    RAISE EXCEPTION 'Organization member cannot view their ministry';
  END IF;
  BEGIN
    INSERT INTO public.work_ministry_teams (work_ministry_id, name) VALUES (f.ministry_a, 'Authorized team');
  EXCEPTION WHEN OTHERS THEN
    RAISE EXCEPTION 'Organization member cannot create a team: %', SQLERRM;
  END;
  IF EXISTS (SELECT 1 FROM public.work_ministries WHERE id = f.ministry_b) THEN
    RAISE EXCEPTION 'Another organization was visible';
  END IF;
  BEGIN
    INSERT INTO public.work_ministry_teams (work_ministry_id, name) VALUES (f.ministry_b, 'Unauthorized team');
    RAISE EXCEPTION 'Cross-organization team creation was accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  INSERT INTO public.work_ministry_team_roles (work_ministry_team_id, name)
  SELECT id, 'Configured role' FROM public.work_ministry_teams
  WHERE work_ministry_id = f.ministry_a AND name = 'Authorized team';
  UPDATE public.work_ministry_members
  SET team_id = (SELECT id FROM public.work_ministry_teams WHERE work_ministry_id = f.ministry_a AND name = 'Authorized team'),
      service_role = 'Configured role'
  WHERE id = f.member_a;
  UPDATE public.work_ministry_team_roles SET name = 'Renamed as member'
  WHERE name = 'Configured role' AND work_ministry_team_id IN (
    SELECT id FROM public.work_ministry_teams WHERE work_ministry_id = f.ministry_a
  );
  IF NOT EXISTS (SELECT 1 FROM public.work_ministry_members WHERE id = f.member_a AND service_role = 'Renamed as member') THEN
    RAISE EXCEPTION 'Authorized role rename did not update assignments under RLS';
  END IF;
  RAISE NOTICE 'PASS: existing organization RLS permits authorized access and atomic role rename';
END;
$$;
RESET ROLE;
ROLLBACK;
