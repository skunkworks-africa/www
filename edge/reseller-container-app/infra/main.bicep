targetScope = 'resourceGroup'

param location string = resourceGroup().location
param appName string = 'smc-reseller-prod-za'
param environmentName string = '${appName}-env'
param registryName string = take('smc${uniqueString(subscription().id, resourceGroup().id, appName)}acr', 50)
@description('Immutable ACR image reference ending in @sha256:<digest>. Required only when deployContainerApp is true.')
param containerImage string = ''
param deployContainerApp bool = false
param intakeEnabled bool = false
param privacyVersion string = 'draft-2026-12-12'
param allowedOrigins array = [
  'https://skunkworks.africa'
  'https://www.skunkworks.africa'
]
param applicantTenantId string = ''
param applicantClientId string = ''
param applicantAudience string = ''
param applicantIssuer string = ''
param applicantJwksUrl string = ''
param dataverseUrl string = ''
param operatorTeamId string = ''
@description('Paid, per-storage-account Defender plan. Keep false until the explicit cost and security approval is recorded.')
param enableDefenderForStorage bool = false
@minValue(1)
@maxValue(100)
param malwareScanCapGbPerMonth int = 10
@minValue(0)
@maxValue(2)
param minReplicas int = 0
@minValue(1)
@maxValue(5)
param maxReplicas int = 2

var commonTags = {
  Application: 'Skunkworks Reseller Platform'
  Environment: 'Production'
  Owner: 'Skunkworks Africa'
  DataClassification: 'Confidential'
  ManagedBy: 'Bicep'
  CostCentre: 'Reseller'
}

resource runtimeIdentity 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: '${appName}-runtime'
  location: location
  tags: commonTags
}

resource imagePullIdentity 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: '${appName}-image-pull'
  location: location
  tags: commonTags
}

resource logs 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: '${appName}-logs'
  location: location
  tags: commonTags
  properties: {
    sku: { name: 'PerGB2018' }
    retentionInDays: 30
    workspaceCapping: { dailyQuotaGb: 1 }
    publicNetworkAccessForIngestion: 'Enabled'
    publicNetworkAccessForQuery: 'Enabled'
  }
}

resource registry 'Microsoft.ContainerRegistry/registries@2023-07-01' = {
  name: registryName
  location: location
  tags: commonTags
  sku: { name: 'Basic' }
  properties: {
    adminUserEnabled: false
    dataEndpointEnabled: false
    networkRuleBypassOptions: 'AzureServices'
    policies: {
      exportPolicy: { status: 'disabled' }
      quarantinePolicy: { status: 'disabled' }
      retentionPolicy: { days: 7, status: 'disabled' }
      trustPolicy: { type: 'Notary', status: 'disabled' }
    }
  }
}

resource acrPull 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(registry.id, imagePullIdentity.id, 'acrpull')
  scope: registry
  properties: {
    principalId: imagePullIdentity.properties.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '7f951dda-4ed3-4680-a7ca-43fe172d538d')
  }
}

resource evidenceStorage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: take('st${uniqueString(subscription().id, resourceGroup().id, appName)}', 24)
  location: location
  tags: commonTags
  sku: { name: 'Standard_LRS' }
  kind: 'StorageV2'
  properties: {
    accessTier: 'Hot'
    allowBlobPublicAccess: false
    allowCrossTenantReplication: false
    allowSharedKeyAccess: false
    defaultToOAuthAuthentication: true
    minimumTlsVersion: 'TLS1_2'
    publicNetworkAccess: 'Enabled'
    supportsHttpsTrafficOnly: true
    encryption: {
      keySource: 'Microsoft.Storage'
      requireInfrastructureEncryption: true
      services: { blob: { enabled: true, keyType: 'Account' } }
    }
  }
}

resource blobService 'Microsoft.Storage/storageAccounts/blobServices@2023-05-01' = {
  parent: evidenceStorage
  name: 'default'
  properties: {
    changeFeed: { enabled: true, retentionInDays: 7 }
    deleteRetentionPolicy: { enabled: true, days: 14, allowPermanentDelete: false }
    isVersioningEnabled: true
    restorePolicy: { enabled: true, days: 7 }
  }
}

resource quarantine 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01' = {
  parent: blobService
  name: 'quarantine'
  properties: { publicAccess: 'None' }
}

resource evidence 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01' = {
  parent: blobService
  name: 'evidence'
  properties: { publicAccess: 'None' }
}

