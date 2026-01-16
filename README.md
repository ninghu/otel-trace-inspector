# OTel Trace Inspector

A web-based trace inspection/profiler tool for analyzing Application Insights telemetry with LLM-powered diagnostics that validate against OpenTelemetry GenAI Semantic Conventions.

## Features

- **Connect to Application Insights**: Access any Application Insights instance you have permission to view
- **Trace Listing**: Browse and filter traces by time range, operation name, duration, and status
- **Trace Visualization**:
  - Interactive span hierarchy view
  - Timeline waterfall chart
  - Detailed span attributes and events
- **LLM-Powered Diagnostics**:
  - Detect structural issues (orphaned spans, missing root spans)
  - Validate against OpenTelemetry GenAI Semantic Conventions
  - Identify naming inconsistencies
  - Find performance issues (long spans, N+1 patterns)
- **Batch Analysis Dashboard**: Run diagnostics across multiple traces and view aggregated insights

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS
- **Backend**: Python 3.11+ + FastAPI
- **Authentication**: Azure AD (MSAL)
- **LLM**: Azure OpenAI (GPT-4)
- **Data Source**: Azure Application Insights

## Prerequisites

- Node.js 18+
- Python 3.11+
- Azure subscription with:
  - Azure AD app registration
  - Application Insights instance
  - Azure OpenAI resource (optional, for LLM features)

## Setup

### 1. Clone the repository

```bash
git clone https://github.com/ninghu/otel-trace-inspector.git
cd otel-trace-inspector
```

### 2. Configure Azure AD

1. Create an Azure AD app registration
2. Configure redirect URIs:
   - `http://localhost:5173` (development)
3. Add API permissions:
   - Microsoft Graph: `User.Read`
   - Azure Service Management: `user_impersonation`
4. Note the Client ID and Tenant ID

### 3. Backend Setup

```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt

# Copy and configure environment
cp .env.example .env
# Edit .env with your Azure credentials
```

### 4. Frontend Setup

```bash
cd frontend
npm install

# Copy and configure environment
cp .env.example .env.local
# Edit .env.local with your Azure AD Client ID
```

### 5. Run Development Servers

**Backend:**
```bash
cd backend
uvicorn app.main:app --reload
```

**Frontend:**
```bash
cd frontend
npm run dev
```

Open http://localhost:5173 in your browser.

## Environment Variables

### Backend (.env)

| Variable | Description |
|----------|-------------|
| `AZURE_CLIENT_ID` | Azure AD application client ID |
| `AZURE_TENANT_ID` | Azure AD tenant ID |
| `AZURE_CLIENT_SECRET` | Azure AD client secret (for backend auth) |
| `AZURE_OPENAI_ENDPOINT` | Azure OpenAI endpoint URL |
| `AZURE_OPENAI_API_KEY` | Azure OpenAI API key |
| `AZURE_OPENAI_DEPLOYMENT` | Azure OpenAI deployment name (e.g., gpt-4) |
| `FRONTEND_URL` | Frontend URL for CORS |

### Frontend (.env.local)

| Variable | Description |
|----------|-------------|
| `VITE_AZURE_CLIENT_ID` | Azure AD application client ID |
| `VITE_AZURE_TENANT_ID` | Azure AD tenant ID |
| `VITE_API_BASE_URL` | Backend API URL |

## Docker

Build and run with Docker Compose:

```bash
# Copy environment files
cp backend/.env.example backend/.env
# Edit backend/.env with your credentials

docker-compose up --build
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/insights/instances` | List App Insights instances |
| POST | `/api/insights/{id}/connect` | Connect to instance |
| GET | `/api/traces` | List traces with filters |
| GET | `/api/traces/{operationId}` | Get trace details |
| POST | `/api/traces/{operationId}/analyze` | Analyze single trace |
| POST | `/api/diagnostics/batch` | Run batch analysis |
| GET | `/api/diagnostics/summary` | Get latest summary |

## License

MIT
