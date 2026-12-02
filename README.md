# Internship Tracker

A full-stack web application for colleges to manage student internships — applications, faculty approvals, daily/weekly/final reporting, attendance, evaluations, company & drive management, dashboards, and Excel/PDF reporting.

**Stack:** React 19 + Vite + Tailwind (frontend) · Node.js + Express + MySQL 8 (backend) · JWT auth · Nodemailer · Multer.

---

## 1. Project Structure

```
internship-tracker/
├── database.sql              # Full schema + departments seed + views
├── server/                   # Express API
│   ├── config/                (db pool, multer upload config)
│   ├── controllers/           (auth, student, faculty, admin)
│   ├── routes/                (auth, students, faculty, admin)
│   ├── middleware/            (auth/JWT guard, validation, error handler, audit)
│   ├── models/                (one file per table, raw parameterized SQL via mysql2)
│   ├── services/               (email via Nodemailer, Excel/PDF report builder)
│   ├── utils/                  (JWT helpers, response helpers, seed script)
│   └── uploads/                (created automatically: photos, resumes, offer_letters, certificates, reports)
└── client/                   # React app
    └── src/
        ├── components/, layouts/, pages/{auth,admin,faculty,student}/
        ├── context/AuthContext.jsx
        └── services/api.js
```

---

## 2. Installation

### Prerequisites
- Node.js 18+
- MySQL 8

### Steps

```bash
# 1. Create the database schema
mysql -u root -p < database.sql

# 2. Backend
cd server
cp .env.example .env        # then edit DB_PASSWORD, JWT secrets, SMTP creds
npm install
npm run seed                 # inserts demo accounts + sample companies/drives (safe to re-run)
npm run dev                  # http://localhost:5000

# 3. Frontend (new terminal)
cd client
npm install
npm run dev                  # http://localhost:5173 (proxies /api to :5000, see vite.config.js)
```

For production: `npm start` in `/server`, and `npm run build` in `/client` (serve the `dist/` folder with any static host or behind Nginx).

---

## 3. Sample Credentials

All seeded accounts share the password **`Passw0rd!123`**.

| Role    | Email                        |
|---------|-------------------------------|
| Admin   | admin@college.edu             |
| Faculty | ananya.rao@college.edu        |
| Faculty | vikram.shah@college.edu       |
| Student | arjun.mehta@student.edu       |
| Student | priya.nair@student.edu        |
| Student | rohan.gupta@student.edu       |

Passwords are bcrypt-hashed at seed time (not hardcoded in `database.sql`), so they're real, working hashes — not placeholders.

---

## 4. Environment Variables

See `server/.env.example` and `client/.env.example` for the full list (DB connection, JWT secrets, SMTP, upload limits, rate limiting). Nothing will run without a real `DB_PASSWORD` and a random `JWT_SECRET` / `JWT_REFRESH_SECRET`. **Email is optional in development** — if `SMTP_USER`/`SMTP_PASS` are left blank, the API logs what it *would* have sent instead of failing the request.

---

## 5. API Overview

All endpoints are prefixed `/api`. Protected routes require `Authorization: Bearer <accessToken>`.

### Auth (`/api/auth`)
| Method | Path | Description |
|---|---|---|
| POST | `/register` | Student self-registration |
| POST | `/login` | Login (admin/faculty/student) |
| POST | `/forgot-password` | Sends a 6-digit OTP by email |
| POST | `/verify-otp` | Verify OTP before reset |
| POST | `/reset-password` | Reset password with OTP |
| GET | `/me` | Current user + role profile |
| PUT | `/change-password` | Change password (authenticated) |

### Student (`/api/students`, role: student)
Profile (`/me`), photo/resume upload, resume score, recommended drives with AI-style skill match %, apply to a drive, list own internships, daily logs, weekly/final report submission, offer letter & completion certificate upload, attendance view, evaluation view, documents, notifications.

### Faculty (`/api/faculty`, role: faculty)
Profile, assigned students, guided internships, approve/reject internship, view daily logs, review weekly/final reports, mark & view attendance, set evaluation marks, chat with a student.

### Admin (`/api/admin`, role: admin)
Dashboard stats, departments CRUD, students (list/assign guide/placement status/delete), faculty CRUD, companies CRUD, internship drives CRUD, internships (list/approve/reject), documents (list/delete), user accounts (list/activate/deactivate/delete), notifications (to a user/role/everyone), announcements CRUD, audit logs, and **Excel/PDF exports** for student, faculty, company, department, and internship reports (`GET /reports/:type/excel`, `GET /reports/:type/pdf`).

Full route definitions with validation rules are in `server/routes/*.js` — that's the source of truth.

---

## 6. Features implemented

- JWT auth (access + refresh tokens), bcrypt password hashing, role-based route guards
- express-validator on every mutating endpoint; centralized error handler for validation/JWT/MySQL/Multer errors
- helmet, cors, rate limiting, xss-clean, parameterized SQL (no string-concatenated queries) throughout
- Multer file uploads with per-document-type MIME allowlists and size limits (resume, photo, offer letter, certificate, weekly/final reports)
- Nodemailer emails: OTP, registration, approval, rejection, completion
- Dashboards with Chart.js (student/faculty/company counts, internship status breakdown, department distribution, monthly trend)
- Excel (`exceljs`) and PDF (`pdfkit`) report generation — real files, not stubs
- Explainable "AI" features: a skill-overlap match score between a student's skills and a drive's required skills, and a resume completeness score based on section presence. These are transparent heuristics, not trained ML models — see `server/utils/helpers.js`.
- Audit log of admin/faculty mutating actions
- Dark-themed, responsive Tailwind UI with loading spinners, skeleton loaders, and toast notifications (SweetAlert2)

## 7. Known limitations (being upfront)

- **Chat** (faculty ↔ student) is a REST-polling conversation view, not a WebSocket/real-time channel.
- The **"AI recommendation"** features are deliberately simple, explainable heuristics rather than a trained model — appropriate for a college internship tracker, but worth knowing before you market it as "AI-powered."
- This code was written and syntax-checked in a sandboxed environment **without network access**, so `npm install` and a live MySQL connection could not be exercised here. Every backend route was cross-checked against its controller and model methods programmatically, and all frontend files were brace/paren-balance checked, but you should run it locally and file an issue (with the stack trace) if anything doesn't come up cleanly — happy to fix on the spot.
