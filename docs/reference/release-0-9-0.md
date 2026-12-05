# Repository tooling 0.9.0

A pull request that replaces another now closes it. When a pull request whose body says
`Replaces #N` or `Supersedes #N` merges, the new `Close replaced pull requests` reusable workflow
closes each named pull request that is still open, with a link. The contribution helper reads the
same phrases, lists them as `replaces` in its preview, and closes each open original as soon as the
replacement is created.

Each example adds `.github/workflows/close-replaced-pull-requests.yml`, which calls the reusable
workflow. A repository's own `Standard update` token may not add workflow files, so repositories
adopting `0.9.0` copy that file from the example by hand.

The developer workflow reference, the `github-contribution` skill and each example's `AGENTS.md` now
tell contributors and agents to fetch `main` and check open and recently merged pull requests before
starting a change, to push to an existing pull request's branch instead of replacing it, and to keep
a linear series of logical commits on rebase-only repositories. Repositories with their own
`AGENTS.md` should add the same section.

All shared package versions, example dependency pins, and contribution plugin references advance to
`0.9.0`.
