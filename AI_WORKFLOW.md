# AI-Assisted Engineering Workflow (`AI_WORKFLOW.md`)

This document describes how AI assistance was used during the development of **DocSpace**, which suggestions were refined or rejected, and how the implementation was verified manually and automatically.

## 1. Tools Used

- **Antigravity AI Coding Assistant** (running inside the workspace IDE with terminal, file editing, and test execution tools).

## 2. Tasks Accelerated by AI

- **Scaffolding & boilerplate**: Generating the clean separated folder structure (`config`, `models`, `validators`, `middleware`, `services`, `controllers`, `routes` on the backend; `components`, `layouts`, `pages`, `context`, `hooks`, `services`, `utils` on the frontend).
- **Schema & API validation**: Drafting Zod request schemas and Mongoose models with consistent response envelopes and error normalization.
- **TipTap integration**: Building the rich-text editor toolbar, active state bindings, CSS typography rules for the paper editing canvas, and the structured `.txt` / `.md` → TipTap JSON converter.
- **UI polish**: Creating reusable Tailwind design-system primitives (`Button`, `Input`, `Modal`, `ConfirmModal`, `Avatar`, `Badge`, `EmptyState`, `ToastContext`) and responsive sidebar/mobile drawer layouts.
- **Automated tests**: Drafting isolated backend integration tests (Supertest + Vitest + `mongodb-memory-server`) and frontend component tests (Vitest + React Testing Library).
- **Documentation**: Producing initial structured drafts of `ARCHITECTURE.md`, `README.md`, and `SUBMISSION.md`.

## 3. Suggestions Modified or Rejected

| Initial Option / Suggestion | Decision | Reason |
| :--- | :--- | :--- |
| **`multer` 1.x default install** | **Upgraded to `multer@2.x`** | npm flagged deprecation and known vulnerabilities in Multer 1.x; upgrading immediately improved upload security hygiene. |
| **Hardcoding demo JWT secrets / fallback keys** | **Rejected** | Runtime config strictly requires `JWT_SECRET` (min 16 chars) and `MONGODB_URI` via Zod environment validation; test-only secret exists solely inside `vitest.config.js`. |
| **Markdown import via HTML string (`dangerouslySetInnerHTML`)** | **Rejected** | Replaced with a pure parser emitting structured TipTap JSON nodes (`heading`, `bulletList`, `orderedList`, `blockquote`, `codeBlock`, inline marks) to eliminate XSS vectors. |
| **Frontend-only read-only checks for Viewers** | **Rejected** | Implemented `requireDocumentAccess` middleware on every backend route and explicitly blocked `title` mutation for editors inside `document.service.js`. |
| **Claiming DOCX import or fake email reset delivery** | **Rejected** | Scoped imports strictly to `.txt` and `.md` with clear UI validation, and labeled Forgot Password honestly with a Scope Notice explaining that outbound email is not configured. |
| **Saving TipTap editor content directly on mount** | **Fixed via `hydratedRef` guard** | Prevented spurious autosave `PUT` requests firing immediately after `editor.commands.setContent(...)` hydrated a loaded document. |
| **Storing raw Mongoose documents without soft-delete cleanup** | **Enhanced with Trash + cascade delete** | Permanent deletes remove associated `Share` records so no orphaned permissions remain in MongoDB. |

## 4. Verification & Testing Process

- Backend REST API and authorization rules verified against a real MongoDB instance in memory using `mongodb-memory-server`, covering registration/login, duplicate email prevention, document CRUD + TipTap JSON persistence, unauthorized access rejection (`403`), viewer read-only enforcement, editor rename blocking, sharing lifecycle (share → upgrade → revoke), Trash/restore/permanent delete cascade, and `.txt`/`.md`/unsupported file imports.
- Frontend components verified with Vitest + React Testing Library covering login validation/errors, dashboard empty vs. owned/shared rendering, and ShareModal invite/update/revoke workflows.
- Production Vite bundle built (`npm run build`) to catch compilation, bundling, and import errors early.
- Any external steps requiring private user credentials (MongoDB Atlas connection string, Render/Vercel deployment, recorded walkthrough video) are explicitly left unfabricated with clear setup instructions.

## 5. Engineering Judgment Applied

- Prioritized **correctness, security, and complete end-to-end flows** over flashy but brittle extras (such as mock real-time cursors or unverified DOCX parsers).
- Kept **route ordering** safe in Express (`/shared-with-me`, `/recent`, `/trash`, `/import` registered before `/:id`).
- Built **data-loss protection** into `useDocumentAutosave` (snapshot restoration on failed save, retry button, `beforeunload` warning, flush before back-navigation).
- Maintained **honest status reporting** in docs: no fabricated test results, demo accounts, deployment URLs, or video links.
