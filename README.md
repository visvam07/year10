# MathsApp - Year 10 GCSE Maths Learning Platform

A web app that makes GCSE Maths fun for kids aged 11+. Students practise topics through interactive quizzes with instant feedback, earn XP, level up, collect badges, and compete on leaderboards.

Built around the **Year 10 (Key Stage 4)** curriculum covering all major exam boards (AQA, Edexcel, OCR), with both **Foundation** and **Higher** tier support.

## Features

- **5 curriculum domains**: Number, Algebra, Ratio & Proportion, Geometry & Measures, Probability & Statistics
- **Parameterised question templates**: Every question generates infinite variations — no two quizzes are the same
- **Instant feedback**: See if you're right or wrong immediately, with worked solutions rendered in LaTeX (KaTeX)
- **Gamification**: XP points, levels with titles ("Maths Newbie" to "GCSE Legend"), daily streaks, 20+ badges, leaderboards
- **Foundation & Higher tiers**: Students see questions appropriate to their tier
- **Admin-managed accounts**: Admin creates and manages student accounts
- **Progressive learning**: Topics unlock as students demonstrate mastery of prerequisites
- **Responsive design**: Works on desktop, tablet, and mobile

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Python 3.12, FastAPI, SQLAlchemy 2.0 (async), Alembic |
| Database | PostgreSQL 16 |
| Frontend | React 19, TypeScript, Vite 6, Tailwind CSS v4 |
| Math rendering | KaTeX |
| State management | Zustand + TanStack Query v5 |
| Auth | JWT (access + refresh tokens) |
| Deployment | Docker Compose |

## Quick Start

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose

### Run with Docker Compose

```bash
# Clone the repo
git clone <repo-url>
cd year10

# Copy the example env file
cp .env.example .env
# Edit .env if you want to change passwords/secrets

# Start everything (Postgres + Backend + Frontend)
docker compose up --build
```

The app will be available at:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs

Default admin login: **admin** / **admin123** (change this in `.env`)

### Development Mode (with hot reload)

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up
```

This mounts source code as volumes for live reloading:
- Frontend dev server: http://localhost:5173 (Vite HMR)
- Backend: http://localhost:8000 (uvicorn --reload)

## Project Structure

```
year10/
├── backend/
│   ├── app/
│   │   ├── api/v1/          # Route handlers (auth, quiz, admin, etc.)
│   │   ├── core/            # Security, constants, exceptions
│   │   ├── models/          # SQLAlchemy ORM models
│   │   ├── schemas/         # Pydantic request/response models
│   │   ├── services/        # Business logic (question engine, XP, etc.)
│   │   └── seed/            # Curriculum YAML + question templates + loader
│   ├── alembic/             # Database migrations
│   └── tests/
├── frontend/
│   └── src/
│       ├── api/             # API client
│       ├── components/      # Reusable UI (math renderer, quiz, gamification)
│       ├── pages/           # Route-level pages
│       ├── stores/          # Zustand state stores
│       └── types/           # TypeScript type definitions
├── docker-compose.yml       # Production compose
├── docker-compose.dev.yml   # Development overrides
└── .env.example             # Environment variables template
```

## How It Works

### Question Engine

Questions are defined as **YAML templates** with randomised parameters:

```yaml
- id: "fractions-add"
  question_type: "numeric"
  difficulty: 2
  prompt_template: "Work out $\\frac{{{a}}}{{{b}}} + \\frac{{{c}}}{{{d}}}$"
  param_schema:
    a: { type: "int", min: 1, max: 5 }
    b: { type: "choice", values: [2, 3, 4, 5, 6] }
    constraints: ["a < b", "b != d"]
  answer_formula: "simplify(Fraction(a,b) + Fraction(c,d))"
  hint_template: "Find a common denominator."
  solution_template: "Step-by-step worked solution..."
```

The engine generates random parameters, computes correct answers using Python's `fractions.Fraction`, and for MCQ questions produces distractors based on common student mistakes.

### Gamification

- **XP**: 10-60 XP per correct answer (scaled by difficulty), with streak bonuses and speed bonuses
- **Levels**: Increasing XP thresholds with fun titles
- **Streaks**: Daily practice streaks with milestone rewards
- **Badges**: Earned for milestones, streaks, mastery, performance, and special achievements
- **Leaderboard**: Weekly, monthly, and all-time rankings

### Curriculum Coverage

All Year 10 GCSE topics across 5 domains, with subtopics tagged as Foundation, Higher, or Both:

| Domain | Topics | Example Subtopics |
|--------|--------|-------------------|
| Number | 9 | Fractions, BIDMAS, Percentages, Standard Form, Surds (H) |
| Algebra | 9 | Linear Equations, Expanding/Factorising, Quadratics, Sequences |
| Ratio & Proportion | 4 | Simplifying Ratios, Direct/Inverse Proportion, Speed/Density |
| Geometry | 8 | Angles, Pythagoras, Trigonometry, Transformations, Circle Theorems (H) |
| Probability & Stats | 4 | Basic Probability, Tree Diagrams, Averages, Histograms (H) |

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `POSTGRES_DB` | Database name | `mathsapp` |
| `POSTGRES_USER` | Database user | `mathsapp` |
| `POSTGRES_PASSWORD` | Database password | `changeme_in_production` |
| `SECRET_KEY` | JWT signing key | (required) |
| `ADMIN_USERNAME` | Default admin username | `admin` |
| `ADMIN_PASSWORD` | Default admin password | `admin123` |
| `CORS_ORIGINS` | Allowed CORS origins | `http://localhost:5173` |

## API Overview

All endpoints are under `/api/v1/`. Full interactive docs at `/docs`.

- `POST /auth/login` — Login, returns JWT tokens
- `GET /curriculum/domains` — List all domains with topics and subtopics
- `POST /quiz/start` — Start a quiz session
- `POST /quiz/{id}/answer` — Submit an answer (instant feedback)
- `POST /quiz/{id}/complete` — Finish quiz, get XP summary
- `GET /gamification/profile` — XP, level, streak
- `GET /gamification/badges` — All badges (earned + locked)
- `GET /gamification/leaderboard` — Rankings
- `POST /admin/students` — Create student account (admin only)

## Roadmap

- [ ] Topic prerequisite unlock system (DAG-based progressive learning)
- [ ] Daily challenge mode
- [ ] Activity heatmap (GitHub-style contribution graph)
- [ ] Spaced repetition for revision
- [ ] Expression answer type with algebraic equivalence checking
- [ ] More question templates (target: 200+)
- [ ] Payment gateway integration
- [ ] Multi-year support (Year 7-11)
- [ ] PWA / offline support

## Licence

Private — all rights reserved.
