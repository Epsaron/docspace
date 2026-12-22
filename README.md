# DocSpace — Collaborative Document Workspace

DocSpace is a full-stack collaborative document workspace inspired by Google Docs, Notion, and Linear. It provides secure authentication, TipTap rich-text editing with MongoDB JSON persistence, `.txt` / `.md` file imports, soft-delete Trash recovery, and role-based document sharing enforced on the backend API.

---

## Features

- **Authentication & Profile**
  - Register, login, persistent JWT session (`GET /api/auth/me`), logout, and editable display name (`/profile`).
  - Bcrypt password hashing (`bcryptjs`) and strict Zod validation.
  - Forgot Password UI with an explicit Scope Notice documenting that outbound email delivery is not configured in this environment.
- **Dashboard**
  - Clean SaaS sidebar with **My Documents**, **Shared with Me**, **Recent Documents**, **Trash**, **User Profile**, and **Logout**.
  - Instant search by title, Grid/Table view toggle, ownership & access badges (`Owner`, `Editor`, `Viewer`), relative timestamps, and empty states.
- **Document Management & Rich-Text Editor**
  - Full CRUD backed by MongoDB Atlas (`docspace` database).
  - TipTap editor storing structured **TipTap JSON** (not plain text).
  - Toolbar: Undo, Redo, Normal Paragraph, H1, H2, H3, Bold, Italic, Underline, Strikethrough, Alignment (Left/Center/Right/Justify), Bullet List, Numbered List, Blockquote, Clear Formatting.
  - Debounced autosave (`1.1s`) with `Saved / Unsaved / Saving / Retry` status, `Ctrl+S` / `Cmd+S` shortcut, `beforeunload` warning, and back-navigation flush check.
  - Word count, `.txt` export, and print support.
- **File Upload & Import**
  - Supports **`.txt`** and **`.md`** files up to **2 MB**.
  - Validates extension, MIME type, file size, empty files, and binary null bytes.
  - Converts Markdown directly into structured TipTap JSON (no raw HTML injection) and opens the imported document in the editor.
- **Document Sharing & Permissions**
  - Opens a Share Document modal listing **all eligible registered users** fetched dynamically from MongoDB (`GET /api/users`, excluding the current user and never exposing sensitive fields).
  - Filter registered users by name, username, or email, select a recipient, assign **Viewer** or **Editor**, and share via validated MongoDB user ID (`recipientId`).
  - Prevents duplicate sharing, handles empty/error/loading states cleanly, updates the **People with access** list immediately, and supports role changes and instant revocation.
  - Roles strictly enforced on the backend API:
    - **Owner**: Read, edit, rename, share, update permissions, revoke access, delete/restore.
    - **Editor**: Read and edit content only. Cannot rename, manage shares, or delete.
    - **Viewer**: Read-only access. Toolbar is hidden and backend rejects edits (`403 Forbidden`).
  - Permanent deletion cascades and removes associated `Share` records.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS, React Router DOM v7, TipTap, Axios, Lucide React |
| **Backend** | Node.js (ESM), Express.js, Mongoose ODM, JWT, bcryptjs, Multer v2, Zod, Helmet, CORS |
| **Database** | MongoDB Atlas (database name: `docspace`) |
| **Testing** | Vitest, React Testing Library, Supertest, `mongodb-memory-server` |

---

## Project Structure

```text
DocSpace/
├── client/                  # React + Vite frontend
│   ├── src/
│   │   ├── components/      # common/, dashboard/, editor/, layout/
│   │   ├── context/         # AuthContext, ToastContext
│   │   ├── hooks/           # useDebounce, useDocumentAutosave
│   │   ├── layouts/         # DashboardLayout
│   │   ├── pages/           # Login, Register, ForgotPassword, Dashboard, Editor, Profile, NotFound
│   │   ├── services/        # Axios client & API service wrappers
│   │   ├── tests/           # Vitest + React Testing Library specs
│   │   └── utils/           # Formatting & TipTap helpers
│   ├── .env.example
│   └── vercel.json
├── server/                  # Express + Mongoose backend
│   ├── src/
│   │   ├── config/          # env validation & MongoDB connection (dbName: docspace)
│   │   ├── controllers/     # HTTP controllers
│   │   ├── middleware/      # auth, documentAuth, validate, upload, error handling
│   │   ├── models/          # User, Document, Share
│   │   ├── routes/          # auth, document, user, health
│   │   ├── services/        # Business logic separated from controllers
│   │   ├── utils/           # ApiError, asyncHandler, tiptap parser, seed script
│   │   └── validators/      # Zod schemas
│   ├── tests/               # Supertest + Vitest integration tests
│   └── .env.example
├── render.yaml              # Render backend blueprint
├── ARCHITECTURE.md
├── AI_WORKFLOW.md
├── SUBMISSION.md
└── WALKTHROUGH_URL.txt
```

