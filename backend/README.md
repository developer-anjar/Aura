# AURA backend

The API is an Express/TypeScript service. It verifies Supabase access tokens and Firebase Google ID tokens, checks project access before every project-specific operation, and uses Groq tool calling through a bounded server-side registry.

## Setup

1. Create a Supabase project and a Groq API key.
2. In Supabase SQL Editor, run `supabase/migrations/202612060001_initial_schema.sql`.
3. Create team accounts in Supabase Auth before seeding. To match the sample assignments, use the four `@auraops.dev` email addresses referenced in `supabase/seed.sql`; the migration creates a corresponding profile for each account.
4. Run `supabase/seed.sql` to create the four sample projects and tasks for existing profiles.
5. In `backend`, copy `.env.example` to `.env` and set the project URL, anon key, service-role key, Groq key/model, frontend origin, and Firebase project ID. Provide Firebase Admin credentials through Application Default Credentials or a backend-only `GOOGLE_APPLICATION_CREDENTIALS` path. Never put the service-role key, Groq key, or service-account JSON in frontend variables.
6. In `frontend`, copy `.env.example` to `.env` and set the Supabase URL and public anon key plus the Firebase web app values. Enable Google in Firebase Authentication and add the development and production hosts to **Authentication → Settings → Authorized domains**. The backend links a verified Google email to an existing Supabase AURA account; users without one must first sign up with that email.

## Run

From `backend`:

```powershell
npm install
npm run dev
```

In another terminal, from `frontend`:

```powershell
npm install
npm run dev
```

The Vite app runs at `http://localhost:5173` and calls the API at `http://localhost:5000`.

## Validation

From `backend`:

```powershell
npm run build
npm test
```

From `frontend`:

```powershell
npm run build
```

The API exposes `GET /health` without authentication. All `/api` endpoints require a Supabase access token for email/password users or a Firebase ID token for Google users. The backend verifies Firebase tokens with Firebase Admin, then resolves their verified Google email to the existing Supabase profile UUID before invoking the existing data services. Task deletion requires `{ "confirm": true }`; project deletion and ownership changes are not exposed.

`GET /api/github/commits?repoUrl=https://github.com/owner/repo` returns up to 10 recent commits from a public repository without a GitHub token. To enable private repositories, set `GITHUB_TOKEN` in the backend environment only; never use a `VITE_` variable for it. A missing, private, or inaccessible repository returns a clear not-found error.

Required backend environment variables are documented with placeholders in `.env.example`. The frontend requires `VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and the Firebase client variables in `frontend/.env.example`.