resource defenderForStorage 'Microsoft.Security/defenderForStorageSettings@2025-06-01' = if (enableDefenderForStorage) {
  name: 'current'
  scope: evidenceStorage
  properties: {
    isEnabled: true
    overrideSubscriptionLevelSettings: true
    malwareScanning: {
      blobScanResultsOptions: 'BlobIndexTags'
      onUpload: {
        isEnabled: true
        capGBPerMonth: malwareScanCapGbPerMonth
      }
    }
    sensitiveDataDiscovery: { isEnabled: true }
  }
}

resource environment 'Microsoft.App/managedEnvironments@2025-01-01' = {
  name: environmentName
  location: location
  tags: commonTags
  properties: {
    appLogsConfiguration: {
      destination: 'log-analytics'
      logAnalyticsConfiguration: {
        customerId: logs.properties.customerId
        sharedKey: logs.listKeys().primarySharedKey
      }
    }
    peerAuthentication: { mtls: { enabled: true } }
    workloadProfiles: [
      { name: 'Consumption', workloadProfileType: 'Consumption' }
    ]
  }
}

resource app 'Microsoft.App/containerApps@2025-01-01' = if (deployContainerApp) {
  name: appName
  location: location
  tags: commonTags
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: {
      '${runtimeIdentity.id}': {}
      '${imagePullIdentity.id}': {}
    }
  }
  properties: {
    environmentId: environment.id
    workloadProfileName: 'Consumption'
    configuration: {
      activeRevisionsMode: 'Single'
      ingress: {
        allowInsecure: false
        external: true
        targetPort: 3000
        transport: 'http'
        traffic: [ { latestRevision: true, weight: 100 } ]
      }
      registries: [
        { server: registry.properties.loginServer, identity: imagePullIdentity.id }
      ]
    }
    template: {
      containers: [
        {
          name: 'reseller-api'
          image: containerImage
          resources: { cpu: json('0.25'), memory: '0.5Gi' }
          env: [
            { name: 'PORT', value: '3000' }
            { name: 'NODE_ENV', value: 'production' }
            { name: 'RESELLER_INTAKE_ENABLED', value: string(intakeEnabled) }
            { name: 'RESELLER_PRIVACY_VERSION', value: privacyVersion }
            { name: 'RESELLER_ALLOWED_ORIGINS', value: join(allowedOrigins, ',') }
            { name: 'RESELLER_RATE_LIMIT_PER_MINUTE', value: '60' }
            { name: 'RESELLER_APPLICANT_TENANT_ID', value: applicantTenantId }
            { name: 'RESELLER_APPLICANT_CLIENT_ID', value: applicantClientId }
            { name: 'RESELLER_APPLICANT_AUDIENCE', value: applicantAudience }
            { name: 'RESELLER_APPLICANT_ISSUER', value: applicantIssuer }
            { name: 'RESELLER_APPLICANT_JWKS_URL', value: applicantJwksUrl }
            { name: 'RESELLER_MANAGED_IDENTITY_CLIENT_ID', value: runtimeIdentity.properties.clientId }
            { name: 'RESELLER_DATAVERSE_URL', value: dataverseUrl }
            { name: 'RESELLER_OPERATOR_TEAM_ID', value: operatorTeamId }
          ]
          probes: [
            { type: 'Startup', httpGet: { path: '/health/live', port: 3000 }, initialDelaySeconds: 0, periodSeconds: 1, timeoutSeconds: 1, failureThreshold: 60 }
            { type: 'Liveness', httpGet: { path: '/health/live', port: 3000 }, initialDelaySeconds: 10, periodSeconds: 10, timeoutSeconds: 5, failureThreshold: 3 }
            { type: 'Readiness', httpGet: { path: '/health/ready', port: 3000 }, initialDelaySeconds: 5, periodSeconds: 5, timeoutSeconds: 2, failureThreshold: 12 }
          ]
        }
      ]
      scale: {
        minReplicas: minReplicas
        maxReplicas: maxReplicas
        rules: [
          { name: 'http', http: { metadata: { concurrentRequests: '20' } } }
        ]
      }
    }
  }
  dependsOn: [ acrPull ]
}

output registryLoginServer string = registry.properties.loginServer
output registryName string = registry.name
output environmentId string = environment.id
output runtimeIdentityClientId string = runtimeIdentity.properties.clientId
output runtimeIdentityPrincipalId string = runtimeIdentity.properties.principalId
output evidenceStorageName string = evidenceStorage.name
output containerAppUrl string = deployContainerApp ? 'https://${app!.properties.configuration.ingress.fqdn}' : ''
