-- Run on a migrated local database. Fixtures and edits are rolled back.
BEGIN;
SELECT set_config('outreach.org', gen_random_uuid()::text, true),
  set_config('outreach.other_org', gen_random_uuid()::text, true),
  set_config('outreach.admin', gen_random_uuid()::text, true),
  set_config('outreach.member', gen_random_uuid()::text, true),
  set_config('outreach.outsider', gen_random_uuid()::text, true);

INSERT INTO auth.users(id,email) SELECT id, id||'@example.test' FROM unnest(ARRAY[
  current_setting('outreach.admin')::uuid, current_setting('outreach.member')::uuid,
  current_setting('outreach.outsider')::uuid]) id;
INSERT INTO public.organizations(id,name,slug)
SELECT id::uuid,'Outreach test','outreach-'||id FROM unnest(ARRAY[
  current_setting('outreach.org'), current_setting('outreach.other_org')]) id;
INSERT INTO public.subscriptions(organization_id,plan,plan_key)
SELECT id::uuid,'pro','pro' FROM unnest(ARRAY[
  current_setting('outreach.org'), current_setting('outreach.other_org')]) id
ON CONFLICT(organization_id) DO UPDATE SET plan_key='pro';
INSERT INTO public.organization_members(user_id,organization_id,role,status) VALUES
  (current_setting('outreach.admin')::uuid,current_setting('outreach.org')::uuid,'admin','active'),
  (current_setting('outreach.member')::uuid,current_setting('outreach.org')::uuid,'member','active'),
  (current_setting('outreach.outsider')::uuid,current_setting('outreach.other_org')::uuid,'admin','active');

SET LOCAL ROLE authenticated;
DO $$
DECLARE
  org UUID := current_setting('outreach.org')::uuid;
  other_org UUID := current_setting('outreach.other_org')::uuid;
  campaign UUID; juan UUID; mother UUID; maria UUID; person UUID; foreign_person UUID;
  result JSONB; failed BOOLEAN;
