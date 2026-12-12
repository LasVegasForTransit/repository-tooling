# Repository tooling 0.12.0

A shared change now reaches every repository without anyone merging by hand.

- `Standard update` checks every 15 minutes for a release the repository lacks and opens its update
  pull request then, instead of once a day. The daily run still refreshes open updates and closes
  superseded ones.
- Every update pull request from a vendored release merges itself once `Validate` passes, minor
  releases included. Only a repository's first adoption waits for a maintainer.
- `.github/workflows/merge-queue.yml` is the merge queue's `Validate`. When a queued pull request
  was already up to date with `main`, the merge group has the exact tree the pull request's own
  `Validate` passed on, so the queue passes at once instead of running CI again. When `main` moved
  or several pull requests share a group, it runs `ci.yml` in full. `ci.yml` drops its `merge_group`
  trigger and keeps `workflow_call`.

Copy `merge-queue.yml` and `standard-update.yml` from the example, and remove `merge_group:` from
`ci.yml`, by hand: a workflow's own token may not change workflow files, so the update pull request
names them and leaves them to you.

All shared package versions, example dependency pins, and contribution plugin references advance to
`0.12.0`.
