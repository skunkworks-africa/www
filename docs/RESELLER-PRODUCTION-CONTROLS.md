# Reseller production controls

Status: implementation baseline; not a certification or compliance claim.

This matrix translates production expectations into owned, testable release gates. ISO certification depends on the organisation's complete management system, risk treatment, operating evidence and independent audit—not on application code or Azure resources alone.

| Framework area | Required control and evidence | Owner | State / release gate |
|---|---|---|---|
| ISO/IEC 27001:2022 | Approved scope, risk assessment and treatment plan; asset/data-flow inventory; least-privilege access review; vulnerability and dependency records; protected logs; incident runbook; supplier review; backup/restore test; secure deletion evidence | Information Security | Required before intake |
| ISO/IEC 27701 | Controller/processor roles; purpose and lawful-basis register; approved notice; data-subject request procedure; retention/deletion schedule; subprocessor and transfer register; privacy impact assessment | Privacy / Legal | Required before intake |
| ISO 22301 | Business impact analysis; approved RTO/RPO; regional and zone-resilience decision; backup and restore exercise; incident communications; disaster-recovery exercise | Service Owner | Required before production SLA |
| ISO 9001 | Named process owner; controlled onboarding SOP; acceptance criteria; approval records; nonconformity and corrective-action process; versioned evidence | Operations | Required before onboarding users |
| POPIA / PAIA | Responsible-party record, processing justification, operator agreements, security safeguards, rights and complaint handling, retention and PAIA/legal review | Information Officer / Legal | Legal approval required |
| Consumer and electronic transactions | Reseller terms, contracting authority, electronic records, communications and applicable CPA/ECTA review | Legal | Legal approval required |
| OWASP ASVS | Threat model; server-side validation; authentication and authorisation tests; secrets management; rate limits; dependency/container scanning; penetration test | Engineering / Security | High findings closed before intake |
| WCAG 2.2 AA | Keyboard, focus, labels, errors, contrast, zoom/reflow and assistive-technology checks | Product / QA | Audit required before public launch |

## Technical evidence already enabled

- Intake is fail-closed and defaults to disabled.
- Applicant identity is validated server-side and records are scoped to the authenticated tenant and subject.
- Customer profile responses exclude contact and document details.
- Workflow metadata prohibits automatic rejection, credit approval and reseller activation.
- Container ingress uses HTTPS, restrictive security headers, explicit CORS and rate limits.
- Runtime and registry access use managed identities; no registry password is configured.
- Evidence storage disables public blob access and shared-key access, with versioning, change feed and soft deletion.
- Deployment is manual, requires an exact commit SHA and explicit cost acknowledgement, and verifies closed intake after deployment.
- The production container uses a digest-pinned Node base image and the application image is deployed by ACR digest.

## Open production gates

1. Approve the final privacy notice, lawful bases, jurisdictions, retention schedule and application terms.
2. Configure and test the Africa-facing External ID journey and the Digital-hosted API trust boundary end to end.
3. Approve Dataverse environment, schema, roles, operator team and row-level access tests.
4. Approve paid Defender for Storage malware scanning and test the quarantine-to-evidence workflow.
5. Complete threat modelling, dependency/container scans, penetration testing and WCAG 2.2 AA review.
6. Approve monitoring, alert owners, incident response, RTO/RPO, backup restore and disaster-recovery evidence.
7. Complete supplier/subprocessor, cross-border transfer and information-officer/legal review.
8. Configure the custom domain and certificate, then perform production smoke and rollback tests.

No intake flag may be enabled until every applicable gate has an accountable owner, approved evidence and a recorded release decision.
