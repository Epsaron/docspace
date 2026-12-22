# DocSpace — System Architecture

## 1. High-Level Overview

DocSpace follows a clean, decoupled client–server REST architecture designed for clarity, security, and maintainability:

```mermaid
flowchart LR
    User["User Browser"] --> Client["React + Vite Client\n(Vercel)"]
    Client -->|"REST JSON + Bearer JWT\n(Axios)"| API["Express.js API Server\n(Render)"]
    API --> Auth["JWT Auth &\nZod Validation"]
    API --> Authz["Document Access\nMiddleware"]
    API --> Import["Multer Memory Upload\n+ Safe MD/TXT Parser"]
    API --> DB[("MongoDB Atlas\nDatabase: docspace")]
```

- **Frontend (`client/`)**: React 18 SPA powered by Vite, Tailwind CSS, React Router v7, Axios, Lucide icons, and TipTap rich-text editor.
- **Backend (`server/`)**: Node.js (ESM) + Express.js REST API using Mongoose ODM, Zod request validation, bcryptjs password hashing, JWT authentication, Multer memory storage for imports, Helmet security headers, and strict CORS.
- **Database**: MongoDB Atlas (database name explicitly pinned to `docspace` in `server/src/config/db.js`).

## 2. Frontend–Backend Communication

- All requests go through a centralized Axios instance (`client/src/services/api.js`) configured with `VITE_API_URL`.
- An Axios request interceptor attaches `Authorization: Bearer <token>` from `localStorage`.
- An Axios response interceptor catches `401 Unauthorized` responses on protected calls, clears expired tokens, and fires a `docspace:unauthorized` window event so `AuthContext` logs the user out cleanly.
- During local development, Vite proxies `/api` to `http://localhost:5000`, while production builds point directly to the deployed Render API URL via `VITE_API_URL`.
- All API responses follow a consistent JSON envelope:
  - Success: `{ success: true, message?, data: { ... } }`
  - Error: `{ success: false, message, errors?: [{ field, message }] }`

## 3. Database Schema

Three Mongoose collections model all application state:

```mermaid
erDiagram
    USER ||--o{ DOCUMENT : owns
    USER ||--o{ SHARE : shares
    USER ||--o{ SHARE : receives
    DOCUMENT ||--o{ SHARE : "shared via"

    USER {
        ObjectId _id
        string name
        string email UK
        string password "bcrypt hash (select: false)"
        date createdAt
        date updatedAt
    }

    DOCUMENT {
        ObjectId _id
        string title
        mixed content "TipTap JSON (type: doc)"
        ObjectId owner FK
        ObjectId lastEditedBy FK
        boolean isTrashed
        date trashedAt
        string preview
        number wordCount
        string sourceFile
        date createdAt
        date updatedAt
    }

    SHARE {
        ObjectId _id
        ObjectId document FK
        ObjectId sharedBy FK
        ObjectId sharedWith FK
        enum permission "viewer | editor"
        date createdAt
        date updatedAt
    }
```

### Key Indexes & Constraints
- `User.email`: unique index, lowercased and trimmed.
- `Document`: compound index `{ owner: 1, isTrashed: 1, updatedAt: -1 }` for fast dashboard queries, plus a text index on `title`.
- `Share`: compound **unique** index `{ document: 1, sharedWith: 1 }` preventing duplicate sharing records for the same recipient.
- **Cascading consistency**: Permanent deletion of a document (`DELETE /api/documents/:id?permanent=true` or emptying Trash) removes all associated `Share` records in MongoDB before deleting the `Document`.

## 4. Authentication Flow

1. **Register (`POST /api/auth/register`)**: Zod validates name, email, and password (min 8 chars). Duplicate emails (case-insensitive) return `409 Conflict`. A Mongoose pre-save hook hashes the password with `bcryptjs` (salt rounds: 10). The server returns a signed JWT (`sub: user._id`) and a safe user projection (never exposing `password`).
2. **Login (`POST /api/auth/login`)**: Explicitly selects `+password` only inside the login query, verifies with `bcrypt.compare`, and returns a JWT and safe user object. Invalid email and invalid password return identical `401` messages to prevent user enumeration.
3. **Session Hydration (`GET /api/auth/me`)**: On initial app mount, `AuthContext` validates any persisted token against `/api/auth/me`. Invalid/expired tokens clear local storage and redirect to `/login`.
4. **Forgot Password**: Intentionally documented as UI-only scope because no outbound email delivery provider (SMTP / Resend / SendGrid) is configured in this assessment environment.