BEGIN
  ASSERT public.outreach_phone_key('0917 123 4567') = public.outreach_phone_key('+63 (917) 123-4567'), 'local and +63 numbers match';
  ASSERT public.outreach_phone_key('917-123-4567') = '639171234567', 'number without a leading zero';
  ASSERT public.outreach_phone_key('n/a') IS NULL, 'no digits means no key';
  ASSERT public.outreach_social_key('https://www.facebook.com/Juan.DC/?ref=1') = public.outreach_social_key('@juan.dc'), 'profile link and handle match';
  ASSERT public.outreach_social_key('facebook.com/profile.php?id=1') <> public.outreach_social_key('facebook.com/profile.php?id=2'), 'numbered profiles stay apart';

  -- Another organization's data, used for isolation checks.
  PERFORM set_config('request.jwt.claim.sub', current_setting('outreach.outsider'), true);
  INSERT INTO public.people(organization_id,first_name,last_name) VALUES(other_org,'Foreign','Person') RETURNING id INTO foreign_person;
  result := public.record_outreach_encounter(other_org, p_first_name=>'Juan', p_last_name=>'Dela Cruz', p_phone=>'09171234567');
  ASSERT result->>'status'='saved', 'other organization saves its own Juan';

  PERFORM set_config('request.jwt.claim.sub', current_setting('outreach.admin'), true);
  INSERT INTO public.outreach_campaigns(organization_id,name,target_count) VALUES(org,'Campus',200) RETURNING id INTO campaign;

  PERFORM set_config('request.jwt.claim.sub', current_setting('outreach.member'), true);
  ASSERT (SELECT count(*) FROM public.outreach_contacts)=0, 'other organizations are hidden';
  result := public.record_outreach_encounter(org, p_first_name=>'Juan', p_last_name=>'Dela Cruz', p_phone=>'0917 123 4567', p_place=>'UP Diliman', p_campaign_id=>campaign);
  ASSERT result->>'status'='saved', 'first meeting saves without matching another organization';
  juan := (result->>'contact_id')::uuid;

  result := public.record_outreach_encounter(org, p_first_name=>'Johnny', p_phone=>'+639171234567');
  ASSERT result->>'status'='duplicate' AND result#>>'{matches,0,contact_id}'=juan::text AND result#>'{matches,0,reasons}'='["phone"]', 'same phone is flagged';
  result := public.record_outreach_encounter(org, p_first_name=>' juan ', p_last_name=>'dela  cruz');
  ASSERT result#>'{matches,0,reasons}'='["name"]', 'same name is flagged ignoring case and spaces';
  result := public.record_outreach_encounter(org, p_first_name=>'Juan', p_place=>'up diliman');
  ASSERT result->>'status'='duplicate', 'first name at the same place is flagged';
  ASSERT (SELECT count(*) FROM public.outreach_encounters)=1, 'flagged entries save nothing';

  result := public.record_outreach_encounter(org, p_contact_id=>juan, p_phone=>'999999999', p_email=>'juan@example.test', p_wants_follow_up=>true, p_campaign_id=>campaign);
  ASSERT (SELECT phone='0917 123 4567' AND email='juan@example.test' AND wants_follow_up FROM public.outreach_contacts WHERE id=juan), 'second meeting fills blanks only';
  ASSERT (SELECT count(*)=2 AND count(DISTINCT contact_id)=1 FROM public.outreach_encounters), 'two meetings, one person';

  result := public.record_outreach_encounter(org, p_first_name=>'Ana', p_phone=>'09171234567', p_allow_duplicate=>true);
  ASSERT result->>'status'='saved', 'a relative can share a phone';
  mother := (result->>'contact_id')::uuid;
  result := public.record_outreach_encounter(org, p_first_name=>'Maria', p_last_name=>'Santos');
  maria := (result->>'contact_id')::uuid;

  failed := false;
  BEGIN PERFORM public.record_outreach_encounter(org, p_contact_id=>juan, p_met_on=>CURRENT_DATE+5);
  EXCEPTION WHEN raise_exception THEN failed := true; END;
  ASSERT failed, 'future meetings are rejected';
  failed := false;
  BEGIN PERFORM public.record_outreach_encounter(other_org, p_first_name=>'Intruder');
  EXCEPTION WHEN raise_exception THEN failed := true; END;
  ASSERT failed, 'cannot save into another organization';
  failed := false;
  BEGIN PERFORM public.record_outreach_encounter(org, p_first_name=>'Linked', p_person_id=>foreign_person);
  EXCEPTION WHEN insufficient_privilege THEN failed := true; END;
  ASSERT failed, 'cannot link another organization''s person';
  failed := false;
  BEGIN INSERT INTO public.outreach_campaigns(organization_id,name,target_count) VALUES(org,'Nope',1);
  EXCEPTION WHEN insufficient_privilege THEN failed := true; END;
  ASSERT failed, 'members cannot create campaigns';
  DELETE FROM public.outreach_contacts WHERE id=maria;
  ASSERT EXISTS(SELECT 1 FROM public.outreach_contacts WHERE id=maria), 'members cannot delete contacts';
  failed := false;
  BEGIN PERFORM public.merge_outreach_contacts(juan, mother);
  EXCEPTION WHEN raise_exception THEN failed := true; END;
  ASSERT failed, 'members cannot merge';

  -- Moving to People
  failed := false;
  BEGIN PERFORM public.move_outreach_contact_to_people(mother);
  EXCEPTION WHEN raise_exception THEN failed := true; END;
  ASSERT failed, 'a last name is needed for People';
  INSERT INTO public.people(organization_id,first_name,last_name) VALUES(org,'Maria','Santos') RETURNING id INTO person;
  result := public.move_outreach_contact_to_people(maria);
  ASSERT result->>'status'='duplicate' AND result#>>'{matches,0,person_id}'=person::text, 'existing profile is offered';
  result := public.move_outreach_contact_to_people(maria, person);
  ASSERT (SELECT person_id=person FROM public.outreach_contacts WHERE id=maria), 'linked to the existing profile';
  result := public.record_outreach_encounter(org, p_person_id=>person, p_first_name=>'Maria');
  ASSERT (result->>'contact_id')::uuid=maria, 'choosing a person reuses their contact';
  result := public.move_outreach_contact_to_people(juan);
  ASSERT (SELECT is_prospect AND membership_type='Prospect' FROM public.people WHERE id=(result->>'person_id')::uuid), 'a new profile is a Prospect';

  PERFORM set_config('request.jwt.claim.sub', current_setting('outreach.admin'), true);
  PERFORM public.merge_outreach_contacts(mother, juan);
  ASSERT NOT EXISTS(SELECT 1 FROM public.outreach_contacts WHERE id=juan), 'merged contact is removed';
  ASSERT (SELECT count(*)=3 FROM public.outreach_encounters WHERE contact_id=mother), 'merge keeps every meeting';
  ASSERT (SELECT person_id IS NOT NULL AND last_name='Dela Cruz' FROM public.outreach_contacts WHERE id=mother), 'merge keeps the profile link and fills blanks';
  DELETE FROM public.outreach_campaigns WHERE id=campaign;
  ASSERT (SELECT count(*)=3 FROM public.outreach_encounters WHERE contact_id=mother), 'deleting a campaign keeps meetings';
END;
$$;
RESET ROLE;
SET LOCAL ROLE anon;
DO $$
DECLARE failed BOOLEAN := false;
BEGIN
  BEGIN PERFORM 1 FROM public.outreach_contacts; EXCEPTION WHEN insufficient_privilege THEN failed := true; END;
  ASSERT failed, 'anonymous visitors cannot read contacts';
END;
$$;
ROLLBACK;
