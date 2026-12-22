# Submission Summary — DocSpace

## Project Description

**DocSpace – Collaborative Document Workspace** is a full-stack SaaS-style document editor built with React, Vite, Tailwind CSS, TipTap, Node.js, Express.js, Mongoose, and MongoDB Atlas. It supports secure JWT authentication, rich-text document authoring stored as structured TipTap JSON, `.txt`/`.md` file import, Trash recovery, and backend-enforced role-based document sharing (`Owner`, `Editor`, `Viewer`).

## Live Deployment URL

- **Frontend (Render Static Site)**: _Not deployed yet — blueprint configured in `render.yaml` (`docspace-web`)._
- **Backend API (Render Web Service)**: _Not deployed yet — blueprint configured in `render.yaml` (`docspace-api`)._

## Source Code Location

- Local workspace: `DocSpace/` (`client/` and `server/`).
- Remote Git repository: _Add repository URL after pushing._

## Demo Credentials

No remote database is pre-seeded. Once you configure `server/.env` with your MongoDB Atlas URI and run `npm --prefix server run seed`, the following demo accounts will be created:

| Role on Sample Doc | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| Owner | Alex Morgan | `alex@docspace.dev` | `Password123!` |
| Editor | Maya Chen | `maya@docspace.dev` | `Password123!` |
| Viewer | Jordan Rivera | `jordan@docspace.dev` | `Password123!` |

## Implemented Functionality

- [x] User registration, login, JWT persistence across refresh, logout, profile editing
- [x] Forgot Password UI with explicit scope documentation (no outbound email provider configured)
- [x] Dashboard with sidebar navigation (My Documents, Shared with Me, Recent Documents, Trash, Profile, Logout)
- [x] Search by title, Grid/Table toggle, ownership badges, empty states, loading/error states
- [x] Complete document CRUD persisted in MongoDB (`docspace` database)
- [x] Trash soft-delete, restore, empty trash, and cascade deletion of share records
- [x] TipTap rich-text editor with all required formatting tools, keyboard shortcuts, and JSON persistence
- [x] Debounced autosave (`1.1s`) with `Saved / Unsaved / Saving / Retry` status, `Ctrl+S`, and accidental loss protection
- [x] `.txt` and `.md` file upload/import (Multer v2, 2 MB limit, binary/type validation, XSS-safe TipTap JSON conversion)
- [x] Real document sharing modal with email lookup, role selection (`viewer`/`editor`), role update, and instant revoke
- [x] Strict backend authorization middleware preventing URL-ID tampering and viewer edits
- [x] Export to `.txt` and print support in editor
- [x] Automated test suites verified passing (`15/15` backend tests, `7/7` frontend tests)
- [x] Production frontend build verified passing (`npm run build`)
- [x] Deployment readiness files (`render.yaml` with both Web Service & Static Site + SPA rewrite, `/api/health`, sanitized `.env.example` files)
- [x] Documentation (`README.md`, `ARCHITECTURE.md`, `AI_WORKFLOW.md`, `SUBMISSION.md`, `WALKTHROUGH_URL.txt`)

## Known Limitations

- **Deployment**: Not yet deployed to Render (blueprint is ready; connect your Git repository and supply Atlas/Render env vars).
- **Email delivery**: Forgot Password is UI-only with a documented Scope Notice; no SMTP/Resend/SendGrid provider is configured.
- **No real-time co-editing**: Uses REST debounced autosave rather than WebSockets/CRDTs, matching the prioritized assessment scope.
- **Import formats**: Intentionally limited to `.txt` and `.md` (max 2 MB); `.docx` and `.pdf` are rejected with clear validation errors.
- **Walkthrough video**: Placeholder present in `WALKTHROUGH_URL.txt` pending actual recording.

## Future Improvements

- Real-time collaborative editing and presence indicators via Yjs / WebSockets.
- Document version history and side-by-side diff restoration.
- Production email delivery for password resets and sharing invitation notifications.
- Folder hierarchy / tags and starred documents.
- End-to-end Playwright browser tests running in CI against a live preview stack.
