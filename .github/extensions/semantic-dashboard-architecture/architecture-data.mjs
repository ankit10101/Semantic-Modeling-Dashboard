export const architectureSummary = {
    deployment: {
        cloud: "Microsoft Azure",
        region: "East US 2",
        resourceGroup: "semantic-audience-dashboard-full-stack",
        appServicePlan: {
            sku: "Basic B1",
            operatingSystem: "Linux",
            sharedBy: ["Frontend Web App", "Scoring API Web App"],
        },
    },
    webApps: [
        {
            name: "azwebsiofbpd6bmglg1",
            role: "Next.js dashboard frontend",
            runtime: "Node.js 24 on Linux",
            url: "https://azwebsiofbpd6bmglg1.azurewebsites.net",
            authentication: "Public HTTPS; App Service Authentication disabled. The demo sign-in is client-side only.",
        },
        {
            name: "azwebsiofbpd6bmglg2",
            role: "FastAPI scoring API",
            runtime: "Python 3.13 on Linux",
            url: "https://azwebsiofbpd6bmglg2.azurewebsites.net",
            healthEndpoint: "https://azwebsiofbpd6bmglg2.azurewebsites.net/health",
            authentication: "Public HTTPS; App Service Authentication disabled.",
        },
    ],
    requestFlows: [
        {
            from: "Browser",
            to: "Frontend Web App",
            protocol: "HTTPS",
            purpose: "Serve the dashboard; the demo sign-in is not an identity boundary.",
        },
        {
            from: "Frontend Web App",
            to: "Scoring API Web App",
            protocol: "HTTPS JSON",
            purpose: "Send scoring and audience-rule requests; CORS is not authentication.",
        },
        {
            from: "Scoring API Web App",
            to: "Azure AI Foundry chat model",
            protocol: "HTTPS with managed identity",
            purpose: "Generate the attribute taxonomy and candidate audience rules.",
        },
        {
            from: "Scoring API Web App",
            to: "Microsoft Decision-1 (System One)",
            protocol: "HTTPS with managed identity",
            purpose: "Evaluate answer evidence and return signed scores.",
        },
    ],
    identity: {
        type: "User-assigned managed identity",
        usage: "Assigned to both Web Apps; backend model calls use the identity. It is not end-user authentication.",
        modelAccess: "Foundry User role assignment on the Foundry account.",
    },
    observability: {
        applicationInsights: "Receives application telemetry from both Web Apps.",
        logAnalytics: "Workspace-based Application Insights and App Service diagnostic logs/metrics.",
    },
    security: {
        publicAccess: true,
        appServiceAuthenticationEnabled: false,
        endUserAuthentication: "None; the existing demo sign-in remains client-side only.",
        warning: "The public API is unauthenticated. Do not use this deployment for sensitive data or production access.",
    },
};
