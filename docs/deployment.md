# Cloudflare deployment

Run `npm run deploy` after unit tests, lint, and TypeScript checks pass.

The OpenNext build override is temporary: its two-year date check rejects Next.js 15 after October 21, 2026, but upstream extended Maintenance LTS through January 31, 2027: https://nextjs.org/support-policy. The app uses patched Next.js 15.5.31. Remove the override when OpenNext recognizes the extension or the app moves to Next.js 16, and upgrade before the extended support ends.

To roll back the worker, use `npx wrangler rollback` and select the previous deployment. Database migrations require separate review; rolling back the worker does not revert data.

## January 1, 2027 release checks

OpenNext Cloudflare is pinned to 1.20.2 for its encoded middleware/cache path
security fix while retaining Next.js 15 compatibility. Supabase Realtime,
Storybook, and Vitest Browser use the patched `ws` 8.23.4 range.
`npm audit --omit=dev --audit-level=high` reports no production findings.

The full development-tool audit still reports existing findings in the test,
build, and local emulator toolchain. Toolchain-wide upgrades are deferred from
this UI release because they require separate compatibility verification. Keep
development and test servers restricted to trusted local use; review these
findings by January 8, 2027. The adapter's encoded-path runtime finding is fixed
in this release.

The organization-chart schema, validation trigger, grants, and RLS policies were
already present on the target database. Its rollback-based SQL assertions passed
after adding subscription fixtures, and migration `20261230180000` was recorded
as applied without recreating the table or changing saved charts. Other
pre-existing remote-only migration entries were preserved.

Builds use Node.js 24 through `.node-version` in GitHub Actions and Workers
Builds. The PostCSS override repeats the declared dependency range explicitly
to avoid the older npm override-reference error. Clean installs use the
`packageManager` pin (`npm@11.19.0`) that generated the lockfile; GitHub Actions
selects the same version explicitly.

`keep_names` is disabled in Wrangler so bundling does not inject external
name-preservation helpers into next-themes’ serialized browser startup script.
Verify the live sign-in page has no JavaScript errors after deployment.

## Reward-shop release

The shared reward migrations and both application deployments are complete. The [reward-shop release record](circles-reward-shop.md#production-release-record) contains source revisions, live and rollback Worker versions, backup/restore evidence, and production verification results.

## January 2, 2027 Circles management layout release

Refreshed Accounts, Reward shop, and Personal rewards & milestones to match the
approved layouts. Accounts retain the existing search and access controls;
rewards retain catalog editing, handover, settings, and milestone behavior.
The rewards sidebar and shop tabs share the same selection. Narrow screens
stack the layout and keep wide tables inside horizontal scroll containers.

Release checks: 167 unit tests and 8 Circles Storybook browser tests pass;
changed-file ESLint, TypeScript, and responsive checks at 320, 768, 1024, and
1440 pixels pass. The production dependency audit reports zero vulnerabilities.
This layout update requires no additional database migrations. Earlier reward
migrations on the branch were already applied in the reward-shop release above.

The preceding SheepCount Worker version is
`4c0ffdae-5839-4e07-9f22-2647b848619b`. Use the documented Wrangler rollback
procedure to restore it if needed, preserving the shared database schema.

## January 2, 2027 People, Circles review and Outreach release

Adds 201 file, church work and visitor tracking in People, submission review for
Circles challenges, and the Outreach page.

Migrations `20270102010000` through `20270102040000` are already applied to the
production database. The membership migration moved 11 people from the Worker
journey stage to Discipleship because they did not have both qualifications.

Deployed in this order on January 2, 2027:

1. The Circles app (`d52d682`, Worker `c1dcbf92-2c4a-431d-9901-5bd5e572759f`)
   with its matching challenge-rejection change. An older Circles
   build labels a rejection notice as a like.
2. Ministry Lens (`7735bf2`, Worker `97b6e00b-9e0e-461d-af2f-6496102c167a`).

Verified live: Circles health, its sign-in page and the new notice code; the
Ministry Lens sign-in page, its scripts, route redirects and the Outreach script.
Signed-in pages on the live sites have not been checked. One script returned 404
for a few seconds during rollout and then recovered.

Both releases were then merged to `main`. Circles was released again (`d8871d3`)
with profile editing and settings in dialogs. Pushing Circles to `main` deploys it
automatically through Cloudflare Workers Builds; that build is live as Worker
`dfc1fc82-b905-4a11-8c3d-54e97d41aad9`. Pushing Ministry Lens to `main` also
deploys it automatically, so merge and verify Circles first when order matters.
Pushing `main` and a release branch at the same commit together produced only a
preview, so confirm the live version with `npx wrangler deployments status`.

Release checks: 204 unit tests, 169 Storybook browser tests, TypeScript,
changed-file ESLint and the production Next.js build pass. The production
dependency audit reports zero vulnerabilities. Circles passes 503
unit tests and 66 end-to-end tests (2 skipped).

The preceding SheepCount Worker version is
`1081135d-2f37-4274-b8ea-95f73f56333a`; for Circles it is
`53627da1-1ce6-4d22-a393-8c271f2eaa27`. Rolling back the Worker does not revert
the migrations or the stage changes.
