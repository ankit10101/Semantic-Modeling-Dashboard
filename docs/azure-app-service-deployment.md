# Deploy the dashboard to Azure App Service

This guide walks through deploying the Next.js dashboard and FastAPI scoring API using the same architecture as this repository. It uses the checked-in Bicep templates to create the infrastructure and Azure CLI to deploy locally built ZIP packages.

## What you will deploy

- One resource group in **East US 2**.
- One shared **Basic B1 Linux App Service plan**.
- Two public, HTTPS-only Linux Web Apps:
  - Next.js frontend on Node.js 24.
  - FastAPI scoring API on Python 3.13.
- One user-assigned managed identity for the app services to access the configured models.
- Workspace-based Application Insights and a Log Analytics workspace, with App Service diagnostics sent to the workspace.
- The existing demo sign-in, unchanged. **There is no end-user authentication.** The API is public and unauthenticated.

```mermaid
flowchart LR
    Browser -->|HTTPS| Frontend["Next.js Web App<br/>Node.js 24 · Linux"]
    Frontend -->|HTTPS JSON| API["FastAPI Web App<br/>Python 3.13 · Linux"]
    API -->|Managed identity| Foundry["Azure AI Foundry<br/>chat model"]
    API -->|Managed identity| Decision["Decision-1 / System One"]
    Frontend -. telemetry and diagnostics .-> Monitor["Application Insights<br/>Log Analytics"]
    API -. telemetry and diagnostics .-> Monitor
```

The two Web Apps share the App Service plan. The API uses the managed identity for model calls; that identity does not sign in dashboard users. CORS and the client-side demo sign-in are **not** security boundaries.

## 1. Prerequisites

You need:

- An Azure subscription and permission to create subscription deployments, resource groups, and resources.
- Permission to create a role assignment on the Foundry account for its user-assigned managed identity (typically **Owner** or **User Access Administrator** at that scope).
- Azure CLI with the Bicep extension, Node.js/npm versions allowed by `package.json`, Git, `zip`, `unzip`, and a Bash shell. On Windows, use WSL2 or another Linux environment for the frontend packaging steps.
- Access to an existing Azure AI Foundry project and the model deployments used by this application.

Run the following commands from the repository root. Azure CLI commands below use Bash syntax; run them in WSL or Linux so the frontend ZIP is also built with Linux dependencies.

```bash
az login
az account list --output table
az account set --subscription "<subscription-id>"
az bicep install
```

The deployment uses public Azure Verified Modules from the Bicep registry, so the machine running Bicep must be able to access the registry.

## 2. Set the deployment and model parameters

The sample parameters in [`infra/main.parameters.json`](../infra/main.parameters.json) select the resource group `semantic-audience-dashboard-full-stack`, the `eastus2` region, the `demo` environment tag, and the `Decision-1` model name. Review or edit that file before deploying if you want different values.

Supply the model endpoints and the name of the deployed chat model. Endpoints are not API keys; the app obtains credentials from managed identity in Azure. The Bicep endpoint parameters are marked secure so their values are not exposed as ordinary deployment outputs.

```bash
read -rp "Foundry project endpoint (for example https://<account>.services.ai.azure.com/api/projects/<project>): " PROJECT_ENDPOINT
read -rp "Decision-1 endpoint (for example https://<account>.services.ai.azure.com/providers/microsoft): " SYSTEM_ONE_ENDPOINT
read -rp "Deployed chat model name: " CHAT_MODEL

RESOURCE_GROUP="semantic-audience-dashboard-full-stack"
LOCATION="eastus2"
ENVIRONMENT="demo"
DEPLOYMENT_NAME="semantic-dashboard"
```

Use the project endpoint and model deployment that your account is authorized to call. The API's default System One model name is `Decision-1`; set `SYSTEM_ONE_MODEL` to a different deployment name only if your environment requires it.

## 3. Preview and provision Azure resources

