targetScope = 'subscription'

// A subscription-scope deployment lets what-if preview the new resource group and its resources together.
param resourceGroupName string
param location string
param environmentName string

@secure()
param projectEndpoint string

@secure()
param systemOneEndpoint string

param chatModel string
param systemOneModel string

resource appResourceGroup 'Microsoft.Resources/resourceGroups@2025-04-01' = {
  name: resourceGroupName
  location: location
  tags: {
    application: 'semantic-audience-dashboard'
    environment: environmentName
  }
}

module appService './appservice.bicep' = {
  name: 'semanticAudienceAppService'
  scope: appResourceGroup
  params: {
    location: location
    environmentName: environmentName
    projectEndpoint: projectEndpoint
    systemOneEndpoint: systemOneEndpoint
    chatModel: chatModel
    systemOneModel: systemOneModel
  }
}

output frontendUrl string = appService.outputs.frontendUrl
output apiUrl string = appService.outputs.apiUrl
output apiAppName string = appService.outputs.apiAppName
output frontendAppName string = appService.outputs.frontendAppName
output managedIdentityPrincipalId string = appService.outputs.managedIdentityPrincipalId
