# Visitor tag

In People, open a person's details, choose Edit, check Visitor, and save.
The Visitor badge appears on their profile. Their membership stage, household,
attendance, and existing history are preserved.

Visitors are excluded from Growth Track's pipeline, journey counts, and outreach
queues. Their profile hides journey promotion and pastoral follow-up prompts.
Uncheck Visitor and save to restore normal journey eligibility; inactive, exited,
and deceased people remain excluded by the existing status rules.

Apply `supabase/migrations/20270102010000_people_visitor_tag.sql` before deploying
the application change. It adds `people.is_visitor` with a non-null default of
false, so existing profiles keep their current behavior. It uses the existing
organization-scoped People read and update permissions.
