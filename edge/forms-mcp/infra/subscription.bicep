targetScope = 'subscription'

param location string = 'southafricanorth'
param resourceGroupName string = 'rg-skunkworks-forms-mcp-prod'

resource group 'Microsoft.Resources/resourceGroups@2024-03-01' = {
  name: resourceGroupName
  location: location
}

module foundation './foundation.bicep' = {
  name: 'forms-mcp-foundation'
  scope: group
  params: { location: location }
}

output resourceGroupId string = group.id
output environmentId string = foundation.outputs.environmentId
output registryName string = foundation.outputs.registryName
output registryServer string = foundation.outputs.registryServer
output vaultName string = foundation.outputs.vaultName
output pullIdentityId string = foundation.outputs.pullIdentityId
output vaultIdentityId string = foundation.outputs.vaultIdentityId
