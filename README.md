# NOVA

NOVA is a responsive learning workspace for student roadmaps, daily lessons, AI support, quizzes, progress, and peer collaboration.

## Project layout

- `client/` — React, Vite, TypeScript, Tailwind CSS, React Router, and Supabase Auth client.
- `server/` — Express REST API, TypeScript, Zod validation, Supabase user-scoped access, and Gemini integration.
- `supabase/migrations/` — PostgreSQL schema, triggers, RPC functions, RLS policies, and the Realtime group-message setup.

## Requirements

- Node.js 22 or newer and npm.
- A Supabase project for Auth and PostgreSQL.
- A Google Gemini API key to use AI-generated content.

## Local development

1. Install dependencies from the repository root:

   ```powershell
   npm install
   ```

2. Copy the environment examples:

   ```powershell
   Copy-Item client\.env.example client\.env.local
   Copy-Item server\.env.example server\.env
   ```

3. Configure the Supabase project URL and **anon/publishable key** in both files. Configure `GEMINI_API_KEY` in `server\.env`. Never put a Gemini or Supabase service-role key in the client.

4. Apply the SQL files in `supabase/migrations/` in filename order in the Supabase SQL Editor. They create the tables, indexes, Auth profile bootstrap trigger, RLS policies, notification triggers, quiz RPCs, and SkillX member-count RPC. The initial migration adds `group_messages` to the `supabase_realtime` publication.

5. In Supabase Auth settings, configure the local site URL and redirect URLs:
   - `http://localhost:5173`
   - `http://localhost:5173/onboarding`
   - `http://localhost:5173/reset-password`

6. Start the frontend and API:

   ```powershell
   npm run dev
   ```

   The frontend uses port `5173`; the API uses port `3001`. The Vite development server proxies `/api` requests to the local API.

7. Check the API at `http://localhost:3001/api/health`.

If Supabase or Gemini credentials are not yet available, the application and API can still be type-checked and built. Authenticated data and AI actions return explicit configuration or authentication errors instead of fabricated data.

## Environment variables

| Variable | Where | Purpose |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Client | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Client | Public Supabase anon/publishable key |
| `VITE_API_BASE_URL` | Client | API base URL (defaults to `/api`; local Vite and Vercel route API requests) |
| `PORT` | Server | API listen port (default `3001`) |
| `CLIENT_ORIGIN` | Server | Exact allowed browser origin |
| `SUPABASE_URL` | Server | Supabase project URL |
| `SUPABASE_ANON_KEY` | Server | Anon/publishable key used with the verified user token and RLS |
| `GEMINI_API_KEY` | Server | Google Gemini API key |
| `GEMINI_MODEL` | Server | Gemini model name (default `gemini-3.1-flash-lite`) |

Use the anon/publishable key with each verified user's access token. The API does not require the Supabase service-role key and never accepts a client-provided user ID as authorization.

## Commands

```powershell
npm run dev
npm run typecheck
npm run build
npm test
```

## Deployment

### Vercel (Unified Full-Stack Deployment)

The repository is configured for zero-configuration, unified full-stack deployment on Vercel:
- **Frontend SPA**: Built via `client/dist` from Vite React 19.
- **Serverless API Bridge**: Root `api/index.js` and `api/[...path].js` route all `/api/*` traffic directly to the compiled Express application without requiring external server hosting.
- **API Documentation**: Complete endpoint specifications, request/response examples, and error codes are detailed in [docs/API_REFERENCE.md](docs/API_REFERENCE.md).

Configure the environment variables in your Vercel Project Settings:
- `VITE_SUPABASE_URL` & `SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY` & `SUPABASE_ANON_KEY`
- `GEMINI_API_KEY`
- `GEMINI_MODEL` (default: `gemini-3.1-flash-lite`)

### Render (Alternative Dedicated API Web Service)

Create a Node web service from the repository root using `render.yaml` or equivalent settings:

- Build: `npm install && npm run build --workspace server`
- Start: `npm run start --workspace server`
- Set `PORT`, `CLIENT_ORIGIN`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `GEMINI_API_KEY`, and `GEMINI_MODEL` in the Render dashboard.

Allow the deployed frontend origin in `CLIENT_ORIGIN`. If the client uses a direct API URL instead of the Vercel rewrite, set `VITE_API_BASE_URL` to the deployed API's `/api` URL.

## Security notes

- Supabase Auth handles passwords and sessions; NOVA does not store passwords in application tables.
- Protected API requests verify the Supabase access token and use a Supabase client carrying that user's token, so database access remains subject to RLS.
- User-owned records are protected by RLS. Group messaging, private group membership, and community content are permission-scoped.
- Quiz answer keys are stored in a table with no client-facing RLS policy. Authenticated, ownership-checking database functions create and grade a user's own quizzes.
- Gemini calls only run in the API. AI output is validated before it is persisted.
- Store real environment files locally or in deployment secret settings; `.gitignore` excludes them.

## Hosted setup still needed

The repository does not include credentials for a Supabase or Gemini project. Before using hosted authentication, data, AI, Realtime, or deployment, create those projects, configure the environment variables and Auth redirect URLs, and apply the migration as described above.

### Optional scheduled study reminders

Students can opt in to a daily reminder and choose a UTC hour in profile preferences. To deliver scheduled reminders, enable the `pg_cron` extension in Supabase, then schedule the database function once:

```sql
select cron.schedule(
  'nova-study-reminders',
  '0 * * * *',
  'select public.enqueue_due_study_reminders();'
);
```

The function creates at most one reminder per user per UTC day and skips learners who completed a lesson or quiz that day. It is not callable by browser-authenticated users.
