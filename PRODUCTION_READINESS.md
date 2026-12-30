# Production readiness

| Gate | Status |
|---|---|
| Standalone candidate local verification | See [release evidence](RELEASE.md); private application untouched |
| Source-code licensing | Owner-approved [MIT License](LICENSE.txt) for original application source only |
| Public repository creation and push | Owner approved the [separate public source repository](https://github.com/shubhamshewalkar14-cpu/BIOVERSE) |
| Vercel preview | Held for separate approval; no hosted evidence yet |
| Production promotion | No-go before preview verification and explicit owner approval |
| Indexing | Noindex in the proposed configuration; no submissions |

## Included and excluded material

Review the [19-model inventory](public/model-sources.json), [2,214-object crosswalk](public/body-sources.json), [creator credits and modification notices](public/anatomy-credits.txt) and [software and font notices](public/third-party.txt) together. The candidate contains ten independent DBCLS-derived GLBs, two licensed package bodies and seven HRA organ GLBs. The boundary is byte-specific; Z-Anatomy exports and catalog, Allen-derived brain and private capture material are excluded. The MakeHuman source commit for the packaged female body was not independently reconstructed; the documented basis is the versioned package's express model grant, its pipeline and upstream notices. This review is not blanket legal clearance or an application software license.

## Static architecture and security

Browser application and hashed Vite chunks on one HTTPS origin. The built-in BioGuide answers from curated application data without a remote AI provider. Learning records and review progress use browser storage. No backend is configured; cloud sync and provider-generated answers are unavailable on the static edition. This is not an installable offline web application. Vercel is expected to terminate HTTPS and apply the checked-in headers; edge behavior and compression have not been measured.

Input and output checks enforce the exact asset set. Local release smoke checks validate served SHA-256 values, model media type, missing-file behavior and noindex/security headers. CSP restricts connections to the app origin. No API keys or environment files are necessary. For suspected vulnerability reports, prefer a private owner communication channel rather than posting exploit details or credentials in a public issue. No official response SLA is established.

The release targets WebGL2-capable hardware; real phones, hosted performance, accessibility beyond the documented automated checks and hosted acceptance remain unverified. See the [deployment guide](DEPLOYMENT_GUIDE.md) for gates, cost and rollback.
