targetScope = 'resourceGroup'

@description('Application (client) ID of the Business in a Box Mail Relay registration.')
param mailAppClientId string

@description('Tenant ID of the Skunkworks Africa directory that owns the sales mailbox.')
param mailTenantId string

@description('Private URL for the released-package.zip deployment package. Leave empty when only provisioning infrastructure.')
param packageUri string = ''

var location = 'southafricanorth'
var suffix = uniqueString(resourceGroup().id)
var deploymentContainerName = 'app-package'
var journalName = 'BusinessBox'
var tags = {
  workload: 'business-in-a-box'
  environment: 'production'
}

resource runtimeIdentity 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' existing = {
  name: 'id-business-in-a-box-prod'
}

resource storage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: 'stbib${suffix}'
  location: location
  tags: tags
  kind: 'StorageV2'
  sku: { name: 'Standard_LRS' }
  properties: {
    accessTier: 'Hot'
    allowBlobPublicAccess: false
    allowSharedKeyAccess: false
    minimumTlsVersion: 'TLS1_2'
    supportsHttpsTrafficOnly: true
  }
}

resource blobs 'Microsoft.Storage/storageAccounts/blobServices@2023-05-01' existing = {
  parent: storage
  name: 'default'
}

resource deploymentContainer 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01' = {
  parent: blobs
  name: deploymentContainerName
  properties: { publicAccess: 'None' }
}

resource tables 'Microsoft.Storage/storageAccounts/tableServices@2023-05-01' existing = {
  parent: storage
  name: 'default'
}

resource journal 'Microsoft.Storage/storageAccounts/tableServices/tables@2023-05-01' = {
  parent: tables
  name: journalName
  properties: {}
}

resource hostBlobRole 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: storage
  name: guid(storage.id, runtimeIdentity.id, 'Storage Blob Data Owner')
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', 'b7e6dc6d-f1e8-4753-8033-0f276bb0955b')
    principalId: runtimeIdentity.properties.principalId
    principalType: 'ServicePrincipal'
  }
}

resource journalTableRole 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: journal
  name: guid(journal.id, runtimeIdentity.id, 'Storage Table Data Contributor')
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '0a9a7e1f-b9d0-4cc4-a60d-0319b160aaa3')
    principalId: runtimeIdentity.properties.principalId
    principalType: 'ServicePrincipal'
  }
}

resource plan 'Microsoft.Web/serverfarms@2024-04-01' = {
  name: 'plan-bib-${suffix}'
  location: location
  tags: tags
  kind: 'functionapp'
  sku: {
    name: 'FC1'
    tier: 'FlexConsumption'
  }
  properties: { reserved: true }
}

resource app 'Microsoft.Web/sites@2024-04-01' = {
  name: 'func-bib-${suffix}'
  location: location
  tags: tags
  kind: 'functionapp,linux'
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: { '${runtimeIdentity.id}': {} }
  }
  properties: {
    serverFarmId: plan.id
    httpsOnly: true
    publicNetworkAccess: 'Disabled'
    siteConfig: {
      minTlsVersion: '1.2'
      scmMinTlsVersion: '1.2'
      ftpsState: 'Disabled'
      appSettings: [
        { name: 'AzureWebJobsStorage__accountName', value: storage.name }
        { name: 'AzureWebJobsStorage__credential', value: 'managedidentity' }
        { name: 'AzureWebJobsStorage__clientId', value: runtimeIdentity.properties.clientId }
        { name: 'FUNCTIONS_REQUEST_BODY_SIZE_LIMIT', value: '16384' }
        { name: 'BIB_INTAKE_ENABLED', value: 'false' }
        { name: 'BIB_JOURNAL_RETENTION_ENABLED', value: 'false' }
        { name: 'BIB_JOURNAL_RETENTION_DAYS', value: '30' }
        { name: 'BIB_TABLE_URL', value: 'https://${storage.name}.table.${environment().suffixes.storage}' }
        { name: 'BIB_TABLE_NAME', value: journalName }
        { name: 'BIB_MANAGED_IDENTITY_CLIENT_ID', value: runtimeIdentity.properties.clientId }
        { name: 'BIB_MAIL_APP_CLIENT_ID', value: mailAppClientId }
        { name: 'BIB_MAIL_TENANT_ID', value: mailTenantId }
      ]
    }
    functionAppConfig: {
      deployment: {
        storage: {
          type: 'blobContainer'
          value: '${storage.properties.primaryEndpoints.blob}${deploymentContainerName}'
          authentication: {
            type: 'UserAssignedIdentity'
            userAssignedIdentityResourceId: runtimeIdentity.id
          }
        }
      }
      runtime: {
        name: 'node'
        version: '22'
      }
      scaleAndConcurrency: {
        maximumInstanceCount: 40
        instanceMemoryMB: 512
      }
    }
  }
  dependsOn: [deploymentContainer, hostBlobRole, journalTableRole]
}

resource packageDeploy 'Microsoft.Web/sites/extensions@2022-09-01' = if (!empty(packageUri)) {
  name: '${app.name}/onedeploy'
  location: location
  properties: {
    packageUri: packageUri
    remoteBuild: false
  }
}

resource scmBasicAuth 'Microsoft.Web/sites/basicPublishingCredentialsPolicies@2024-04-01' = {
  parent: app
  name: 'scm'
  properties: { allow: false }
}

resource ftpBasicAuth 'Microsoft.Web/sites/basicPublishingCredentialsPolicies@2024-04-01' = {
  parent: app
  name: 'ftp'
  properties: { allow: false }
}

output functionAppName string = app.name
output storageAccountName string = storage.name
