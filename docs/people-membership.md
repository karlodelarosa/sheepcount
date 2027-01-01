# 201 file and church work — V1

Status: implemented. Migrations applied to the production database on January 2, 2027;
application deployment pending.

Membership and church work are separate, manually recorded facts. A confirmed
201 file means 16 Fundamentals and baptism were completed externally; neither
training completion nor ministry deployment automatically confirms a 201 file.

| Has 201 file | Working in church | Classification |
| ------------ | ----------------- | -------------- |
| No           | No                | Attender       |
| No           | Yes               | Volunteer      |
| Yes          | No                | Member         |
| Yes          | Yes               | Worker         |

## Acceptance criteria

- People creation and details expose separate 201 file and church work controls.
- Labels derive from the two fields; workers also count as members. Volunteers
  do not count as members and cannot receive a new member ID without a 201 file.
- Only a member working in church enters the Worker journey stage. Serving as a
  volunteer does not skip training or confirm membership. Removing either
  qualification leaves the Worker stage without deleting history.
- Existing Member and Worker records carry over as having a 201 file. Worker and
  Volunteer Worker records carry over as working. Volunteer records have no 201
  file. Existing permanent IDs and dates remain intact.
- Existing Prospect and For Evangelism records remain available for outreach.
- Visitor exclusions remain in effect.
- Ministry deployment records church work and derives Worker or Volunteer from
  the person's 201 file. It never grants membership.

## Compatibility and release

Add `has_201_file` and `is_working_in_church` to people. Keep `membership_type` as
an automatically synchronized projection for existing reports and integrations.
Apply the visitor migration followed by the membership migration before
application deployment. Existing RLS and organization-scoped updates apply.
No production deployment or external 201 verification is part of this change.

Verification covers all four combinations, partial updates, member counts and
filters, journey stage behavior, save mapping, and browser form interactions.

## Verification

Unit tests cover classification, partial flag changes, member counts and filters,
journey actions, creation, and persistence. Storybook browser tests cover changing
Volunteer to Worker, Worker to Member, Worker to Volunteer, Attender to Volunteer,
and preserving the visitor control. The dialog fits 320, 768, 1024, and 1440 pixel
viewports without horizontal overflow. Local PostgreSQL assertions cover flags,
legacy writes, permanent IDs, and deployment deriving classification without
confirming a 201 file. These SQL changes and fixtures were rolled back after the
checks. The production migration followed separately on January 2, 2027.
