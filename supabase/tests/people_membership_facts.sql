-- Run on a migrated local database. Fixtures and edits are rolled back.
BEGIN;
DO $$
DECLARE
  org_id UUID := gen_random_uuid();
  person_id UUID;
  row_value public.people;
  saved_id TEXT;
  admin_id UUID := gen_random_uuid();
  course_id UUID;
  progress_id UUID;
  ministry_id UUID;
  candidate_id UUID;
  deployment public.worker_onboarding_candidates;
BEGIN
  INSERT INTO public.organizations(id,name,slug)
  VALUES(org_id,'Membership facts test','membership-facts-'||org_id);
  INSERT INTO public.subscriptions(organization_id,plan,plan_key)
  VALUES(org_id,'pro','pro') ON CONFLICT(organization_id) DO UPDATE SET plan_key='pro';
  INSERT INTO public.member_id_prefixes VALUES(org_id,'FACTS');

  INSERT INTO public.people(organization_id,first_name,last_name,has_201_file,is_working_in_church)
  VALUES(org_id,'Test','Attender',false,false) RETURNING * INTO row_value;
  person_id := row_value.id;
  ASSERT row_value.membership_type = 'Attender', 'neither fact means attender';

  UPDATE public.people SET is_working_in_church=true, member_since='2020-01-01', member_id='requested'
  WHERE id=person_id RETURNING * INTO row_value;
  ASSERT row_value.membership_type='Volunteer Worker' AND NOT row_value.has_201_file, 'work alone is volunteer';
  ASSERT row_value.member_id IS NULL, 'volunteer cannot receive member ID';
  ASSERT row_value.evangelism_stage<>'Worker', 'volunteer cannot enter Worker stage';

  UPDATE public.people SET has_201_file=true WHERE id=person_id RETURNING * INTO row_value;
  ASSERT row_value.membership_type='Worker' AND row_value.is_working_in_church, '201 keeps work and makes Worker';
  ASSERT row_value.evangelism_stage='Worker', 'both facts imply Worker stage';
  ASSERT row_value.member_id IS NOT NULL, 'confirmed member receives member ID';
  saved_id := row_value.member_id;

  UPDATE public.people SET is_working_in_church=false WHERE id=person_id RETURNING * INTO row_value;
  ASSERT row_value.membership_type='Member' AND row_value.has_201_file, 'stopping work retains membership';
  ASSERT row_value.evangelism_stage='Discipleship', 'stopping work leaves Worker stage';
  ASSERT row_value.member_id=saved_id, 'permanent member ID stays unchanged';

  UPDATE public.people SET has_201_file=false WHERE id=person_id RETURNING * INTO row_value;
  ASSERT row_value.membership_type='Attender', 'removing both facts returns to attender';
  ASSERT row_value.member_id=saved_id, 'historical ID preserved';
  UPDATE public.people SET membership_type='Worker' WHERE id=person_id RETURNING * INTO row_value;
  ASSERT row_value.has_201_file AND row_value.is_working_in_church, 'legacy classification writes synchronize facts';

  INSERT INTO public.people(organization_id,first_name,last_name,membership_type,has_201_file,is_working_in_church,member_since)
  VALUES(org_id,'Explicit','Volunteer','Worker',false,true,'2020-01-01') RETURNING * INTO row_value;
  ASSERT row_value.membership_type='Volunteer Worker' AND row_value.member_id IS NULL, 'explicit facts beat legacy classification on insert';

  INSERT INTO public.people(organization_id,first_name,last_name,membership_type)
  VALUES(org_id,'Outreach','Prospect','Prospect') RETURNING * INTO row_value;
  ASSERT row_value.membership_type='Prospect' AND row_value.is_prospect, 'outreach is preserved';

  INSERT INTO auth.users(id,email) VALUES(admin_id,admin_id||'@example.test');
  INSERT INTO public.organization_members(user_id,organization_id,role,status) VALUES(admin_id,org_id,'admin','active');
  PERFORM set_config('request.jwt.claim.sub',admin_id::text,true);
  INSERT INTO public.training_courses(organization_id,name,category,slug)
  VALUES(org_id,'Onboarding','Ministry','facts-test') RETURNING id INTO course_id;
  INSERT INTO public.work_ministries(organization_id,name) VALUES(org_id,'Test ministry') RETURNING id INTO ministry_id;

  -- Completed training and deployment must not confirm a 201 file.
  INSERT INTO public.people(organization_id,first_name,last_name,has_201_file,is_working_in_church)
  VALUES(org_id,'Training','Graduate',false,false) RETURNING id INTO person_id;
  INSERT INTO public.person_course_progress(course_id,person_id,status) VALUES(course_id,person_id,'completed') RETURNING id INTO progress_id;
  INSERT INTO public.worker_onboarding_candidates(organization_id,person_id,course_id,progress_id,target_ministry_id,status)
  VALUES(org_id,person_id,course_id,progress_id,ministry_id,'ready_for_deployment') RETURNING id INTO candidate_id;
  deployment := public.deploy_worker_onboarding_candidate(candidate_id,'Worker',ministry_id);
  SELECT * INTO row_value FROM public.people WHERE id=person_id;
  ASSERT NOT row_value.has_201_file AND row_value.is_working_in_church, 'deployment only records church work';
  ASSERT deployment.deployed_membership_type='Volunteer Worker' AND row_value.membership_type='Volunteer Worker', 'caller cannot grant Worker without 201';
  ASSERT row_value.evangelism_stage<>'Worker', 'training graduate without 201 stays out of Worker stage';

  INSERT INTO public.people(organization_id,first_name,last_name,has_201_file,is_working_in_church)
  VALUES(org_id,'Confirmed','Member',true,false) RETURNING id INTO person_id;
  INSERT INTO public.person_course_progress(course_id,person_id,status) VALUES(course_id,person_id,'completed') RETURNING id INTO progress_id;
  INSERT INTO public.worker_onboarding_candidates(organization_id,person_id,course_id,progress_id,target_ministry_id,status)
  VALUES(org_id,person_id,course_id,progress_id,ministry_id,'ready_for_deployment') RETURNING id INTO candidate_id;
  deployment := public.deploy_worker_onboarding_candidate(candidate_id,'Volunteer Worker',ministry_id);
  SELECT * INTO row_value FROM public.people WHERE id=person_id;
  ASSERT deployment.deployed_membership_type='Worker' AND row_value.membership_type='Worker', 'member deployment derives Worker even with stale caller classification';
  ASSERT row_value.has_201_file AND row_value.is_working_in_church, 'member deployment preserves 201 file';
END;
$$;
ROLLBACK;
