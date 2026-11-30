# IBM intake readiness — 29 November 2026

**BLOCKED for collection/release. Local synthetic acceptance passed.**

Reconstructed from the previous implementation described in this conversation, against current main `e28cf10759ead28ef2f2dd54033d0dc2ec0277a7`. The earlier local-only commit and files were absent from the new workspace and the branch was absent from GitHub. This is a newly tested implementation, not a claim to have recovered the identical old commit.

43 tests passed, including seven preflight regression tests and an integrated signed-token/handler/storage test. Function entry syntax passed. The readiness JSON is an intentionally blocked offline example, not a live tenant audit. Synthetic acceptance records liveAcceptance: NOT_RUN.

Additional hardening: fixed Azure read projections, exclusion of shared gateway identity among all attached runtime identities, and atomic replacement of stale reports with a sanitised BLOCKED report after inspection failure.

Outstanding: verified tenant/subscription selectors; hosting, policy/identity and Dataverse evidence; online privacy and operational review; authorised live staging acceptance. Azure CLI and Dataverse access are unavailable here. Subscription references remain unresolved; no historical target is selected automatically.

No production configuration, backend runtime, public form or collection state changed. No cloud resources were created; no live submissions or external messages sent. See the preflight README for commands and evidence format.
