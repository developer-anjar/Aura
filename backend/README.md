# AURA backend

The API is an Express/TypeScript service. It verifies Supabase access tokens and Firebase Google ID tokens, checks project access before every project-specific operation, and uses Groq tool calling through a bounded server-side registry.

## Setup

1. Create a Supabase project and a Groq API key. `supabase/config.toml` declares the intended project ref, `koawsxnsbkuiddcmppvq`; linking is a separate local CLI step.
2. In `backend`, copy `.env.example` to `.env` and set the runtime project URL, anon key, service-role key, Groq key/model, frontend origin, and Firebase project ID. Provide Firebase Admin credentials through Application Default Credentials or a backend-only `GOOGLE_APPLICATION_CREDENTIALS` path. Never put the service-role key, Groq key, or service-account JSON in frontend variables.
3. In `frontend`, copy `.env.example` to `.env` and set the Supabase URL and public anon key plus the Firebase web app values. Enable Google in Firebase Authentication and add the development and production hosts to **Authentication → Settings → Authorized domains**. The backend links a verified Google email to an existing Supabase AURA account; users without one must first sign up with that email.
4. Follow the migration workflow below before using database-backed project, task, or chat features.

## Supabase migration workflow

The Supabase CLI is pinned as a backend development dependency. From `backend`, install it with `npm ci`; CLI commands then run through the backend package scripts. Both database scripts explicitly target the linked remote project. The CLI account login and database password are separate from the backend `.env` keys and are not stored in the repository.

Link the local migration directory to the configured project. The config file identifies the intended ref, but the CLI still requires this link step:

```powershell
cd backend
npx supabase login
npx supabase link --project-ref koawsxnsbkuiddcmppvq
```

The CLI may request the project's database password. Enter it interactively; do not put it in a committed file. Before applying anything, inspect the remote and local migration histories:

```powershell
npm run db:status
```

Review the listed pending migrations and confirm the linked project is the intended development/staging database. Apply migrations only when you are ready:

```powershell
npm run db:push
```

`db:push` applies pending SQL migrations to the linked remote database. It is not run by backend startup. If the remote schema was previously changed manually or the migration history does not match the files, stop and reconcile the history before pushing; do not mark migrations applied or rerun SQL blindly.

The task repair migration is additive. It retains legacy task columns and records, adds normalized task columns, and only associates an old task to a project when its existing `project_name` matches exactly one project name. Historical `created_by` and `assigned_to` values are not guessed; those columns remain nullable for legacy rows. New API-created tasks include the required project and creator values.

### Optional development seed

Seed data is disabled for automatic CLI seeding and is never applied by `db:push` or backend startup. For a development/test project only:

1. Create the required test accounts in Supabase Auth first. The sample assignments use the four `@auraops.dev` addresses referenced in `supabase/seed.sql`.
2. Open the SQL Editor for the intended development project.
3. Review and manually run `supabase/seed.sql`.

Do not run this sample-data script against production. It creates sample projects/tasks and updates matching profile display names/roles.

### Verify the schema

After applying migrations, run these read-only checks in that project's SQL Editor:

```sql
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in (
    'profiles', 'projects', 'project_members', 'tasks',
    'activity_logs', 'chat_conversations', 'chat_messages'
  )
order by table_name;

select column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public' and table_name = 'tasks'
order by ordinal_position;
```

The Supabase CLI link metadata under `supabase/.temp/` and all `.env` files are ignored by Git. `supabase/config.toml` is safe to commit; backend service-role credentials must remain backend-only.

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
