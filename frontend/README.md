# AURA Frontend — Local Demo

AURA currently runs as a frontend-only hackathon demonstration.

## Run locally

```bash
npm install
npm run dev
```

No backend, API URL, Firebase, Supabase, Groq, or OpenRouter credentials are required.

## Demo behaviour

- Authentication is bypassed with a demo user.
- Projects, tasks, activity, conversations, settings and integrations are seeded from `src/data/mockData.ts`.
- Changes are stored in browser `localStorage` under `aura.localDemo.v1`.
- The assistant uses local rule-based responses and can summarize projects, list overdue work, show team workload, create tasks, assign tasks and mark tasks complete.
- Reports are generated directly from the in-browser workspace data.
- GitHub activity and integration states are simulated sample data.

To reset the demo workspace, open browser DevTools → Application → Local Storage and delete the `aura.localDemo.v1` key, then refresh.
