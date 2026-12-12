# Reseller Container App production target

Observed and validated on 2026-12-12. No resources in this plan have been created.

## Exact Azure scope

- Host tenant: Skunkworks Digital (`338a8916-80d9-467c-a94a-7f61d04ef7d5`)
- Subscription: Microsoft Azure Sponsorship 53e9 (`840b337e-4a5d-49d9-9739-b7055e1153e9`)
- Resource group: `rg-smc-reseller-prod`
- Region: South Africa North
- Public/business identity: Skunkworks Africa remains the applicant-facing identity boundary; its External ID trust must be configured and tested separately.

The resource group was empty at discovery. The current template creates a dedicated Container Apps environment, Basic ACR, Log Analytics workspace, two user-assigned managed identities, Hot LRS evidence storage, private evidence/quarantine containers, optional storage-account-scoped Defender for Storage and—only when an immutable image digest is provided—the Container App.

## Retail cost review

These are current Microsoft USD retail rates returned by the Azure Retail Prices API, before sponsorship credit, discount or tax. Actual billed cost can differ.

| Item | Current retail rate | Planning exposure |
|---|---:|---:|
| Container Apps environment management | USD 0.10/hour | about USD 73.00/month |
| ACR Basic registry | USD 0.1666/day | about USD 5.07/month |
| Defender for Storage Standard | USD 0.0134/hour | about USD 9.78/month |
| Defender on-upload malware scanning | USD 0.15/GB | capped at 10 GB/month by this deployment (USD 1.50 maximum scan volume charge) |
| Log Analytics ingestion | USD 3.36/GB | variable; workspace daily ingestion cap is 1 GB |
| Hot LRS blob storage | approximately USD 0.0219/GB-month | variable, plus operations |
| Container Apps consumption | USD 0.000024/vCPU-second; USD 0.000003/GiB-second; USD 0.40/million requests | variable after the subscription's shared free allocation; app scales to zero |

Estimated fixed baseline: about **USD 87.85/month**, plus storage, logs, scans, build and Container Apps usage. The malware scan cap brings the expected security baseline to about **USD 89.35/month before other variable usage**. The shared free Container Apps allocation may already be consumed by other applications in this subscription.

## Deployment safety

- The GitHub workflow requires an exact 40-character reviewed commit SHA, the typed value `APPROVED`, and approval through the protected `reseller-production` environment.
- The image is built in ACR and deployed by digest.
- The initial revision always deploys with `RESELLER_INTAKE_ENABLED=false`.
- The workflow verifies health and confirms that submission returns HTTP 503.
- Intake can only be enabled after every gate in `docs/RESELLER-PRODUCTION-CONTROLS.md` is approved and evidenced.

Run a read-only preview:

```powershell
az deployment group what-if `
  --subscription 840b337e-4a5d-49d9-9739-b7055e1153e9 `
  --resource-group rg-smc-reseller-prod `
  --template-file edge/reseller-container-app/infra/main.bicep `
  --parameters deployContainerApp=false enableDefenderForStorage=true malwareScanCapGbPerMonth=10
```
