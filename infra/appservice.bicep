targetScope = 'resourceGroup'

param location string
param environmentName string

@secure()
param projectEndpoint string

@secure()
param systemOneEndpoint string

param chatModel string
param systemOneModel string

var resourceToken = uniqueString(subscription().id, resourceGroup().id, location, environmentName)
var planName = 'azasp${resourceToken}'
var identityName = 'azid${resourceToken}'
var workspaceName = 'azlaw${resourceToken}'
var insightsName = 'azai${resourceToken}'
var frontendName = 'azweb${resourceToken}1'
var apiName = 'azweb${resourceToken}2'
var frontendUrl = 'https://${frontendName}.azurewebsites.net'
var apiUrl = 'https://${apiName}.azurewebsites.net'
var tags = {
  application: 'semantic-audience-dashboard'
  environment: environmentName
}

// Keep workspace ingestion bounded for this demo environment.
module workspace 'br/public:avm/res/operational-insights/workspace:0.16.1' = {
  name: 'logAnalyticsWorkspace'
  params: {
    name: workspaceName
    location: location
    dailyQuotaGb: '1'
    tags: tags
  }
}

module appInsights 'br/public:avm/res/insights/component:0.8.0' = {
  name: 'applicationInsights'
  params: {
    name: insightsName
    location: location
    applicationType: 'web'
    workspaceResourceId: workspace.outputs.resourceId
    tags: tags
  }
}

module appIdentity 'br/public:avm/res/managed-identity/user-assigned-identity:0.6.0' = {
  name: 'appServiceIdentity'
  params: {
    name: identityName
    location: location
    tags: tags
  }
}

// Both apps share the user-approved Basic B1 Linux plan.
module appServicePlan 'br/public:avm/res/web/serverfarm:0.7.0' = {
  name: 'sharedAppServicePlan'
  params: {
    name: planName
    location: location
    kind: 'linux'
    reserved: true
    skuName: 'B1'
    skuCapacity: 1
    tags: tags
  }
}

// Public access and the existing demo sign-in are intentional; no end-user auth is configured here.
// The frontend ZIP is prebuilt locally to avoid running a resource-intensive Next.js build on B1.
module frontend 'br/public:avm/res/web/site:0.24.0' = {
  name: 'frontendWebApp'
  params: {
    name: frontendName
    location: location
    kind: 'app,linux'
    serverFarmResourceId: appServicePlan.outputs.resourceId
    httpsOnly: true
    publicNetworkAccess: 'Enabled'
    managedIdentities: {
      systemAssigned: false
      userAssignedResourceIds: [
        appIdentity.outputs.resourceId
      ]
    }
    siteConfig: {
      alwaysOn: true
      appCommandLine: 'node node_modules/next/dist/bin/next start --hostname 0.0.0.0 --port 8080'
      appSettings: [
        {
          name: 'APPLICATIONINSIGHTS_CONNECTION_STRING'
          value: appInsights.outputs.connectionString
        }
        {
          name: 'NEXT_PUBLIC_SEMANTIC_SCORING_API_URL'
          value: apiUrl
        }
        {
          name: 'SCM_DO_BUILD_DURING_DEPLOYMENT'
          value: 'false'
        }
      ]
      cors: {
        // Same-origin CORS is not an authentication boundary.
        allowedOrigins: [
          frontendUrl
        ]
        supportCredentials: false
      }
      ftpsState: 'FtpsOnly'
      healthCheckPath: '/'
      http20Enabled: true
      linuxFxVersion: 'NODE|24-lts'
      minTlsVersion: '1.2'
    }
    tags: tags
  }
}

// This identity is for backend-to-model access only, not for signing in app users.
module api 'br/public:avm/res/web/site:0.24.0' = {
  name: 'scoringApiWebApp'
  params: {
    name: apiName
    location: location
    kind: 'app,linux'
    serverFarmResourceId: appServicePlan.outputs.resourceId
    httpsOnly: true
    publicNetworkAccess: 'Enabled'
    managedIdentities: {
      systemAssigned: false
      userAssignedResourceIds: [
        appIdentity.outputs.resourceId
      ]
    }
    siteConfig: {
      alwaysOn: true
      appCommandLine: 'python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000'
      appSettings: [
        {
          name: 'APPLICATIONINSIGHTS_CONNECTION_STRING'
          value: appInsights.outputs.connectionString
        }
        {
          name: 'AZURE_AI_PROJECT_ENDPOINT'
          value: projectEndpoint
        }
        {
          name: 'AZURE_AI_MODEL'
          value: chatModel
        }
        {
          name: 'AZURE_CLIENT_ID'
          value: appIdentity.outputs.clientId
        }
        {
          name: 'PYTHONUNBUFFERED'
          value: '1'
        }
        {
          name: 'SCM_DO_BUILD_DURING_DEPLOYMENT'
          value: 'true'
        }
        {
          name: 'SEMANTIC_SCORING_ALLOWED_ORIGINS'
          value: frontendUrl
        }
        {
          name: 'SYSTEM_ONE_ENDPOINT'
          value: systemOneEndpoint
        }
        {
          name: 'SYSTEM_ONE_MODEL'
          value: systemOneModel
        }
      ]
      cors: {
        allowedOrigins: [
          frontendUrl
        ]
        supportCredentials: false
      }
      ftpsState: 'FtpsOnly'
      healthCheckPath: '/health'
      http20Enabled: true
      linuxFxVersion: 'PYTHON|3.13'
      minTlsVersion: '1.2'
    }
    tags: tags
  }
}

resource frontendResource 'Microsoft.Web/sites@2026-08-01' existing = {
  name: frontendName
}

resource apiResource 'Microsoft.Web/sites@2026-08-01' existing = {
  name: apiName
}

resource frontendDiagnostics 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'azds${resourceToken}1'
  scope: frontendResource
  properties: {
    workspaceId: workspace.outputs.resourceId
    logs: [
      {
        category: 'AppServiceHTTPLogs'
        enabled: true
      }
      {
        category: 'AppServiceConsoleLogs'
        enabled: true
      }
    ]
    metrics: [
      {
        category: 'AllMetrics'
        enabled: true
      }
    ]
  }
  dependsOn: [
    frontend
  ]
}

resource apiDiagnostics 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'azds${resourceToken}2'
  scope: apiResource
  properties: {
    workspaceId: workspace.outputs.resourceId
    logs: [
      {
        category: 'AppServiceHTTPLogs'
        enabled: true
      }
      {
        category: 'AppServiceConsoleLogs'
        enabled: true
      }
    ]
    metrics: [
      {
        category: 'AllMetrics'
        enabled: true
      }
    ]
  }
  dependsOn: [
    api
  ]
}

output frontendUrl string = frontendUrl
output apiUrl string = apiUrl
output frontendAppName string = frontendName
output apiAppName string = apiName
output managedIdentityPrincipalId string = appIdentity.outputs.principalId
