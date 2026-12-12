targetScope = 'resourceGroup'

@description('Existing Container Apps environment resource ID, explicitly selected for this workload.')
param environmentId string
@description('Immutable image reference in an accessible Azure Container Registry, including @sha256 digest.')
param image string
@description('Registry server host name.')
param registryServer string
@description('Existing user-assigned identity with AcrPull permission.')
param pullIdentityId string
@description('User-assigned identity with permission to read both Key Vault secrets.')
param vaultIdentityId string
@description('Versioned or unversioned HTTPS Key Vault secret URI for the Forms intake key.')
param formsIntakeKeyVaultUri string
@description('Versioned or unversioned HTTPS Key Vault secret URI for Sites service access.')
param sitesAccessKeyVaultUri string
@description('HTTPS Key Vault secret URI for Turnstile. Required when public intake is enabled.')
param turnstileKeyVaultUri string = ''
param enablePublicIntake bool = false
@description('Pipe-separated form types explicitly enabled for public intake.')
param publicFormTypes string = ''
param tenantId string
param audience string
@description('Comma-separated Entra object IDs explicitly authorised to submit enquiries.')
param allowedUserIds string
@description('Canonical public HTTPS endpoint ending in /mcp.')
param mcpResourceUrl string
param location string = resourceGroup().location
param appName string = 'skunkworks-forms-mcp'

resource app 'Microsoft.App/containerApps@2025-01-01' = {
  name: appName
  location: location
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: {
      '${pullIdentityId}': {}
      '${vaultIdentityId}': {}
    }
  }
  properties: {
    environmentId: environmentId
    workloadProfileName: 'Consumption'
    configuration: {
      activeRevisionsMode: 'Single'
      ingress: {
        external: true
        allowInsecure: false
        targetPort: 3000
        transport: 'http'
        traffic: [ { latestRevision: true, weight: 100 } ]
      }
      registries: [ { server: registryServer, identity: pullIdentityId } ]
      secrets: concat([
        { name: 'forms-intake-key', keyVaultUrl: formsIntakeKeyVaultUri, identity: vaultIdentityId }
        { name: 'sites-access-token', keyVaultUrl: sitesAccessKeyVaultUri, identity: vaultIdentityId }
      ], enablePublicIntake ? [ { name: 'turnstile-key', keyVaultUrl: turnstileKeyVaultUri, identity: vaultIdentityId } ] : [])
    }
    template: {
      containers: [
        {
          name: 'forms-mcp'
          image: image
          resources: { cpu: json('0.25'), memory: '0.5Gi' }
          env: concat([
            { name: 'PORT', value: '3000' }
            { name: 'TRUST_AZURE_PROXY', value: 'true' }
            { name: 'ENTRA_TENANT_ID', value: tenantId }
            { name: 'ENTRA_AUDIENCE', value: audience }
            { name: 'ENTRA_ALLOWED_USER_IDS', value: allowedUserIds }
            { name: 'MCP_RESOURCE_URL', value: mcpResourceUrl }
            { name: 'FORMS_INTAKE_KEY', secretRef: 'forms-intake-key' }
            { name: 'SITES_ACCESS_TOKEN', secretRef: 'sites-access-token' }
            { name: 'PUBLIC_INTAKE_ENABLED', value: string(enablePublicIntake) }
            { name: 'PUBLIC_FORM_TYPES', value: publicFormTypes }
          ], enablePublicIntake ? [ { name: 'TURNSTILE_SECRET', secretRef: 'turnstile-key' } ] : [])
          probes: [
            { type: 'Liveness', httpGet: { path: '/health/live', port: 3000 }, initialDelaySeconds: 10, periodSeconds: 10 }
            { type: 'Readiness', httpGet: { path: '/health/ready', port: 3000 }, initialDelaySeconds: 5, periodSeconds: 10 }
          ]
        }
      ]
      scale: { minReplicas: 0, maxReplicas: 2 }
    }
  }
}

output hostname string = app.properties.configuration.ingress.fqdn
