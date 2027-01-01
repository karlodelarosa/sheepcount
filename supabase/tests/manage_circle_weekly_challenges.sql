-- Run after 20270101010000_edit_circle_weekly_challenges.sql in a local test database.
-- Self-contained community-feed authorization, trigger, moderation, and
-- notification coverage. Every fixture and state change is rolled back.
BEGIN;

INSERT INTO auth.users(id,instance_id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at) VALUES
('41000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','feed-admin-a@example.test','',now(),'{}','{}',now(),now()),
('41000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','feed-leader-a@example.test','',now(),'{}','{}',now(),now()),
('41000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000000','authenticated','authenticated','feed-member-a@example.test','',now(),'{}','{}',now(),now()),
('42000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','feed-admin-b@example.test','',now(),'{}','{}',now(),now());

INSERT INTO public.organizations(id,name,slug,plan,status) VALUES
('41000000-0000-0000-0000-000000000010','Feed Test A','feed-test-a','pro','active'),
('42000000-0000-0000-0000-000000000010','Feed Test B','feed-test-b','pro','active');
INSERT INTO public.subscriptions(organization_id,plan,plan_key,status) VALUES
('41000000-0000-0000-0000-000000000010','pro','pro','active'),
('42000000-0000-0000-0000-000000000010','pro','pro','active');
INSERT INTO public.organization_members(user_id,organization_id,role,status) VALUES
('41000000-0000-0000-0000-000000000001','41000000-0000-0000-0000-000000000010','admin','active'),
('42000000-0000-0000-0000-000000000001','42000000-0000-0000-0000-000000000010','admin','active');

INSERT INTO public.people(id,organization_id,first_name,last_name,email,birthdate,status,membership_type,evangelism_stage) VALUES
('41000000-0000-0000-0000-000000000101','41000000-0000-0000-0000-000000000010','Feed','Leader','feed-leader-a@example.test','1990-01-01','Active','Member','Small Group'),
('41000000-0000-0000-0000-000000000102','41000000-0000-0000-0000-000000000010','Feed','Member','feed-member-a@example.test','1991-01-01','Active','Member','Small Group'),
('42000000-0000-0000-0000-000000000101','42000000-0000-0000-0000-000000000010','Other','Member','feed-admin-b@example.test','1992-01-01','Active','Member','Small Group');

INSERT INTO public.circle_user_links(organization_id,user_id,person_id,status) VALUES
('41000000-0000-0000-0000-000000000010','41000000-0000-0000-0000-000000000002','41000000-0000-0000-0000-000000000101','active'),
('41000000-0000-0000-0000-000000000010','41000000-0000-0000-0000-000000000003','41000000-0000-0000-0000-000000000102','active'),
('42000000-0000-0000-0000-000000000010','42000000-0000-0000-0000-000000000001','42000000-0000-0000-0000-000000000101','active');


CREATE FUNCTION pg_temp.challenge_payload() RETURNS JSONB LANGUAGE sql AS $$
  SELECT jsonb_build_object('title','Serve together','mission','Help a neighbor',
    'details',jsonb_build_array('Choose one act of kindness'), 'icebreaker','What did you learn?',
    'starts_at','2027-02-01T00:00:00+08:00','ends_at','2027-02-08T00:00:00+08:00',
    'requires_photo',false,'badge_key','gratitude','badge_title','Kind heart');
$$;

