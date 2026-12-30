BEGIN;
SET LOCAL lock_timeout = '5s';
CREATE TEMP TABLE challenge_release_check AS
SELECT o.id AS organization_id,
  (SELECT user_id FROM public.organization_members m WHERE m.organization_id=o.id AND m.role='admin' AND m.status='active' LIMIT 1) AS admin_id,
  ARRAY(SELECT DISTINCT user_id FROM public.circle_user_links l WHERE l.organization_id=o.id AND l.status='active' LIMIT 2) AS member_ids,
  NULL::uuid AS challenge_id
FROM public.organizations o
WHERE public.circle_org_enabled(o.id)
  AND EXISTS (SELECT 1 FROM public.organization_members m WHERE m.organization_id=o.id AND m.role='admin' AND m.status='active')
  AND (SELECT count(DISTINCT user_id) FROM public.circle_user_links l WHERE l.organization_id=o.id AND l.status='active') >= 2
LIMIT 1;
DO $$ BEGIN
  IF (SELECT count(*) FROM challenge_release_check) <> 1 THEN RAISE EXCEPTION 'Need an organization with an admin and two active Circles accounts'; END IF;
END $$;
GRANT SELECT, UPDATE ON challenge_release_check TO authenticated;
SELECT set_config('request.jwt.claim.sub',admin_id::text,true) FROM challenge_release_check;
SET LOCAL ROLE authenticated;
DO $$ DECLARE f record; start_time timestamptz; id uuid;
BEGIN
  SELECT * INTO f FROM challenge_release_check;
  start_time := (date_trunc('week',now() AT TIME ZONE 'Asia/Manila') + interval '3640 days') AT TIME ZONE 'Asia/Manila';
  id := public.create_circle_weekly_challenge(f.organization_id,jsonb_build_object(
    'title','Release verification (rolled back)', 'mission','Verify shared organization visibility',
    'details',jsonb_build_array('Check the shared schedule'), 'icebreaker','Was this mission visible?',
    'starts_at',start_time,'ends_at',start_time+interval '168 hours',
    'requires_photo',false,'badge_key','faith','badge_title','Verified'));
  UPDATE challenge_release_check SET challenge_id=id;
END $$;
RESET ROLE;
SET LOCAL ROLE authenticated;
DO $$ DECLARE f record; member_id uuid; payload jsonb; verified integer := 0;
BEGIN
  SELECT * INTO f FROM challenge_release_check;
  FOREACH member_id IN ARRAY f.member_ids LOOP
    PERFORM set_config('request.jwt.claim.sub',member_id::text,true);
    payload := public.get_circle_weekly_challenge_schedule(f.organization_id);
    IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements(payload->'challenges') challenge WHERE challenge->>'id'=f.challenge_id::text) THEN
      RAISE EXCEPTION 'Existing same-organization Circles account cannot see admin-created challenge';
    END IF;
    verified := verified + 1;
  END LOOP;
  IF verified <> 2 THEN RAISE EXCEPTION 'Expected two account checks'; END IF;
END $$;
RESET ROLE;
SELECT 'PASS' AS result, 2 AS existing_same_org_accounts_verified,
  'get_circle_weekly_challenge_schedule' AS member_app_rpc,
  'authenticated' AS tested_database_role,
  'Verification challenge and schedule enablement rolled back' AS cleanup;
ROLLBACK;
