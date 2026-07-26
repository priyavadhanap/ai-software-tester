# AI Software Tester Platform

An Enterprise-grade, Production-Ready AI-powered Software Quality & Security Testing Platform.

## Features & Capabilities
- **Static Security Analysis**: Automated static analysis for 9 programming languages using **Semgrep** and **Bandit**.
- **AI Test & Remediation Generation**: Intelligent test suite generation and vulnerability fix synthesis using **Google Gemini API**.
- **Multi-Language Test Execution Engine**: Automated test runner supporting:
  - Python (`pytest`)
  - Java (`JUnit`)
  - JavaScript / TypeScript (`Jest`)
  - C / C++ (`GoogleTest` / `ctest`)
  - C# (`xUnit` / `nunit`)
  - PHP (`PHPUnit`)
  - Go (`go test`)
- **Automated Pull Request Integration**: Direct GitHub Pull Request creation for AI-generated fixes and unit tests.

---

## Technical Stack

### Frontend
- **Framework**: React.js 18+ (TypeScript)
- **Build Tool**: Vite
- **Styling**: Tailwind CSS v3 / v4
- **Routing**: React Router DOM v6
- **Icons**: Lucide React
- **HTTP Client**: Axios

### Backend
- **Framework**: FastAPI (Python 3.11+)
- **Async ORM**: SQLAlchemy 2.0 (Async Engine)
- **Database**: SQLite (Async driver: `aiosqlite`)
- **Validation**: Pydantic v2
- **Server**: Uvicorn

### AI & Analysis Integration
- **LLM Engine**: Google Gemini API (`google-genai` SDK)
- **Static Scanners**: Semgrep CLI, Bandit CLI
- **VCS API**: GitHub REST API (v3)

---

## Directory Architecture

```
ai-software-tester/
├── README.md                 # Documentation & installation guide
├── docker-compose.yml        # Multi-container dev orchestration
├── .gitignore                # Git exclusion rules
├── backend/                  # FastAPI Application
│   ├── app/
│   │   ├── main.py           # FastAPI entry point & middleware
│   │   ├── core/             # Configuration & DB connection
│   │   ├── models/           # SQLAlchemy Data Models
│   │   ├── schemas/          # Pydantic DTO Validation Schemas
│   │   ├── api/v1/           # API Routers & Endpoints
│   │   └── services/         # Scanner, AI, Runner, GitHub Services
│   ├── requirements.txt      # Python dependencies
│   ├── .env.example          # Backend environment template
│   └── pytest.ini            # Pytest test suite configuration
└── frontend/                 # React Application
    ├── package.json          # Node dependencies
    ├── tsconfig.json         # TypeScript configuration
    ├── vite.config.ts        # Vite configuration
    ├── tailwind.config.js    # Tailwind CSS config
    ├── postcss.config.js     # PostCSS config
    ├── .env.example          # Frontend environment template
    └── src/
        ├── main.tsx          # React application root
        ├── App.tsx           # Main App component
        ├── index.css         # Global Tailwind styles
        ├── types/            # TypeScript interface definitions
        ├── routes/           # React Router configuration
        ├── pages/            # Page View components
        ├── components/       # Reusable UI components
        └── services/         # API HTTP Client services
```

---

## Installation & Setup Instructions

### Prerequisites
- **Node.js**: v18.x or higher
- **npm**: v9.x or higher
- **Python**: v3.11 or higher
- **Semgrep CLI**: Optional for local scanning (`pip install semgrep`)
- **Bandit CLI**: Optional for Python static analysis (`pip install bandit`)
- **Gemini API Key**: Obtainable from Google AI Studio

---

### Step 1: Backend Setup

1. **Navigate to the backend directory**:
   ```bash
   cd backend
   ```

2. **Create and activate a virtual environment**:
   ```bash
   # Windows (PowerShell)
   python -m venv venv
   .\venv\Scripts\Activate.ps1

   # Linux / macOS
   python3 -m venv venv
   source venv/bin/activate
   ```

3. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Set up Environment Variables**:
   Copy `.env.example` to `.env` and populate your secrets:
   ```bash
   cp .env.example .env
   ```
   *Required settings inside `.env`:*
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   GITHUB_TOKEN=your_github_personal_access_token
   DATABASE_URL=sqlite+aiosqlite:///./test_platform.db
   ```

5. **Run the Backend API Server**:
   ```bash
   uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
   ```
   - API Interactive Docs: `http://127.0.0.1:8000/docs`
   - API Redoc: `http://127.0.0.1:8000/redoc`

---

### Step 2: Frontend Setup

1. **Navigate to the frontend directory**:
   ```bash
   cd frontend
   ```

2. **Install Node dependencies**:
   ```bash
   npm install
   ```

3. **Set up Environment Variables**:
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   *Required settings inside `.env`:*
   ```env
   VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
   ```

4. **Start the Frontend Development Server**:
   ```bash
   npm run dev
   ```
   - Frontend Application: `http://localhost:5173`

---

### Step 3: Running via Docker (Optional)

To start both frontend and backend using Docker Compose:
```bash
docker-compose up --build
```

---

## Database Schema (SQLite)

- `projects`: Stores source repositories and target languages.
- `analyses`: Stores static security scan executions.
- `vulnerabilities`: Stores detailed issues flagged by Semgrep/Bandit.
- `test_runs`: Stores test execution metrics and logs across 9 languages.
- `pull_requests`: Stores tracked GitHub pull requests created by the platform.

---

## License & Compliance
This software platform is licensed under the MIT License.