---

## Prerequisites

- **Node.js** `>= 18.0.0` (tested on Node `v24.14.0`)
- **npm** `>= 9`
- A **MongoDB Atlas** cluster (or local MongoDB instance) for running the live app. Automated backend tests use an isolated in-memory MongoDB server and do not require Atlas credentials.

---

## Installation & Local Development Setup

### 1. Install dependencies

```bash
npm run install:all
```

Or individually:

```bash
npm --prefix server install
npm --prefix client install
```

### 2. Configure MongoDB Atlas

1. Create a free M0 cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user with read/write access.
3. Under **Network Access**, allow your IP address (or `0.0.0.0/0` for Render/cloud deployments).
4. Copy the connection string (Driver: Node.js). The backend explicitly pins the database name to `docspace`.

### 3. Configure environment variables

Copy the example files and fill in your values (never commit `.env` files):

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

**`server/.env`:**
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/docspace?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_strong_random_secret_at_least_16_chars
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
NODE_ENV=development
MAX_UPLOAD_SIZE_MB=2
```

**`client/.env`:**
```env
VITE_API_URL=http://localhost:5000/api
```

### 4. (Optional) Seed sample demo accounts

Once `server/.env` points to your MongoDB Atlas cluster, run:

```bash
npm --prefix server run seed
```

This idempotently creates the following demo users and a shared sample document (`Q1 Product Roadmap`):
- `alex@docspace.dev` / `Password123!` (Owner)
- `maya@docspace.dev` / `Password123!` (Editor)
- `jordan@docspace.dev` / `Password123!` (Viewer)

> Note: These demo accounts exist **only after** you run the seed script against your own MongoDB database. They are not pre-seeded on any remote server.

### 5. Run frontend and backend

In two terminals:

```bash
# Terminal 1 — Backend API (http://localhost:5000)
npm run dev:server

# Terminal 2 — Frontend Vite Dev Server (http://localhost:5173)
npm run dev:client
```

Verify the API health endpoint at `http://localhost:5000/api/health`.

---

## Automated Testing

Run both test suites from the project root:

```bash
npm test
```

Or run them separately:

```bash
# Backend API integration tests (Vitest + Supertest + mongodb-memory-server)
npm run test:server

# Frontend component tests (Vitest + React Testing Library)
npm run test:client
```

### Latest Verified Test Results
- **Backend (`server/`)**: **4 test files passed, 15/15 tests passed**
  - `auth.test.js` (5 tests): register/hash/no password leak, duplicate email rejection, validation errors, login/wrong password, `/api/auth/me` protection.
  - `documents.test.js` (4 tests): create/read/update/rename/search TipTap JSON, unauthorized private document blocking (`403`), Trash/restore/permanent delete, malformed ID validation (`400`).
  - `sharing.test.js` (3 tests): share & list in Shared with Me, viewer read-only enforcement, editor upgrade/edit/block rename+share/revoke, cascade share cleanup on permanent delete.
  - `import.test.js` (3 tests): `.md` → TipTap JSON import, `.txt` import, unsupported `.pdf` rejection (`400`).
- **Frontend (`client/`)**: **3 test files passed, 7/7 tests passed**
  - `LoginPage.test.jsx` (3 tests), `DashboardPage.test.jsx` (2 tests), `ShareModal.test.jsx` (2 tests).

---

## Production Build & Deployment Readiness

Build the frontend production bundle:

```bash
npm run build
```

### Deploying on Render (Frontend + Backend) & MongoDB Atlas

The included [`render.yaml`](./render.yaml) blueprint configures both services on Render:

1. **Database (MongoDB Atlas)**:
   - Under **Network Access**, allow connections from Render (e.g., `0.0.0.0/0` for dynamic free-tier outbound IPs, paired with strong database user credentials).
   - Verify your database user has Read/Write access to the `docspace` database.
