# Semantic Audience Model — Audience Intelligence Dashboard

An interactive Next.js and FastAPI stakeholder dashboard that transforms questionnaire question-and-answer (Q&A) options into a structured semantic attribute vocabulary, signed evidence scores, audit trails, and candidate audience rules using **Azure AI Foundry** (`gpt-5.6-terra`) and **Microsoft Decision-1** (System One).

## Demo Video

**[Watch the Solution Demo Video (3m 52s, 1080p MP4)](docs/assets/Semantic_Audience_Model_Demo.mp4)**

> Covers sign-in, the four-column zero-PII CSV input gate, live scoring of the retail sample dataset, the FastAPI Swagger UI, attribute taxonomy discovery, Decision-1 Choice evaluations, score mapping, and all six dashboard views (Overview, QA Scoring heatmap, Scoring explorer, Audience rules, Attribute dictionary, and Methodology).

## Key Features

- **Post-authentication CSV input gate:** Schema validation (`question_id`, `question`, `answer_id`, `answer`), row preview, and built-in sample dataset loading with no customer PII required.
- **Executive Overview:** KPIs and interactive Recharts visualizations for attribute families and customer journey stages (`Awareness`, `Consideration`, `Decision`).
- **QA Scoring heatmap:** Color-coded answer-to-attribute score matrix (`-1` to `+1`), full-screen mode, search, journey-stage/family/direction/minimum-score filters, column chooser, cell detail inspection, and filtered CSV export.
- **Scoring explorer:** Filterable audit trail showing confidence, specificity, next-best action, and Decision-1 rationale for every mapping, with detail modal and CSV export.
- **Audience rules:** AI-generated candidate audience definitions combining three distinct `AND` attribute conditions, thresholds, priority, business purpose, and recommended activation.
- **Attribute dictionary & Methodology:** Searchable taxonomy definitions, audience uses, scoring scale assumptions, and governance guardrails.

## Architecture & Workflow

```mermaid
flowchart TD
    S1["1. Upload or select sample CSV<br/>Dashboard validates 4-column Q&A rows"] -->
    S2["2. Request scoring<br/>POST /api/score"]
    S2 -->
    S3["3. Discover attribute vocabulary<br/>Foundry chat model returns 30–40 grounded attributes"]
    S3 -->
    S4["4. Score each answer<br/>Decision-1 evaluates each attribute + stage, action & specificity"]
    S4 -->
    S5["5. Return scoring results<br/>Signed scores (-1 to +1), confidence, dictionary & mapping"]
    S5 -->
    S6["6. Request audience rules<br/>POST /api/audiences"]
    S6 -->
    S7["7. Generate candidate segments<br/>Foundry chat model returns 7–8 3-condition rules"]
    S7 -->
    S8["8. Explore & export results<br/>Overview, Heatmap, Explorer, Rules, Dictionary & Methodology"]
```

### Why Separate Vocabulary Discovery and Decision-1 Scoring?

| Stage | Model | Responsibility |
|---|---|---|
| Attribute discovery & audience synthesis | Foundry chat model (`AZURE_AI_MODEL`, default `gpt-5.6-terra`) | Open-ended taxonomy generation validated with Pydantic schemas (`SemanticAttribute`, `AudienceRuleBatch`). |
| Answer-level evidence scoring | Microsoft Decision-1 (`SYSTEM_ONE_MODEL`, default `Decision-1`) | Repeatable Choice decisions across every attribute plus journey stage, next-best action, and specificity. |

Supporting evidence maps to `+0.25`–`+1.00`, contrary evidence maps to `-0.25`–`-1.00`, explicit neutral maps to `0.00`, and **`no_evidence` remains blank** rather than being treated as zero.

## Project Structure

