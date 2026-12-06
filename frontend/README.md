# AURA — AI Operations Agent

> Your team's intelligent operations assistant.

AURA is a dark-themed AI productivity and team operations workspace built with React, TypeScript, Vite, Tailwind CSS, Framer Motion, Recharts, React Router, React Hook Form, and Zod.

## Getting Started

Configure `VITE_API_URL`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY` in `.env` first. Use only the public Supabase anon key in the frontend.

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Architecture

- `src/context/AuthContext.tsx` — shared Supabase email/password and Firebase Google authentication state, signup, and sign-out.
- `src/services/apiClient.ts` — Authenticated API client; attaches the active Supabase or Firebase token.
- `src/services/workspaceService.ts` — Loads authorized projects, tasks, and team members from the backend.
- `src/services/assistantService.ts` — Sends chat and recent conversation history to the Groq-backed API; no fabricated assistant fallback.
- `src/services/githubService.ts` — Fetches recent GitHub commits through the authenticated backend API and remembers recent repository selections in browser storage.
- `src/services/reportService.ts` — Structured operations report generator and Markdown exporter.
- `src/context/WorkspaceContext.tsx` — Reactive workspace store powering Dashboard, AI Assistant, Projects, Tasks (List + Kanban), Team, Reports, Integrations, Settings, and Help.

Team accounts are created in Supabase Auth. Apply the backend migration and seed SQL before signing in; see `../backend/README.md`.

Connect a public repository from **Integrations** using its `https://github.com/owner/repo` URL. Its recent commits are shown there and the selected repository is included with assistant requests so commit questions use backend-fetched activity.

Create an account at `/signup` using Supabase Auth. The database migration creates the corresponding `profiles` record from the Auth user metadata; configure the Supabase Auth redirect allowlist to include the app's `/login` URL when email confirmation is enabled.

### Google sign-in

Google sign-in uses Firebase Authentication. Set the `VITE_FIREBASE_*` client values in the frontend environment. In Firebase Console, enable Google under **Authentication → Sign-in method** and add each site host (including `localhost` for development) under **Authentication → Settings → Authorized domains**. The backend verifies Firebase ID tokens and maps a verified Google email to an existing Supabase AURA account; email/password login and signup remain on Supabase Auth.