Compile the subscription-scope template. The template invokes the resource-group template in [`infra/appservice.bicep`](../infra/appservice.bicep).

```bash
az bicep build --file infra/main.bicep --stdout >/dev/null
```

Review the proposed resources with `what-if`:

```bash
az deployment sub what-if \
  --name "$DEPLOYMENT_NAME" \
  --location "$LOCATION" \
  --template-file infra/main.bicep \
  --parameters @infra/main.parameters.json \
    "resourceGroupName=$RESOURCE_GROUP" \
    "location=$LOCATION" \
    "environmentName=$ENVIRONMENT" \
    "projectEndpoint=$PROJECT_ENDPOINT" \
    "systemOneEndpoint=$SYSTEM_ONE_ENDPOINT" \
    "chatModel=$CHAT_MODEL"
```

If the preview is as expected, create the resources:

```bash
az deployment sub create \
  --name "$DEPLOYMENT_NAME" \
  --location "$LOCATION" \
  --template-file infra/main.bicep \
  --parameters @infra/main.parameters.json \
    "resourceGroupName=$RESOURCE_GROUP" \
    "location=$LOCATION" \
    "environmentName=$ENVIRONMENT" \
    "projectEndpoint=$PROJECT_ENDPOINT" \
    "systemOneEndpoint=$SYSTEM_ONE_ENDPOINT" \
    "chatModel=$CHAT_MODEL"
```

Get the generated app URLs, app names, and identity principal ID from the successful deployment:

```bash
FRONTEND_URL="$(az deployment sub show --name "$DEPLOYMENT_NAME" --query properties.outputs.frontendUrl.value --output tsv)"
API_URL="$(az deployment sub show --name "$DEPLOYMENT_NAME" --query properties.outputs.apiUrl.value --output tsv)"
FRONTEND_APP="$(az deployment sub show --name "$DEPLOYMENT_NAME" --query properties.outputs.frontendAppName.value --output tsv)"
API_APP="$(az deployment sub show --name "$DEPLOYMENT_NAME" --query properties.outputs.apiAppName.value --output tsv)"
IDENTITY_PRINCIPAL_ID="$(az deployment sub show --name "$DEPLOYMENT_NAME" --query properties.outputs.managedIdentityPrincipalId.value --output tsv)"

printf 'Frontend: %s (%s)\nAPI: %s (%s)\nIdentity principal: %s\n' \
  "$FRONTEND_URL" "$FRONTEND_APP" "$API_URL" "$API_APP" "$IDENTITY_PRINCIPAL_ID"
```

The app names are deterministic for the subscription, resource group, location, and environment name selected in the Bicep. Use the actual deployment outputs rather than guessing the names.

The Bicep deployment configures the frontend's API URL, CORS origin, app commands, runtime versions, health checks, diagnostics, and App Service settings. It sets `SCM_DO_BUILD_DURING_DEPLOYMENT=false` for the prebuilt frontend and `true` for the API, whose ZIP contains `requirements.txt`.

## 4. Grant the app identity permission to call the models

The identity must be authorized at the Foundry account that owns the endpoints configured above. Find that account's resource ID (or copy it from the Azure portal):

```bash
FOUNDRY_RESOURCE_GROUP="<resource-group-containing-the-foundry-account>"
FOUNDRY_ACCOUNT="<foundry-account-name>"

FOUNDRY_SCOPE="$(az cognitiveservices account show \
  --name "$FOUNDRY_ACCOUNT" \
  --resource-group "$FOUNDRY_RESOURCE_GROUP" \
  --query id --output tsv)"
```

Assign **Foundry User** to the user-assigned identity at the Foundry account scope:

```bash
az role assignment create \
  --assignee-object-id "$IDENTITY_PRINCIPAL_ID" \
  --assignee-principal-type ServicePrincipal \
  --role "Foundry User" \
  --scope "$FOUNDRY_SCOPE"
```

