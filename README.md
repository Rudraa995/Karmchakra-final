# KarmaChakra

An AI-powered platform that recognizes, verifies and rewards real-world good karma.
This repository contains a **FastAPI + PostgreSQL backend** and a **Next.js frontend**.

## Structure

```
Karmchakra-final/
├─ backend/        # FastAPI app, SQLAlchemy models, API routes, tests
├─ frontend/       # Next.js frontend (App Router + ReactBits UI)
├─ requirements.txt
└─ .env.example
```

## Backend (unchanged API & database)

1. Copy `.env.example` to `.env` and set `DATABASE_URL` and `SECRET_KEY`.
2. Install dependencies and start the API:

```bash
pip install -r requirements.txt
cd backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

API docs: http://127.0.0.1:8000/docs

## Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3100

The frontend expects the API at `http://127.0.0.1:8000` (configurable with
`NEXT_PUBLIC_API_BASE_URL`).

See [`frontend/README.md`](frontend/README.md) for the folder structure and route map.

## Tests

```bash
cd backend
python -m pytest -q
```
