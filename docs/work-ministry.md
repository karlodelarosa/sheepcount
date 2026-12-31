# Work Ministry setup

Create a ministry with its name and optional description. Creation opens the
detail page, where Teams and Roles provide the remaining setup. Settings edits
the ministry name and description, including those of seeded ministries.

- Members shows the overview, member assignment form, team filters, and searchable
  member lists. New assignments require a configured team and service role.
  Leadership labels are optional and default to Member. Existing assignments can
  be edited to move someone to another team or role.
- Teams supports names, descriptions, one optional head, and removal. Removing a
  team leaves its members in the ministry without a team.
- Roles supports quick creation, optional descriptions, and editing within each
  team. Renaming a role also renames its existing member assignment labels in the
  same database transaction. Assigned roles cannot be removed until reassigned.
- Ministry Head is a separate action. Ministry and team heads may be any person
  in the same organization; selecting a head does not create membership.

The detail page uses the global accent tokens set by the user's app Settings,
including active tabs, filters, primary buttons, icons, and decorative surfaces.
Stored ministry colors remain for compatibility and have no visual effect here.

## Leadership position choices

The Assign Administrative Position dialog keeps Head Pastor, Secretary, and
Treasurer first. All remaining choices use the current Work Ministry names in
their configured order. Add, rename, or remove ministries in Work Ministry to
change these choices. Blank names and duplicate titles are omitted.

Existing administrative appointments retain their saved titles. Selecting a
ministry title here creates an administrative appointment; ministry heads and
membership continue to be managed separately in Work Ministry.

## Database rollout

Apply `20261229010000_work_ministry_setup.sql` before deploying the updated app.
It adds nullable team heads and role descriptions, preserves existing members,
and backfills configured roles from existing team-assigned service-role text.
Existing unassigned memberships remain valid. Worker deployment retains its
ministry-only assignment option; selecting a team requires a configured role.
Existing organization RLS policies remain in force, with additional triggers
validating organization and team boundaries.

The migration does not assign team heads from legacy Team Lead labels: those
labels and explicit head selection are separate concepts.

## Verification

Run unit tests with `npx vitest run --config vitest.unit.config.ts`, type checking
with `npx tsc --noEmit --incremental false`, targeted ESLint, and `npm run build`.

For a migrated local database, run the transaction-based integration assertions:

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/work_ministry_setup.sql
```

The script rolls back its fixtures. It checks editing, head selection and
clearing, organization boundaries, configured roles, atomic role renaming,
duplicate and blank names, deletion behavior, and authenticated RLS access.

Browser checks should cover creation and redirect, draft retention after errors,
team and role editing, member reassignment, empty states, team filters, keyboard
navigation, narrow layouts, and changing the global accent in light/dark mode.
