# Smart Digital Ownership & Recovery Platform (SDORP)

Securely register assets, generate ownership QR codes, and enable privacy-first recovery messaging between finders and owners.

## Stack
- Backend: Python, Flask, PyMongo, JWT, bcrypt, qrcode, optional SMTP
- Frontend: React (Vite), Tailwind CSS, React Router, Axios, qrcode.react
- Database: MongoDB Atlas

## Quick Start
```bash
# Backend (run from project root)
python -m venv venv && venv/Scripts/activate  # Windows PowerShell
pip install -r backend/requirements.txt
copy backend\\.env.example backend\\.env
python -m backend.app

# Frontend (new shell)
cd frontend
npm install
npm run dev
```

Default URLs (development):
- API: `http://localhost:5000`
- Web: `http://localhost:5173`

Note: In production, QR codes use relative URLs or `FRONTEND_BASE_URL` environment variable.

## Environment
Backend `.env` keys (see `backend/.env.example`):
- `MONGO_URI` (required - MongoDB connection string)
- `JWT_SECRET` (required - change in production)
- `PORT` (default 5000)
- `FRONTEND_BASE_URL` (optional - for QR code generation, defaults to relative URLs)
- `EMAIL_ENABLED` (`true|false`)
- `SMTP_HOST|SMTP_PORT|SMTP_USER|SMTP_PASS|EMAIL_FROM`

Frontend `.env` keys (see `frontend/.env.example`):
- `VITE_API_URL` (default: `/api` for production, uses proxy in dev)
- `VITE_FRONTEND_URL` (optional - for QR code display)

## API Overview
- `POST /api/auth/register` – name, email, password
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/items` – create item
- `GET /api/items` – list owner items
- `GET /api/items/:id` – item + messages
- `PUT /api/items/:id/status` – lifecycle transitions
- `GET /api/items/:id/qr` – download QR PNG
- Public scan: `GET /api/public/items/:qr_token`
- Public message: `POST /api/public/items/:qr_token/message`

Lifecycle: `REGISTERED → ACTIVE → REPORTED_LOST → FOUND → VERIFIED → CLOSED`

## Feature Highlights
- JWT auth + protected routes
- Item history tracking + status guardrails
- QR generation linked to public scan URL
- Stranger-to-owner messaging stored in Mongo; optional email alert
- Responsive SaaS-style UI with dashboards, cards, and badges

## Testing Flows
1. Register & login
2. Create an item
3. Download QR from item detail
4. Open `/scan/{qr_token}` (from item view) and send message
5. Confirm message appears in owner item view

## Production Notes
- Set strong `JWT_SECRET`
- Keep `EMAIL_ENABLED=false` if SMTP not configured
- Configure HTTPS + CORS allowlist if hosting separately
- Ensure MongoDB IP/network rules allow the backend

