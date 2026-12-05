# Developer workflow

LVBT maintains one implementation of setup, validation, audits, contribution automation, and web
releases in repository-tooling. Repositories configure the shared tools and supply product checks;
they do not maintain alternative engines. Vendored snapshots are generated release artifacts.

## Local development

Run `pnpm bootstrap`, then `pnpm dev`. Local bootstrap enables Git hooks before checking tool
versions or installing dependencies, so a failed installation cannot leave commits and pushes
unchecked. It then creates missing environment files declared in `.lvbt/tooling.json` and preserves
existing values. `pnpm preflight` reports readiness without changing files and rejects an effective
Git configuration that disables the shared hooks, including a worktree override. Neither command
requires GitHub or Cloudflare authentication. Optional integration configuration is reported as a
warning; it does not prevent page development. Production checks use `--production` explicitly.

## Before starting a change

Fetch `main` and read the open pull requests and the pull requests merged in the last few weeks.
When the work is already on `main` or in an open pull request, stop and report it instead of redoing
it. Notes, threads and branches go stale; `main` and GitHub are the record.

To change an open pull request, push to its branch. When you cannot push to that branch, open the
replacement with `Replaces #N` in its body: the contribution helper closes #N with a link as soon as
the replacement exists, and the `Close replaced pull requests` workflow closes any that remain when
the replacement merges. On a repository that only allows rebase merges, update a branch by rebasing
it onto `main` and keep a linear series of logical commits; do not squash them into one.

## Validation and contribution

Run `pnpm check` before sharing changes. It includes standard integrity and repository contract
checks through `lvbt check`. Product-specific checks belong in the Turbo `validate` task. Work on a
branch, commit explicit paths, and open a pull request using the organization contribution helper.
Merge through the required Validate status and linear history. A new contract requirement warns in
0.7.x before enforcement in 0.8.0; migrations in this rollout resolve every warning.

## Audits

Run `pnpm run audit` for local audits, or select `links`, `lighthouse`, or `dependencies`.
Production measurements require `--target production`. Each audit reports pass, failure, or
execution error with its reproduction command and concrete findings. Configuration is version 1 in
`.lvbt/tooling.json`. Never route a local compiled-Worker check to public production as a fallback.

Trusted default-branch scheduled audits and their manual reruns maintain one bug per check and
target. Owned issues use visible audit-owned, audit:<check>, and target:<target> labels. Repeated
failures update the issue; verified recovery closes it; a regression reopens it. Execution errors,
skipped checks, missing artifacts, and stale runs cannot establish recovery. The contribution helper
previews every reconciliation action and verifies what GitHub stored.

## Web publication

Main builds update staging. `pnpm promote` selects and publishes the saved, reviewed artifact
without rebuilding. Shared release tools verify identity, hashes, preview protection, and product
browser acceptance, and retain publication receipts. Publishing commands check their credentials
when used. An uncertain publication must be reconciled before another dispatch. Production promotion
is an explicit operation. In a repository declaring a release profile, `lvbt deploy` rejects direct
publication before building or contacting the provider and directs contributors to staging and
`pnpm promote`. Its `--dry-run` option remains available for configuration validation. The common
[web-release setup guide](../how-to/set-up-a-web-release.md) covers account declarations, protected
staging and maintainer readiness; application guides add their own configuration.

## Ownership and extensions

`.lvbt/tooling.json` declares local environments, audit targets and tools, and release selection.
`platform.json` declares production resource and secret requirements. Secret values never belong in
these tracked files. Product behavior and budgets remain in application code and configuration.
Common tool adapters, diagnostics, state machines, and workflow execution belong in the shared
packages. Change the standard upstream; never edit its vendored tree by hand.