2. **Backend (`docspace-api` — Render Web Service)**:
   - Root Directory: `server`
   - Build Command: `npm ci --omit=dev`
   - Start Command: `npm start`
   - Health Check Path: `/api/health`
   - Environment Variables: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET` (auto-generated by blueprint), `JWT_EXPIRES_IN=7d`, `CLIENT_URL` (your Static Site URL, no trailing slash), `MAX_UPLOAD_SIZE_MB=2`.
   - Do not hardcode `PORT`; Render injects it automatically.
3. **Frontend (`docspace-web` — Render Static Site)**:
   - Root Directory: `client`
   - Build Command: `npm ci && npm run build`
   - Publish Directory: `dist`
   - Rewrite Rule: `/*` → `/index.html` (`Rewrite`, pre-configured in `render.yaml`) so client-side routes work on refresh.
   - Environment Variable (build-time): `VITE_API_URL=https://<your-backend-service>.onrender.com/api` (must include `/api`; trigger a frontend rebuild after changing it).
4. **Post-deploy wiring**:
   - After both services deploy, set `CLIENT_URL` on `docspace-api` to the exact `docspace-web` URL, and set `VITE_API_URL` on `docspace-web` to `<docspace-api URL>/api` and redeploy the static site.
   - Verify `GET https://<your-backend-service>.onrender.com/api/health` returns `200` with `"database": "connected"`.

### File Upload Persistence & Known Limitations

- **No local disk persistence required**: Uploaded `.txt`/`.md` files are buffered in memory via Multer (`memoryStorage()`), converted directly into TipTap JSON, and persisted in MongoDB Atlas. If binary file attachments (images, PDFs, DOCX) are added in the future, configure an external object store (e.g., AWS S3, Cloudflare R2, or Cloudinary) instead of Render's ephemeral disk.
- **Forgot Password**: UI-only with a documented Scope Notice; no outbound email provider is configured.
- **Real-time co-editing**: Uses REST debounced autosave rather than WebSockets/CRDTs.
- **Windows DNS SRV note**: If a local Windows network refuses `mongodb+srv://` lookups (`querySrv ECONNREFUSED`), use the standard non-SRV MongoDB Atlas replica-set URI in `server/.env`.

---

## API Reference

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Service and MongoDB status check |
| `POST` | `/api/auth/register` | Public | Register a new user |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT |
| `GET` | `/api/auth/me` | Auth | Get current user profile |
| `PATCH` | `/api/auth/me` | Auth | Update current user's name |
| `GET` | `/api/users` | Auth | List eligible registered users (excludes current user, optional `?search=`) |
| `GET` | `/api/users/search?q=` | Auth | Search registered users by name or email (backwards compatible) |
| `POST` | `/api/documents` | Auth | Create a blank document |
| `POST` | `/api/documents/import` | Auth | Import `.txt` or `.md` file |
| `GET` | `/api/documents` | Auth | List owned documents (supports `?search=`) |
| `GET` | `/api/documents/shared-with-me` | Auth | List documents shared with current user |
| `GET` | `/api/documents/recent` | Auth | List recent owned + shared documents |
| `GET` | `/api/documents/trash` | Auth | List trashed owned documents |
| `DELETE` | `/api/documents/trash` | Auth | Permanently empty Trash |
| `GET` | `/api/documents/:id` | Owner / Editor / Viewer | Fetch document + role |
| `PUT` | `/api/documents/:id` | Owner / Editor | Save TipTap JSON content |
| `PATCH` | `/api/documents/:id/rename` | Owner | Rename document |
| `PATCH` | `/api/documents/:id/restore` | Owner | Restore document from Trash |
| `DELETE` | `/api/documents/:id` | Owner | Move to Trash (or `?permanent=true` to delete forever) |
| `POST` | `/api/documents/:id/share` | Owner | Share document by `recipientId` (or `email`) and `permission` |
| `GET` | `/api/documents/:id/shares` | Owner | List collaborators for a document |
| `PATCH` | `/api/documents/:id/shares/:shareId` | Owner | Update collaborator permission |
| `DELETE` | `/api/documents/:id/shares/:shareId` | Owner | Revoke collaborator access |
