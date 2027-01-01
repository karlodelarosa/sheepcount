# Organization challenges

Organization administrators with active Circles access can publish a challenge
from **Manage Circles → Organization challenges → Create challenge**. The mission
is visible to active Circles accounts across all cell groups in that organization.

The form includes a title, mission, mission steps, gathering discussion question,
Monday start date, achievement title/icon, and an optional photo requirement.
Weeks run Monday midnight to the next Monday midnight in Asia/Manila. The database
assigns the next series number and prevents multiple challenges on the same Monday.

Publishing also enables the organization's challenge schedule, including any
existing published missions. Upcoming challenges can be previewed; submissions
open according to the existing Circles availability rules.

Both apps use `circle_weekly_challenges`, `circle_weekly_challenge_settings`, and
`get_circle_weekly_challenge_schedule`. There is no separate Ministry Lens store,
client-only schedule, or per-group duplication. The creation RPC validates the
current user's active organization admin role and Circles entitlement before
writing and enabling the schedule in one transaction. Members cannot write directly.

The Organization challenges tab provides status counts, title search, and time-range
filters alongside the challenge schedule. All challenges apply to every cell group.
Choose a challenge title or **⋯ → Edit challenge** to edit its saved fields.
Saving updates the existing challenge, preserving its ID, series week, publication
state, Bible reference, and the organization's schedule enablement.

## Reviewing submissions

Submissions count as soon as they are posted. Organization administrators can open
**Review submissions** on a released challenge to see each story and photo, reject
one with a reason (and an optional note), or undo a rejection.

Rejecting hides the post and removes the completion, so its badge, XP and circle
count go with it. The member is notified, sees the reason on the challenge page, and
can submit again. A redo sent after the week ends is marked late. Circle leaders
cannot reject, and un-hiding a rejected post through feed moderation is blocked.

Shop points are taken back only up to the member's current balance. An accepted redo
or an undo returns exactly the amount taken, never a second award. Redeemed items and
earned milestone rewards are untouched. Points held by an open shop request count as
spent: cancelling that request later refunds them, even after a rejection.

An undo is unavailable once the member has sent a new submission, deleted the post,
or removed a required photo. The review list shows the latest 200 submissions.

Release order: deploy the Circles app first (it tolerates the old schema), then apply
`20270102030000_circle_challenge_rejections.sql` once to the shared database, then
deploy Ministry Lens. An older Circles build would label a rejection notice as a like.
Test with `supabase/tests/circle_challenge_rejections.sql` on a migrated test database;
it rolls back its fixtures. Both files are mirrored in the Circles repository.

## Migrations

`20261219020000_weekly_challenge_schedule.sql` is copied unchanged from the Circles
repository to keep the shared schema and migration history aligned. On the shared
database where Circles has already applied it, it must remain recorded as applied;
do not rerun it. Fresh Ministry Lens databases need this migration before
`20261231010000_manage_circle_weekly_challenges.sql`.

`20270101010000_edit_circle_weekly_challenges.sql` must be applied before deploying
the editable challenge tab. It expands the admin-only management response with
editable fields and adds an admin-only update RPC scoped to the organization.

The management migration adds management RPCs and schedule access for active provisioned Circles
accounts, including accounts without a Ministry Lens organization membership.
No member-app change is needed: Circles loads the same schedule on page load,
window focus, and its existing minute refresh.

## Verification

Run `npx vitest run --config vitest.unit.config.ts` and `npx tsc --noEmit`.
Against a fully migrated local database, run
`psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/manage_circle_weekly_challenges.sql`.
The SQL test rolls back its fixtures and covers publication, member visibility,
organization isolation, admin-only creation, duplicate weeks, date/content
validation, direct-write denial, and disabled-account access.

## Release verification — December 31, 2026

- Shared production migration `20261231010000` applied and recorded.
- The migration plus authorization test passed on the shared database inside a
  transaction that rolled back its migration and fixtures before permanent application.
- After application, two existing active Circles accounts in the same organization
  both saw a newly created challenge through `get_circle_weekly_challenge_schedule`
  under the `authenticated` role. The temporary challenge and schedule enablement
  were rolled back. See `supabase/tests/verify_existing_circle_challenge_visibility.sql`.
- Clean release worktree: 136 unit tests, scoped ESLint, and TypeScript passed.
- Dependency audit: existing high advisory GHSA-37g9-w4hg-h9qr affects `ws`.
  This application does not open Supabase Realtime channels or expose a Node WebSocket
  server in its Cloudflare deployment, so the affected pong handler is not reachable
  in this feature. Defer the unrelated dependency upgrade; review by January 7, 2027.

Rollback the application using the preceding Cloudflare Worker version
`82710f4d-b392-495f-8a25-efffbaa09ffa`. Keep the additive database migration and any
created challenges; an application rollback does not require deleting shared data.

## Editable challenge rollout verification

On January 1, 2027, the target database already contained the migration's exact
management and update function bodies and the intended execution grants. The
rollback-based SQL suite passed against that database, and version
`20270101010000` was recorded as applied without recreating the functions.
Assertions cover editing, unchanged identity and publication, disabled schedules,
duplicate weeks, missing challenges, malformed steps, and organization/admin
access boundaries. Test challenge weeks are created explicitly; the suite does
not depend on seeded missions or disable the people-limit trigger.