Allow time for role assignments to propagate. The Bicep template sets `AZURE_CLIENT_ID` on the API to the user-assigned identity's client ID; `DefaultAzureCredential` in [`backend/main.py`](../backend/main.py) then uses that identity in App Service. The frontend is assigned the same identity by the template, but does not use it to authenticate end users.

## 5. Build and package the frontend on Linux

The frontend must be built with the API's HTTPS URL because `NEXT_PUBLIC_SEMANTIC_SCORING_API_URL` is embedded into the browser bundle at **build time**. Setting the App Service application setting alone cannot change an already-built bundle.

Build in WSL/Linux (preferably in the Linux filesystem rather than a Windows-generated `node_modules` directory). From the repository root:

```bash
export NEXT_PUBLIC_SEMANTIC_SCORING_API_URL="$API_URL"
npm ci --legacy-peer-deps
npm run lint
npm run typecheck
npm run build
```

`--legacy-peer-deps` is included because the current dependency tree has a peer-dependency conflict; it does not change `package.json` or the lockfile. If that conflict has been resolved in a later revision, use plain `npm ci`.

Stage a clean production package, installing production dependencies in the Linux package directory. Do not copy Windows `node_modules`; its generated `node_modules/.bin/next` launcher can try to run `node.exe` in the Linux App Service container.

```bash
PACKAGE_WORK="$(mktemp -d)"
FRONTEND_PACKAGE="$PACKAGE_WORK/frontend"
FRONTEND_ZIP="$PACKAGE_WORK/frontend.zip"
mkdir -p "$FRONTEND_PACKAGE"

cp package.json package-lock.json next.config.mjs "$FRONTEND_PACKAGE/"
(cd "$FRONTEND_PACKAGE" && npm ci --omit=dev --legacy-peer-deps)
cp -a .next public "$FRONTEND_PACKAGE/"

(cd "$FRONTEND_PACKAGE" && zip -qr "$FRONTEND_ZIP" .)
unzip -l "$FRONTEND_ZIP" | head
```

The ZIP root should contain `package.json`, `node_modules/`, `.next/`, `public/`, and `next.config.mjs` directly—not an extra enclosing `frontend/` directory. Do not include `.env` files.

The App Service starts Next.js with:

```text
node node_modules/next/dist/bin/next start --hostname 0.0.0.0 --port 8080
```

This deliberately runs Next's JavaScript entry point directly instead of relying on the npm shim.

## 6. Package and deploy the FastAPI backend

The backend reads the `backend/` package and the JSON defaults under `lib/data/`. App Service's Linux build automation installs packages from a **root-level** `requirements.txt`, so copy `backend/requirements.txt` to the root of the API package. Do not include `backend/.env`; Azure app settings are configured by Bicep.

```bash
API_PACKAGE="$PACKAGE_WORK/api"
API_ZIP="$PACKAGE_WORK/api.zip"
mkdir -p "$API_PACKAGE/backend" "$API_PACKAGE/lib"
cp backend/*.py "$API_PACKAGE/backend/"
cp backend/requirements.txt "$API_PACKAGE/requirements.txt"
cp lib/data/*.json "$API_PACKAGE/lib/data/"
(cd "$API_PACKAGE" && zip -qr "$API_ZIP" .)

unzip -l "$API_ZIP"
```

Confirm the listing has `requirements.txt`, `backend/*.py`, and `lib/data/*.json` at the ZIP root.

Deploy the API and allow the remote dependency installation to finish:

```bash
az webapp deploy \
  --resource-group "$RESOURCE_GROUP" \
  --name "$API_APP" \
  --src-path "$API_ZIP" \
  --type zip \
  --clean true \
  --restart true \
  --timeout 1200000
```

The API starts with `python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000`. Its app settings include the Foundry and Decision-1 endpoints/model names, allowed frontend origin, managed-identity client ID, and Python runtime. No model request is needed to verify that the API process is healthy.

