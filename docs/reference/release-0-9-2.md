# Repository tooling 0.9.2

`Close replaced pull requests` runs again. GitHub now blocks `pull_request_target` on public
repositories by default, so every run ended in `startup_failure`. The reusable workflow and each
example's caller now run on `pull_request` `closed`, and fork pull requests, whose token is
read-only, are skipped. Repositories that copied the 0.9.0 caller change `pull_request_target` to
`pull_request` and move the pin to the one in the example.

Releases now ship themselves: merging a `chore(tooling): release v<version>` commit tags it, creates
the GitHub release, and publishes the packages.

All shared package versions, example dependency pins, and contribution plugin references advance to
`0.9.2`.
