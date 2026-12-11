# Repository tooling 0.10.0

Named staging can be public. A release config that sets `"previewProtection": "public"` deploys and
smoke-tests staging without a Cloudflare Access application or Access service credentials. CI deploy
tokens cannot manage Access, so before this a repository without a hand-made Access application
could never stage. Staging still deploys only to the declared preview origin and still serves
`noindex`; a foreign `workers.dev` origin is still rejected. Promotion reads a public staging
release marker anonymously. The default stays `"access"`.

All shared package versions, example dependency pins, and contribution plugin references advance to
`0.10.0`.