SELECT set_config('request.jwt.claim.sub','41000000-0000-0000-0000-000000000001',true);
SET LOCAL ROLE authenticated;
DO $$ DECLARE id UUID; payload JSONB;
BEGIN
  id := public.create_circle_weekly_challenge('41000000-0000-0000-0000-000000000010',pg_temp.challenge_payload());
  payload := public.get_managed_circle_weekly_challenges('41000000-0000-0000-0000-000000000010');
  IF NOT (payload->>'enabled')::boolean OR payload->'challenges'->0->>'id' <> id::text THEN
    RAISE EXCEPTION 'Published challenge did not persist and enable the shared schedule';
  END IF;
  IF payload->'challenges'->0->'details' <> pg_temp.challenge_payload()->'details'
    OR payload->'challenges'->0->>'badge_key' <> 'gratitude' THEN
    RAISE EXCEPTION 'Management read omitted editable fields';
  END IF;
  PERFORM public.update_circle_weekly_challenge('41000000-0000-0000-0000-000000000010', id,
    pg_temp.challenge_payload() || '{"title":"Edited mission"}'::jsonb);
  payload := public.get_managed_circle_weekly_challenges('41000000-0000-0000-0000-000000000010');
  IF payload->'challenges'->0->>'id' <> id::text OR payload->'challenges'->0->>'title' <> 'Edited mission'
    OR NOT (payload->'challenges'->0->>'published')::boolean THEN
    RAISE EXCEPTION 'Edit did not preserve identity and publication';
  END IF;
  BEGIN
    PERFORM public.update_circle_weekly_challenge('42000000-0000-0000-0000-000000000010', id, pg_temp.challenge_payload());
    RAISE EXCEPTION 'Cross-organization update succeeded';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    PERFORM public.update_circle_weekly_challenge('41000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000000', pg_temp.challenge_payload());
    RAISE EXCEPTION 'Update accepted missing challenge';
  EXCEPTION WHEN no_data_found THEN NULL; END;
  BEGIN
    PERFORM public.update_circle_weekly_challenge('41000000-0000-0000-0000-000000000010', id,
      pg_temp.challenge_payload() || '{"details":[""]}'::jsonb);
    RAISE EXCEPTION 'Edit accepted an empty mission step';
  EXCEPTION WHEN check_violation THEN NULL; END;
  -- Set up the collision explicitly; fresh organizations need no seeded weeks.
  PERFORM public.create_circle_weekly_challenge('41000000-0000-0000-0000-000000000010',
    pg_temp.challenge_payload() || '{"title":"Collision fixture","starts_at":"2027-02-08T00:00:00+08:00","ends_at":"2027-02-15T00:00:00+08:00"}'::jsonb);
  BEGIN
    PERFORM public.update_circle_weekly_challenge('41000000-0000-0000-0000-000000000010', id,
      pg_temp.challenge_payload() || '{"starts_at":"2027-02-08T00:00:00+08:00","ends_at":"2027-02-15T00:00:00+08:00"}'::jsonb);
    RAISE EXCEPTION 'Edit accepted duplicate Monday';
  EXCEPTION WHEN unique_violation THEN NULL; END;
  PERFORM public.set_circle_weekly_challenges_enabled('41000000-0000-0000-0000-000000000010', false);
  PERFORM public.update_circle_weekly_challenge('41000000-0000-0000-0000-000000000010', id, pg_temp.challenge_payload());
  payload := public.get_managed_circle_weekly_challenges('41000000-0000-0000-0000-000000000010');
  IF (payload->>'enabled')::boolean THEN
    RAISE EXCEPTION 'Editing enabled a disabled schedule';
  END IF;
  PERFORM public.set_circle_weekly_challenges_enabled('41000000-0000-0000-0000-000000000010', true);
  BEGIN
    PERFORM public.create_circle_weekly_challenge('42000000-0000-0000-0000-000000000010',pg_temp.challenge_payload());
    RAISE EXCEPTION 'Cross-organization create succeeded';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    PERFORM public.get_managed_circle_weekly_challenges('42000000-0000-0000-0000-000000000010');
    RAISE EXCEPTION 'Cross-organization management read succeeded';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    PERFORM public.create_circle_weekly_challenge('41000000-0000-0000-0000-000000000010',pg_temp.challenge_payload());
    RAISE EXCEPTION 'Duplicate Monday accepted';
  EXCEPTION WHEN unique_violation THEN NULL; END;
  BEGIN
    PERFORM public.create_circle_weekly_challenge('41000000-0000-0000-0000-000000000010',pg_temp.challenge_payload() || '{"details":[""]}'::jsonb);
    RAISE EXCEPTION 'Empty mission step accepted';
  EXCEPTION WHEN check_violation THEN NULL; END;
  BEGIN
    PERFORM public.create_circle_weekly_challenge('41000000-0000-0000-0000-000000000010',pg_temp.challenge_payload() || '{"starts_at":"2027-02-02T00:00:00+08:00","ends_at":"2027-02-09T00:00:00+08:00"}'::jsonb);
    RAISE EXCEPTION 'Non-Monday accepted';
  EXCEPTION WHEN check_violation THEN NULL; END;
END $$;
RESET ROLE;

-- A provisioned Circles member has no Ministry Lens membership row, and still
-- sees this exact challenge through the RPC already used by the member app.
SELECT set_config('request.jwt.claim.sub','41000000-0000-0000-0000-000000000003',true);
SET LOCAL ROLE authenticated;
DO $$ DECLARE payload JSONB;
BEGIN
  payload := public.get_circle_weekly_challenge_schedule('41000000-0000-0000-0000-000000000010');
  IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements(payload->'challenges') challenge WHERE challenge->>'title' = 'Serve together') THEN
    RAISE EXCEPTION 'The Circles member cannot see the Ministry Lens challenge';
  END IF;
  IF (SELECT count(*) FROM public.circle_weekly_challenges WHERE title='Serve together') <> 1 THEN
    RAISE EXCEPTION 'Direct table read and shared schedule disagree';
  END IF;
  BEGIN
    PERFORM public.get_circle_weekly_challenge_schedule('42000000-0000-0000-0000-000000000010');
    RAISE EXCEPTION 'Member read another organization schedule';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    PERFORM public.create_circle_weekly_challenge('41000000-0000-0000-0000-000000000010',pg_temp.challenge_payload());
    RAISE EXCEPTION 'Member created an organization challenge';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    PERFORM public.update_circle_weekly_challenge('41000000-0000-0000-0000-000000000010',
      (SELECT id FROM public.circle_weekly_challenges WHERE title='Serve together'), pg_temp.challenge_payload());
    RAISE EXCEPTION 'Member edited an organization challenge';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    INSERT INTO public.circle_weekly_challenges(organization_id,week,title,mission,details,icebreaker,starts_at,ends_at,badge_key,badge_title)
    VALUES ('41000000-0000-0000-0000-000000000010',99,'Bypass','Bypass','[]','Bypass','2027-03-01T00:00+08','2027-03-08T00:00+08','hello','Bypass');
    RAISE EXCEPTION 'Direct client insert bypassed admin RPC';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;

UPDATE public.circle_user_links SET status='inactive' WHERE user_id='41000000-0000-0000-0000-000000000003';
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  BEGIN
    PERFORM public.get_circle_weekly_challenge_schedule('41000000-0000-0000-0000-000000000010');
    RAISE EXCEPTION 'Disabled Circles account retained schedule access';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
ROLLBACK;
