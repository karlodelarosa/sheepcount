# Organization structure editor — V1

## Objective and accepted scope

Let an organization arrange its leadership chart without changing the underlying
appointments, ministries, teams, or people. This implements the structure editor
accepted in chat: linked sources, editable reporting lines, sibling ordering,
and simple explanations beside each field. Drag-and-drop is deferred.

## Behavior

- Start with Head Pastor, Secretary, Treasurer, ministries, and their teams.
- Each box has a stable ID, optional title, source type and source record,
  nullable parent ID (Reports to), and integer display order.
- Sources: Head Pastor, administrative position, ministry head, team head,
  selected person, or a heading without a person. Resolve linked names and
  appointments from current organization data on every render.
- Edit in a local draft; preview changes immediately. Save persists the whole
  draft atomically for the current organization. Cancel discards changes.
- Add and remove boxes. Removing a box moves its children to its parent.
  Restoring the starting structure changes only the draft until Save.
- Prevent self-reporting, loops, missing parents, duplicate IDs, invalid sources,
  and oversized drafts. Limit the chart to 200 boxes and 30 levels.
- Field help opens on hover, focus, and tap. Controls work on narrow screens
  and with the keyboard; honor the app's existing colors and components.
- Keep the existing ministry summary and detailed directory below the chart.
- On load/save failure, show a readable error, retain drafts, and allow retry.
  A load failure must never let a default draft overwrite an unseen saved chart.

## Storage and trust boundaries

Add `organization_chart_structures` with one JSON array per organization.
Existing active organization members can read/write, matching leadership's
existing access policy. A database trigger validates the graph and verifies all
linked records belong to that organization. No elevated database function or
new dependency is required. Missing migration disables editing without breaking
the existing leadership screen. Apply the additive migration before rollout.

## Implementation order

1. Test and implement graph validation, defaults, and linked-source resolution
   in `lib/org-chart-structure.ts`.
2. Add migration, rollback-based SQL assertions, Supabase persistence, and a
   scoped loading/saving hook.
3. Add chart preview, draft editor, accessible help, and integrate the existing
   Organization Chart tab.
4. Verify unit tests, TypeScript, targeted lint, build, and browser interactions.

## Verification commands and conventions

Use existing TypeScript, React, Radix, and Tailwind conventions; camelCase in
application code and snake_case in SQL. Keep pure logic tests beside their
implementation; database assertions belong in `supabase/tests`.

```sh
npx vitest run --config vitest.unit.config.ts
npx tsc --noEmit --incremental false
npx eslint lib/org-chart-structure.ts lib/org-chart-structure.test.ts lib/supabase/org-chart-structure.ts lib/use-org-chart-structure.ts 'app/(protected)/leadership/_components/'*.tsx
npm run build
```

Browser verification covers sources, reparenting, order, tooltips, add/remove,
cancel, save failure, narrow layout, and chart connectors. SQL assertions cover
round-trip storage, malformed graphs, source ownership, and RLS. No existing
appointments or memberships are modified by editing the chart.

## Rollout and use

Apply `supabase/migrations/20261230180000_organization_chart_structures.sql`
through the normal database rollout. Then open Leadership → Organization Chart
→ Edit structure. Until the migration is applied, the ministry chart remains
readable and editing displays a database-update notice.

Run the database assertions against a migrated local database:

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/organization_chart_structure.sql
```

A saved custom chart includes only the boxes the user saved. New ministries or
teams can be added with Add box and a linked source; Use starting structure
rebuilds the draft from the current ministries and teams. A blank Box title
follows source renames; a filled Box title is an intentional display override.
Vacant positions remain visible. Deleted linked records show Source unavailable
and must be relinked or removed before saving again.

For an isolated UI preview, run `npm run storybook` and open
Leadership / Organization Structure. Its fictional fixtures never access the
organization database. The Editor, Save Failure, and Empty stories exercise
normal changes, retained drafts, and setup from scratch.

Verification performed: 142 unit tests, targeted ESLint, TypeScript, production
build, desktop and 320px/375px browser checks, tap and keyboard field help,
reparenting, cancel, draft retention after save failure, and parent removal.
The exact migration and SQL assertions also passed in an isolated PGlite
PostgreSQL harness with prerequisite tables and an authenticated role. This
does not replace applying and checking the migration on the target Supabase
database; that database has not been changed by this work.
