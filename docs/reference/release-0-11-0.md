# Repository tooling 0.11.0

Named staging stays behind Cloudflare Access, and CI maintains that protection itself. A repository
that can read the `CLOUDFLARE_ACCESS_API_TOKEN` secret (Access: Apps and Policies Edit, Access:
Service Tokens Edit) needs no hand-made Access application and stores no Access credentials. Each
staging, candidate and source run ensures the staging host's Access application admits service
tokens, mints a two-hour service token, uses it, and deletes it when the job ends. Without the
secret, runs use `CF_ACCESS_CLIENT_ID` and `CF_ACCESS_CLIENT_SECRET` as before.

The `previewProtection: "public"` option from 0.10.0 is removed; named staging can no longer opt out
of Access. Repositories that pin `release-publish.yml` or `release-source.yml` move both pins to the
commit the examples use.

All shared package versions, example dependency pins, and contribution plugin references advance to
`0.11.0`.