## 5. Document-Sharing Authorization Model

Every route touching `/api/documents/:id` passes through `requireDocumentAccess(allowedRoles, options)` (`server/src/middleware/documentAuth.middleware.js`). Authorization is strictly enforced on the server — changing a document ID in the browser URL cannot bypass access checks.

| Action | Owner | Editor | Viewer | Unrelated User |
| :--- | :---: | :---: | :---: | :---: |
| Read document (`GET /:id`) | Yes | Yes | Yes | `403` |
| Edit content (`PUT /:id`) | Yes | Yes | `403` | `403` |
| Rename (`PATCH /:id/rename`) | Yes | `403` | `403` | `403` |
| Soft delete / Trash (`DELETE /:id`) | Yes | `403` | `403` | `403` |
| Restore from Trash (`PATCH /:id/restore`) | Yes | `403` | `403` | `403` |
| Manage sharing (`POST/GET/PATCH/DELETE /:id/shares`) | Yes | `403` | `403` | `403` |

Additional safeguards:
- Route ordering places static paths (`/shared-with-me`, `/recent`, `/trash`, `/import`) **before** `/:id` so Express never treats them as ObjectIds.
- Trashed documents return `404` on normal reads/edits and are automatically excluded from `My Documents`, `Shared with Me`, and `Recent`.
- In `PUT /api/documents/:id`, editors are explicitly blocked from mutating `title` even if they send it in the request payload.

## 6. Document Storage & Import Pipeline

- **TipTap JSON**: Storing the structured ProseMirror/TipTap JSON tree preserves headings, marks (bold, italic, underline, strike), alignment, lists, blockquotes, and code blocks faithfully across save/reopen cycles.
- **Autosave**: `useDocumentAutosave` debounces editor updates (`1100 ms`), exposes explicit `saved / unsaved / saving / error` states, supports `Ctrl+S` / `Cmd+S`, preserves unsaved snapshots on network errors for retry, and attaches a `beforeunload` guard plus back-navigation flush check to prevent accidental data loss.
- **File Import (`.txt`, `.md`)**:
  - Multer uses `memoryStorage()` with a configurable size cap (`MAX_UPLOAD_SIZE_MB`, default `2 MB`).
  - Both file extension and MIME type are validated, and binary files containing null bytes (`0x00`) are rejected.
  - Markdown is parsed directly into TipTap JSON nodes (headings, bullet/ordered lists, blockquotes, fenced code blocks, horizontal rules, inline bold/italic/strike/code) without ever rendering raw HTML — eliminating XSS risk.

## 7. Prioritized Scope & Engineering Tradeoffs

| Decision | Tradeoff & Rationale |
| :--- | :--- |
| **Snapshot save (debounced PUT) vs. CRDT / WebSockets** | Prompt explicitly prioritized reliable CRUD, persistence, and sharing over real-time simultaneous editing. Debounced JSON saves with retry are far simpler, easier to test, and rock-solid under REST. |
| **`bcryptjs` vs. native `bcrypt`** | Pure-JS `bcryptjs` avoids C++ / `node-gyp` build failures across Windows development machines and container hosts while remaining 100% bcrypt-compatible. |
| **Soft-delete Trash + permanent delete cascade** | Gives users a realistic Google Docs-style recovery workflow while still supporting permanent deletion and clean removal of orphaned `Share` records. |
| **Memory-buffered imports (`.txt`, `.md` only)** | Avoids orphan files on ephemeral cloud filesystems (like Render free tier) and keeps imports safe without claiming untested DOCX support. |
| **Derived `preview` and `wordCount` stored on write** | Slightly increases write cost, eliminates parsing full TipTap JSON on every dashboard listing query. |
| **Rate limiting skipped in `NODE_ENV=test`** | Protects auth routes in dev/prod while allowing rapid automated test runs without flaky `429` responses. |

## 8. Security Considerations

- Passwords hashed with bcrypt (`select: false` in Mongoose schema + explicit `toSafeObject()`).
- Helmet HTTP security headers enabled.
- CORS strictly restricted to `CLIENT_URL` origins (supports comma-separated list).
- Malformed ObjectIds rejected with `400 Bad Request` before hitting database queries.
- Production error handler hides stack traces and internal error details.
- Environment validation (`server/src/config/env.js`) fails fast on missing/weak `MONGODB_URI` or `JWT_SECRET`.
- No secrets or credentials committed to source control.
