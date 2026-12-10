# KarmChakra — Frontend (Next.js)

This is the Next.js (App Router) rewrite of the original static `karmchakra_homepage`
HTML/CSS/JS site. The FastAPI backend and the PostgreSQL schema are unchanged — the
frontend talks to the same API at `http://127.0.0.1:8000`.

## Stack

- **Next.js 16** (App Router, Turbopack) + **React 19** + **TypeScript**
- **Bootstrap 5.3** for the layout grid, plus the original design system (`src/styles/style.css`)
- **Motion** for ReactBits animations
- **ReactBits** UI components (adapted, MIT licence):
  `GradientText`, `SpotlightCard`, `StarBorder`, `BlurText`, `CountUp`,
  `AnimatedContent`, `ShinyText` — all in `src/components/reactbits/`.

## Run

```bash
cd frontend
npm install
npm run dev        # http://localhost:3100
```

Production build:

```bash
npm run build
npm start          # http://localhost:3100
```

The API base URL defaults to `http://127.0.0.1:8000`. Override it with an
environment variable if needed:

```bash
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000
```

> Port 3100 is used because 3000/3001 are often occupied by other local apps.

## Folder structure

```
frontend/
├─ public/
│  └─ assets/                  # chakra art, guru image, login mandala, logo
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx            # html shell, fonts, global CSS
│  │  ├─ page.tsx              # (site group) homepage
│  │  ├─ (site)/
│  │  │  ├─ layout.tsx         # shared navbar
│  │  │  ├─ login/             # auth (login + signup)
│  │  │  ├─ profile/           # profile dashboard
│  │  │  ├─ karmguru/          # Karma Guru chat
│  │  │  ├─ seva/              # Seva Karma activity logger
│  │  │  └─ karmas/
│  │  │     ├─ [domain]/       # karma detail + activity dashboards
│  │  │     └─ prakriti/log/   # Prakriti tree + emergency dashboard
│  │  ├─ karma/page.tsx        # legacy ?domain= redirect
│  │  └─ not-found.tsx
│  ├─ components/
│  │  ├─ reactbits/            # ReactBits components
│  │  ├─ home/                 # hero, karma grid, impact grid
│  │  ├─ dashboard/            # activity, jeeva, plant-tree dashboards
│  │  ├─ login/                # auth form
│  │  ├─ profile/              # profile view
│  │  └─ karmguru/             # chat UI
│  ├─ lib/
│  │  ├─ api.ts                # API base, fetch helper, session, media URLs
│  │  ├─ karma.ts              # karma domains + collective impact data
│  │  └─ activity-config.ts    # activity dashboards (Arogya/Samaj/Suraksha/Vidya/Seva)
│  └─ styles/
│     ├─ style.css             # original design system
│     ├─ reactbits.css         # ReactBits component styles
│     ├─ app.css               # Next.js integration + fixes
│     └─ *.scoped.css          # legacy page CSS scoped to page wrapper classes
```

## Routes

| Route | Page |
| --- | --- |
| `/` | Homepage (hero, six karmas, collective impact) |
| `/karmas/[domain]` | Karma detail (`prakriti`, `jeeva`, `suraksha`, `samaj`, `arogya`, `vidya`) |
| `/karmas/prakriti/log` | Plant tree + environmental emergency reporting (real API) |
| `/karmas/jeeva/log` | Feed / rescue / adopt / animal history (real API) |
| `/karmas/arogya/log`, `/karmas/samaj/log`, `/karmas/suraksha/log`, `/karmas/vidya/log` | Activity logging dashboards |
| `/seva` | Seva Karma activity logger |
| `/login` | Login + signup |
| `/profile` | Profile, six karmas, activity, badges |
| `/karmguru` | Karma Guru chat |
| `/karma?domain=x` | Legacy redirect to `/karmas/x` |

Legacy `.html` URLs from the static site are redirected in `next.config.ts`.

## Notes

- Authentication still uses the backend JWT in `localStorage`/`sessionStorage`.
- Uploads and photos are still served by FastAPI (`/uploads/...`).
- The mock activity forms (Arogya, Samaj, Suraksha, Vidya, Seva) keep the original
  client-side submission behaviour; Prakriti and Jeeva use the real API.
