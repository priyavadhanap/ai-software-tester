# FINAL SETUP GUIDE — AI Software Tester Platform

This guide gets the full stack (backend + frontend) running locally, either directly or via Docker.

## 1. Prerequisites

- Python 3.11+ (3.12 also works)
- Node.js 20+ and npm
- Git
- A **Google Gemini API key** (for AI explanations, fixes, and unit test generation)
- A **GitHub Personal Access Token** with `repo` scope (only needed for the Pull Request module)
- Docker + Docker Compose (optional, for containerized setup)

## 2. Project Layout

```
ai-software-tester/
├── backend/          FastAPI application
│   ├── app/
│   │   ├── api/v1/endpoints/   All REST endpoints (health, projects, analysis, ai, test-runner, github, reports)
│   │   ├── core/                Config + async DB session setup
│   │   ├── models/               SQLAlchemy models
│   │   ├── schemas/              Pydantic request/response contracts
│   │   └── services/             Business logic (ingestion, parsing, semgrep, AI engine, test runner, GitHub, PDF reports)
│   ├── requirements.txt
│   ├── pytest.ini
│   └── Dockerfile
├── frontend/          React + TypeScript + Vite application
│   ├── src/
│   │   ├── pages/                Route-level pages
│   │   ├── components/           Shared + feature components
│   │   ├── services/              Axios clients per backend module
│   │   └── types/                  Shared TS interfaces (mirrors backend schemas)
│   ├── package.json
│   └── Dockerfile
└── docker-compose.yml
```

## 3. Backend Setup (Manual)

```bash
cd ai-software-tester/backend

# 1. Create and activate a virtual environment
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Configure environment variables
cp .env.example .env
# Edit .env and set:
#   GEMINI_API_KEY=your-real-gemini-key
#   GITHUB_TOKEN=your-real-github-pat        (only needed for PR creation)
#   DATABASE_URL=sqlite+aiosqlite:///./test_platform.db   (default is fine for local use)

# 4. Run the API server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The backend is now live at `http://localhost:8000`. Interactive API docs (Swagger UI) are available at `http://localhost:8000/docs`.

### Backend health check
```bash
curl http://localhost:8000/api/v1/health
```

### Running backend tests
```bash
cd backend
pytest
```

## 4. Frontend Setup (Manual)

```bash
cd ai-software-tester/frontend

# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Ensure it points at the backend, e.g.:
#   VITE_API_BASE_URL=http://localhost:8000/api/v1

# 3. Run the dev server
npm run dev
```

The frontend is now live at `http://localhost:5173`.

### Production build
```bash
npm run build      # runs `tsc` type-checking, then `vite build`
npm run preview    # serves the production build locally for a final check
```

## 5. Docker Setup (Alternative)

A `docker-compose.yml` is provided along with `backend/Dockerfile` and `frontend/Dockerfile`.

```bash
cd ai-software-tester

# Set the two secrets used by docker-compose.yml
export GEMINI_API_KEY=your-real-gemini-key
export GITHUB_TOKEN=your-real-github-pat

docker-compose up --build
```

- Backend: `http://localhost:8000`
- Frontend: `http://localhost:5173`

## 6. Feature Walkthrough (Smoke Test)

Once both servers are running:

1. **Upload a project** — Go to the Upload page, select a ZIP of any codebase. You'll be redirected to a structural summary (files, languages, dependencies, framework detection).
2. **Run Security Analysis** — Open the Analysis page, pick the project from the dropdown, click **Run New Scan**. Semgrep findings appear with severity badges and filters.
3. **Download the PDF Report** — On the same Analysis page, click **Download PDF Report**. This streams a multi-section PDF (executive summary, project + bug summary, severity stats, AI explanations/fixes, and an overall risk score). Works even before a scan has run (it will just omit the bug-specific sections).
4. **Generate AI Unit Tests** — Open the Test Runner page, paste a function/class, choose a language, click **Generate Tests**. Review the generated suite, **Download Test File**, or click **Run Tests** to execute it immediately in the sandboxed runner and see pass/fail counts + logs.
5. **Create an Automated Pull Request** — Open the Pull Requests page, fill in the repository URL, branch name, commit message, target file path, and file content (e.g., an AI-suggested fix or a generated test file), click **Create Automated PR**. Requires a valid `GITHUB_TOKEN` on the backend with write access to the target repo.

## 7. Environment Variable Reference

### Backend (`backend/.env`)
| Variable | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | Yes, for AI features | Google Gemini API key. Without it, AI explanations/fixes/test-generation/PDF-AI-sections will fail gracefully with a clear error message rather than crashing. |
| `GEMINI_MODEL` | No | Defaults to `gemini-2.5-flash`. |
| `GITHUB_TOKEN` | Yes, for PR creation | GitHub PAT with `repo` scope. |
| `DATABASE_URL` | No | Defaults to local SQLite via `aiosqlite`. |
| `DEBUG` | No | Defaults to `true` for local development. |

### Frontend (`frontend/.env`)
| Variable | Required | Description |
|---|---|---|
| `VITE_API_BASE_URL` | Yes | Base URL the frontend calls, e.g. `http://localhost:8000/api/v1`. |

## 8. Troubleshooting

- **"AI explanation unavailable" / 500 errors from `/ai/*` or `/reports/*`**: `GEMINI_API_KEY` is missing or invalid — check `backend/.env`.
- **PR creation fails with a 4xx from GitHub**: confirm the `GITHUB_TOKEN` has write access to the target repository and that `repository_url` is a valid `https://github.com/owner/repo` URL.
- **Projects list is empty after uploading**: the project store is in-memory and resets whenever the backend process restarts — re-upload after restarting `uvicorn`.
- **CORS errors in the browser console**: confirm `BACKEND_CORS_ORIGINS` in `backend/app/core/config.py` includes the exact origin the frontend is served from (defaults already cover `localhost:5173` and `localhost:3000`).
- **Semgrep scan is slow on first run**: Semgrep downloads/caches its rule registry on first execution in a fresh environment; subsequent scans are faster.

## 9. Note on This Build's Verification

This revision's Python files were verified with `python3 -m py_compile` (all clean) and manually reviewed end-to-end, and every frontend request/response shape was cross-checked field-by-field against its backend Pydantic schema. However, the environment used to prepare this update **did not have outbound network access**, so `pip install -r requirements.txt`, `npm install`, and a real `tsc`/`vite build` / `uvicorn` boot could not be executed here. Please run steps 3 and 4 above as the final verification pass in your own environment before deploying.
