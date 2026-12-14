<div align="center">

# 🛡️ Project Defense AI

**An AI-powered toolkit that helps engineering students ace their final-year project presentations, viva, and code walkthroughs.**

[![FastAPI](https://img.shields.io/badge/FastAPI-0.111+-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Vanilla JS](https://img.shields.io/badge/Vanilla_JS-ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![HTML5 & CSS3](https://img.shields.io/badge/HTML5_%26_CSS3-Pure-E34F26?style=for-the-badge&logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![Gemini AI](https://img.shields.io/badge/Gemini_AI-Pro-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev)
[![SQLite](https://img.shields.io/badge/SQLite-3.x-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://sqlite.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)](LICENSE)

[Features](#-features) · [Quick Start](#-quick-start) · [Architecture](#-architecture) · [API Reference](#-api-reference)

</div>

---

## 🚀 Features

Project Defense AI is a **9-phase** full-stack application designed for engineering students:

| Phase | Feature | Description |
|-------|---------|-------------|
| 1 | **User Auth** | Secure JWT-based registration and login |
| 2 | **GitHub Repo Analysis** | Analyze any public GitHub repository's structure and tech stack |
| 3 | **AI Project Report** | Auto-generate a full markdown project report using Gemini AI |
| 4 | **Code Explanation** | Explain important source files and generate walkthrough scripts |
| 5 | **Viva Question Bank** | Generate categorised viva questions by difficulty level |
| 6 | **Viva Answer Evaluator** | Submit answers and receive AI-scored feedback with improvements |
| 7 | **Presentation Script Generator** | Generate ready-to-speak scripts (1 min -> 10 min) |
| 8 | **Project Score & Grade** | Predict academic score out of 50 across 14 rubric dimensions |
| 9 | **Export & Polish** | Export everything as PDF/TXT, dark/light mode, toast notifications |

---

## 🖥️ Tech Stack

### Backend
- **[FastAPI](https://fastapi.tiangolo.com)** — High-performance Python web framework
- **[SQLAlchemy](https://www.sqlalchemy.org)** — ORM with SQLite (PostgreSQL-ready)
- **[Pydantic v2](https://docs.pydantic.dev)** — Data validation and serialisation
- **[Google Gemini AI](https://ai.google.dev)** — Generative AI for all AI features
- **[GitHub REST API](https://docs.github.com/en/rest)** — Repository analysis
- **[python-jose](https://pypi.org/project/python-jose)** — JWT authentication
- **[passlib](https://passlib.readthedocs.io)** — Password hashing (bcrypt)

### Frontend
- **[HTML5 Templates](https://developer.mozilla.org/en-US/docs/Web/HTML)** — Modular page and component templates under `public/`
- **[Pure CSS3](https://developer.mozilla.org/en-US/docs/Web/CSS)** — Custom design system (`base.css`, `components.css`, `pages.css`, `themes.css`, `print.css`) with dark/light mode
- **[Vanilla ES6+ JavaScript](https://developer.mozilla.org/en-US/docs/Web/JavaScript)** — Custom History API SPA router, auth/toast state managers, and inline SVG icon helpers
- **[Vite](https://vitejs.dev)** — Lightning-fast dev server and production bundler

---

## 📁 Project Structure

```
unix.project/
├── backend/                    # FastAPI backend
│   ├── main.py                 # App entry point, middleware, router registration
│   ├── config.py               # Environment settings
│   ├── database.py             # SQLAlchemy engine & session
│   ├── models/                 # ORM table models
│   │   ├── user.py
│   │   └── project.py
│   ├── routers/                # API route handlers
│   │   ├── auth.py             # POST /auth/register, /auth/login
│   │   ├── repo.py             # GitHub repo analysis endpoints
│   │   ├── viva.py             # Viva Q&A and evaluation
│   │   ├── presentation.py
│   │   └── score.py
│   ├── schemas/                # Pydantic request/response models
│   ├── services/               # Business logic (AI, GitHub)
│   └── requirements.txt
│
├── frontend/                   # Pure HTML / CSS / Vanilla JS + Vite frontend
│   ├── index.html              # SPA shell & stylesheet links
│   ├── public/
│   │   ├── components/         # navbar.html, sidebar.html
│   │   └── pages/              # Modular HTML templates for all 11 routes
│   ├── src/
│   │   ├── css/                # base.css, components.css, pages.css, themes.css, print.css
│   │   └── js/
│   │       ├── main.js         # Application entry point
│   │       ├── router.js       # Client-side History router & route guard
│   │       ├── components/     # navbar.js, sidebar.js
│   │       ├── pages/          # Page controllers (landing, dashboard, report, viva, etc.)
│   │       ├── services/       # api.js, demoData.js
│   │       ├── state/          # auth.js, toast.js
│   │       └── utils/          # dom.js, icons.js
│   └── package.json
│
├── .env                        # Environment variables
└── README.md
```

---

## ⚡ Quick Start

### Prerequisites

| Requirement | Minimum Version |
|-------------|----------------|
| Python | 3.10+ |
| Node.js | 18+ |
| npm | 9+ |
| Git | Any |

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/project-defense-ai.git
cd project-defense-ai
```

### 2. Backend Setup

```bash
cd backend

# Create and activate virtual environment
python -m venv venv

# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
cp ../.env.example ../.env
# Edit .env and add your GITHUB_TOKEN and GEMINI_API_KEY

# Start the backend
uvicorn main:app --reload --port 8000
```

The API will be running at `http://localhost:8000`.
Interactive docs: `http://localhost:8000/docs`

### 3. Frontend Setup

```bash
# Open a new terminal from the project root
cd frontend

# Install dependencies
npm install

# Start the dev server
npm run dev
```

The app will open at `http://localhost:5173`.

---

## 🔑 Environment Variables

Copy `.env.example` to `backend/.env` and fill in your values:

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | No | SQLite by default; use PostgreSQL URL for production |
| `SECRET_KEY` | **Yes** | Random hex string for JWT signing |
| `GITHUB_TOKEN` | **Yes** | GitHub Personal Access Token (`read:repo` scope) |
| `GEMINI_API_KEY` | **Yes** | Google AI Studio API key |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | No | Token lifetime (default: 1440 = 24 hours) |
| `VITE_API_BASE_URL` | No | Backend URL for frontend (default: `http://localhost:8000`) |

**Generate a secure `SECRET_KEY`:**
```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

**Get your API keys:**
- GitHub Token: https://github.com/settings/tokens → New token → `repo` scope
- Gemini API Key: https://aistudio.google.com/app/apikey

---

## 🗄️ Database Schema

The app uses **SQLite** out of the box (zero configuration needed). The database file is created automatically on first run.

| Table | Description |
|-------|-------------|
| `users` | Registered accounts (hashed passwords) |
| `github_projects` | Analysed GitHub repositories |
| `viva_questions` | AI-generated viva questions |
| `viva_sessions` | Student answer submissions + AI evaluation |
| `presentation_scripts` | Generated presentation scripts |
| `project_scores` | Predicted academic scores and rubric breakdown |

### Migrate to PostgreSQL

1. Install adapter: `pip install psycopg2-binary`
2. Set `DATABASE_URL=postgresql://user:password@localhost:5432/project_defense` in your `.env`

---

## 📡 API Reference

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/auth/register` | Register a new user |
| `POST` | `/auth/login` | Login and receive JWT token |
| `GET` | `/auth/me` | Get current user profile |

### Repository Analysis
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/repo/analyze` | Analyze a GitHub repository |
| `GET` | `/repo/projects` | List user's projects |
| `GET` | `/repo/projects/{id}` | Get project details |
| `POST` | `/repo/projects/{id}/analyze` | Re-run full AI analysis |
| `GET` | `/repo/projects/{id}/important-files` | Get important source files |
| `POST` | `/repo/projects/{id}/explain-file` | Explain a file with AI |

### Viva Q&A
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/viva/{project_id}/generate` | Generate viva questions |
| `GET` | `/viva/{project_id}/questions` | List all questions |
| `POST` | `/viva/{project_id}/evaluate-answer` | Evaluate a student answer |
| `GET` | `/viva/{project_id}/sessions` | List viva sessions |
| `GET` | `/viva/session/{session_id}` | Get session details |

### Presentation Scripts
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/presentation/{project_id}/generate` | Generate a presentation script |
| `GET` | `/presentation/{project_id}/scripts` | List all scripts |

### Project Score
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/score/{project_id}/generate` | Generate predicted score |
| `GET` | `/score/{project_id}` | Get existing score |

> **Authentication**: All endpoints except `/auth/register` and `/auth/login` require `Authorization: Bearer <token>`.

---

## 🎨 UI Features

- **Dark / Light Mode** — Toggle in the navbar; preference saved in `localStorage`
- **Toast Notifications** — Success / error / info toasts across all actions
- **Confirmation Modals** — Prevent accidental AI regeneration
- **Loading Skeletons** — Smooth placeholders on all page loads
- **Empty States** — Friendly prompts when no content exists yet
- **Export PDF** — Browser native print dialog for any page
- **Download TXT** — One-click text file downloads for scripts and reports
- **Responsive Design** — Mobile-friendly layouts across all pages

---

## 🧪 Running Tests

```bash
cd backend

# Run all tests
pytest test_app.py -v

# Run with coverage
pytest test_app.py --cov=. --cov-report=term-missing
```

---

## 🏗️ Building for Production

### Backend
```bash
cd backend
uvicorn main:app --host 0.0.0.0 --port 8000 --workers 4
```

### Frontend
```bash
cd frontend
npm run build
# Output: frontend/dist/
```

---

## 🗺️ Roadmap

- [ ] Multi-language presentation script support
- [ ] Server-side PDF generation (WeasyPrint / Playwright)
- [ ] Team collaboration & project sharing
- [ ] Mobile app (React Native)
- [ ] LMS Integration (Moodle / Google Classroom)

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m 'Add your feature'`
4. Push: `git push origin feature/your-feature`
5. Open a Pull Request

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.

---

<div align="center">
  Made with ❤️ for engineering students worldwide.<br/>
  <em>"Preparation is the key to confidence."</em>
</div>