```text
├── app/                     # Next.js App Router entrypoints & styles
│   ├── layout.tsx
│   ├── page.tsx             # Dashboard state & API orchestration
│   ├── globals.css
│   └── data-input.css
├── components/              # Modular UI views & tabs
│   ├── LoginView.tsx
│   ├── DataInputView.tsx
│   ├── Sidebar.tsx
│   ├── Topbar.tsx
│   ├── OverviewTab.tsx
│   ├── QaScoringTab.tsx
│   ├── ScoringExplorerTab.tsx
│   ├── MappingDetailModal.tsx
│   ├── AudienceRulesTab.tsx
│   ├── AttributeDictionaryTab.tsx
│   └── MethodologyTab.tsx
├── lib/                     # Shared TypeScript types, helpers & starter JSON data
│   ├── types.ts
│   ├── constants.ts
│   ├── inputCsv.ts
│   └── data/
│       ├── attributeDictionary.json
│       ├── audienceRules.json
│       ├── longMapping.json
│       ├── methodology.json
│       └── qaScoring.json
├── backend/                 # Modular Python FastAPI scoring & audience API
│   ├── .env.example
│   ├── main.py              # FastAPI app, CORS & route handlers
│   ├── config.py            # Settings, choice scales & starter data loader
│   ├── schemas.py           # Pydantic request/response schemas
│   ├── scoring.py           # Attribute discovery & Decision-1 scoring
│   ├── audiences.py         # Evidence summarization & rule generation
│   ├── explore_system_one.py
│   ├── requirements.txt
│   └── tests/
│       └── test_main.py
├── data/
│   ├── samples/             # Domain sample CSVs (automobile, banking, healthcare, retail, telecom, travel)
│   └── examples/            # Example System One exploration output JSON
├── public/
│   └── question_answer_input.csv  # Default sample CSV served by the dashboard
├── infra/                   # Azure App Service Bicep templates
│   ├── main.bicep
│   ├── appservice.bicep
│   └── main.parameters.json
├── docs/
│   ├── assets/
│   │   └── Semantic_Audience_Model_Demo.mp4
│   ├── AGENTIC_AI_SESSION_SCRIPT.md
│   ├── azure-app-service-deployment.md
│   └── diagram.html
├── .env.example
└── start.sh
```

## Backend API Endpoints

| Method & Path | Purpose | Request | Response |
|---|---|---|---|
| `GET /health` | Service health check | None | `{"status":"ok"}` |
| `POST /api/score` | Generate a 30–40 attribute taxonomy and score 1–250 answers with Decision-1 | `{"answers":[{"question_id","question","answer_id","answer"}]}` | `qa_scoring`, `mapping`, and `attributes` |
| `POST /api/audiences` | Generate 7–8 candidate audience rules from scored rows and dictionary | `{"score_rows":[...],"attribute_dictionary":[...]}` | `{"audiences":[...]}` |

## Getting Started Locally

### Prerequisites
- Node.js **22.13+** and npm **10.9+**
- Python **3.12+** / **3.13+**
- Azure CLI (`az login`) with access to the configured Azure AI Foundry & Decision-1 deployments

### 1. Install dependencies & configure environment

```powershell
# Frontend dependencies
npm install
Copy-Item .env.example .env

# Backend virtual environment & dependencies
python -m venv backend\.venv
backend\.venv\Scripts\Activate.ps1
python -m pip install -r backend\requirements.txt
Copy-Item backend\.env.example backend\.env

# Sign in for DefaultAzureCredential
az login
```

### 2. Run both services

From a Bash-compatible shell (e.g., Git Bash):

```bash
bash start.sh
```

- Dashboard: `http://localhost:3000` (demo sign-in: `demo` / `demo123`)
- API docs (Swagger UI): `http://127.0.0.1:8000/docs`

### 3. Explore raw Decision-1 output (optional)

```powershell
python -m backend.explore_system_one --csv data\samples\retail_question_answer_input.csv --limit 3
```

## Quality Checks & Tests

```bash
# Frontend
npm run lint
npm run typecheck
npm run build

# Backend
python -m unittest discover -s backend/tests
```

## Azure App Service Deployment

Infrastructure templates live under [`infra/`](infra/) (`main.bicep`, `appservice.bicep`, `main.parameters.json`). The deployment provisions two Linux App Service web apps (Node.js 24 Next.js frontend and Python 3.13 FastAPI backend) using a user-assigned managed identity for Azure AI Foundry and Decision-1 access.

See the [Azure App Service deployment guide](docs/azure-app-service-deployment.md) for step-by-step provisioning, packaging, deployment, and verification instructions.

> **Security note:** The dashboard's demo login is client-side only and the sample API deployment is unauthenticated. Do not use it for sensitive data or production workloads without adding proper authentication and access controls.

## Data Notes

Model-generated scores are semantic estimates, not trained probabilities. Validate thresholds and calibrate against downstream business outcomes before predictive interpretation.
