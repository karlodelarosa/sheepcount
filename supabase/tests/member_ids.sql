-- Run against a migrated local database: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/member_ids.sql
-- All fixtures and edits are rolled back. No pgTAP extension is required.
BEGIN;

DO $$
DECLARE
  v_branch_a UUID := gen_random_uuid();
  v_branch_b UUID := gen_random_uuid();
  v_other UUID := gen_random_uuid();
  v_person UUID;
  v_id TEXT;
BEGIN
  INSERT INTO public.organizations (id, name, slug) VALUES
    (v_branch_a, 'Test branch A', 'member-id-a-' || v_branch_a),
    (v_branch_b, 'Test branch B', 'member-id-b-' || v_branch_b),
    (v_other, 'Other church', 'member-id-c-' || v_other);
  -- Without a plan, the people limit blocks adding anyone.
  INSERT INTO public.subscriptions (organization_id, plan, plan_key) VALUES
    (v_branch_a, 'pro', 'pro'), (v_branch_b, 'pro', 'pro'), (v_other, 'pro', 'pro')
  ON CONFLICT (organization_id) DO UPDATE SET plan_key = 'pro';
  INSERT INTO public.member_id_prefixes VALUES (v_branch_a, 'TESTX'), (v_branch_b, 'TESTX');

  INSERT INTO public.people (organization_id, first_name, last_name, membership_type, member_since)
  VALUES (v_branch_a, 'First', 'Member', 'Member', '2026-03-06') RETURNING member_id INTO v_id;
  ASSERT v_id = 'TESTX26001', 'first member: ' || v_id;

  INSERT INTO public.people (organization_id, first_name, last_name, membership_type, member_since)
  VALUES (v_branch_b, 'Second', 'Branch', 'Worker', '2026-01-01') RETURNING member_id INTO v_id;
  ASSERT v_id = 'TESTX26002', 'branches share one count: ' || v_id;

  INSERT INTO public.people (organization_id, first_name, last_name, membership_type, member_since)
  VALUES (v_branch_a, 'Older', 'Member', 'Volunteer Worker', '1998-05-01') RETURNING member_id INTO v_id;
  ASSERT v_id = 'TESTX98003', 'the count continues whatever the year: ' || v_id;

  INSERT INTO public.people (organization_id, first_name, last_name, membership_type, member_id)
  VALUES (v_branch_a, 'Regular', 'Attender', 'Attender', 'TESTX269999')
  RETURNING id, member_id INTO v_person, v_id;
  ASSERT v_id IS NULL, 'attenders have no ID, even when one is sent';

  UPDATE public.people SET membership_type = 'Member', member_since = '2026-07-01'
  WHERE id = v_person RETURNING member_id INTO v_id;
  ASSERT v_id = 'TESTX26004', 'becoming a member gives an ID: ' || v_id;

  UPDATE public.people SET member_id = 'HACK', membership_type = 'Attender', member_since = '2020-01-01'
  WHERE id = v_person RETURNING member_id INTO v_id;
  ASSERT v_id = 'TESTX26004', 'an ID never changes: ' || v_id;

  DELETE FROM public.people WHERE id = v_person;
  INSERT INTO public.people (organization_id, first_name, last_name, membership_type, member_since)
  VALUES (v_branch_b, 'Next', 'Member', 'Member', '2026-08-01') RETURNING member_id INTO v_id;
  ASSERT v_id = 'TESTX26005', 'deleted numbers are not reused: ' || v_id;

  -- Old records: added without a date, filled in later.
  INSERT INTO public.people (organization_id, first_name, last_name, membership_type)
  VALUES (v_branch_a, 'Old', 'Record', 'Member') RETURNING id, member_id INTO v_person, v_id;
  ASSERT v_id IS NULL, 'no date, no ID';
  UPDATE public.people SET phone = '1' WHERE id = v_person RETURNING member_id INTO v_id;
  ASSERT v_id IS NULL, 'still blank after another edit';
  UPDATE public.people SET member_since = '2104-01-01' WHERE id = v_person RETURNING member_id INTO v_id;
  ASSERT v_id IS NULL, 'a future date gives no ID';
  UPDATE public.people SET member_since = '2014-01-01' WHERE id = v_person RETURNING member_id INTO v_id;
  ASSERT v_id = 'TESTX14006', 'the date gives the year: ' || v_id;

  -- A member from before IDs existed, whose date is already recorded.
  ALTER TABLE public.people DISABLE TRIGGER assign_member_id_trigger;
  INSERT INTO public.people (organization_id, first_name, last_name, membership_type, member_since)
  VALUES (v_branch_a, 'Before', 'IDs', 'Member', '2015-05-05') RETURNING id INTO v_person;
  ALTER TABLE public.people ENABLE TRIGGER assign_member_id_trigger;
  UPDATE public.people SET phone = '1', membership_type = 'Worker', member_since = '2015-05-05'
  WHERE id = v_person RETURNING member_id INTO v_id;
  ASSERT v_id IS NULL, 'unrelated edits leave it blank';
  UPDATE public.people SET member_id = 'requested' WHERE id = v_person RETURNING member_id INTO v_id;
  ASSERT v_id = 'TESTX15007', 'asking for it creates it: ' || v_id;

  UPDATE public.member_id_counters SET last_number = 999
  WHERE prefix = 'TESTX';
  INSERT INTO public.people (organization_id, first_name, last_name, membership_type, member_since)
  VALUES (v_branch_a, 'Many', 'Members', 'Member', '2026-09-01') RETURNING member_id INTO v_id;
  ASSERT v_id = 'TESTX261000', 'numbering continues past 999: ' || v_id;

  INSERT INTO public.people (organization_id, first_name, last_name, membership_type, member_since)
  VALUES (v_other, 'Other', 'Church', 'Member', '2026-03-06') RETURNING member_id INTO v_id;
  ASSERT v_id IS NULL, 'churches without a prefix have no IDs';

  ASSERT NOT has_function_privilege('authenticated', 'public.generate_member_id(text, date)', 'EXECUTE'),
    'signed-in users cannot use up numbers';
  ASSERT NOT has_table_privilege('authenticated', 'public.member_id_prefixes', 'INSERT, UPDATE, SELECT'),
    'signed-in users cannot reach prefixes';
  ASSERT NOT has_table_privilege('authenticated', 'public.member_id_counters', 'INSERT, UPDATE, SELECT'),
    'signed-in users cannot reach counters';
END;
$$;

ROLLBACK;