## 7. Deploy the frontend

Deploy the Linux-built frontend ZIP:

```bash
az webapp deploy \
  --resource-group "$RESOURCE_GROUP" \
  --name "$FRONTEND_APP" \
  --src-path "$FRONTEND_ZIP" \
  --type zip \
  --clean true \
  --restart true \
  --timeout 1200000
```

The frontend uses the API URL embedded during `npm run build`. If either app name, hostname, or API URL changes, rebuild and redeploy the frontend.

## 8. Verify deployment and authentication settings

Check the API health endpoint and the dashboard response:

```bash
curl --fail --show-error "$API_URL/health"
curl --fail --show-error --head "$FRONTEND_URL"
```

The API health response should be `{"status":"ok"}` and the frontend should return HTTP 200. You can also query App Service directly:

```bash
az webapp show --resource-group "$RESOURCE_GROUP" --name "$FRONTEND_APP" --query state --output tsv
az webapp show --resource-group "$RESOURCE_GROUP" --name "$API_APP" --query state --output tsv
az webapp auth show --resource-group "$RESOURCE_GROUP" --name "$FRONTEND_APP" --query enabled --output tsv
az webapp auth show --resource-group "$RESOURCE_GROUP" --name "$API_APP" --query enabled --output tsv
```

Both apps should be `Running`; the authentication queries should return `false`. A successful `/health` check does not verify model permissions or scoring. A scoring request may incur model usage charges, so only submit one when you intend to test the configured models.

If the app does not start or a deployment is still running, inspect logs before retrying:

```bash
az webapp log deployment show --resource-group "$RESOURCE_GROUP" --name "$FRONTEND_APP"
az webapp log deployment show --resource-group "$RESOURCE_GROUP" --name "$API_APP"
az webapp log tail --resource-group "$RESOURCE_GROUP" --name "$FRONTEND_APP"
az webapp log tail --resource-group "$RESOURCE_GROUP" --name "$API_APP"
```

## Troubleshooting notes

- **Frontend reports `node.exe: not found`:** the package contains Windows-generated `node_modules`. Rebuild/stage it on Linux as above, and retain the direct-Node startup command from `infra/appservice.bicep`.
- **Frontend/API returns 503:** check the app and deployment logs. A configured startup command does not mean the ZIP or dependencies deployed successfully.
- **Kudu/OneDeploy returns 502 or appears stuck:** in this deployment a frontend ZIP push returned HTTP 502 and the OneDeploy log stopped at “Fetching changes.” A later restart restored an HTTP 200 response, but the deployment record remained incomplete. Do not treat HTTP 200 alone as proof that the latest ZIP completed deployment; verify deployment status/logs and check the served release. Do not start overlapping deployments to the same app while one is still active.
- **API build takes a long time:** remote Python dependency installation runs on the shared B1 plan. Let one deployment finish before issuing further SCM/deployment operations; check deployment logs for build progress.
- **Model calls fail after health succeeds:** confirm the endpoint/model settings match the Foundry account, the managed identity's `Foundry User` assignment is at the correct account scope, and role assignment has propagated.
- **Bicep emits BCP081 for `Microsoft.Web/sites@2026-08-01`:** this indicates the local Bicep type cache does not contain that API schema. It was a warning, not a deployment blocker; review all other errors and the `what-if` output before proceeding.

## Security and operations

This deployment intentionally keeps public access and the client-side demo sign-in, with App Service Authentication disabled. The API is publicly callable; its CORS policy only controls browser behavior and does not prevent direct HTTP clients from calling it. Do not send sensitive data to this deployment or use it as a production access boundary.

The B1 plan, Application Insights, and Log Analytics can incur ongoing charges. The template sets a 1 GB/day Log Analytics workspace ingestion quota for this demo. Review Azure costs and logs after deployment, and remove the resource group only when you have confirmed it contains no resources you need to retain.
