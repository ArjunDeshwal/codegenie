# CodeGenie

CodeGenie is an AI engineering workspace that turns a product brief into a runnable Next.js application. It combines a conversational build loop with generated source files and a live sandbox preview.

## How it works

1. A user signs in with Clerk and describes a product.
2. tRPC stores the project and dispatches an Inngest event.
3. A durable generation job is dispatched to Inngest with per-project concurrency and cancellation.
4. OpenRouter runs DeepSeek for generation and selects a repair model based on preview validation.
5. E2B runs the generated project in an isolated sandbox with constrained file tools and no arbitrary package installation.
6. CodeGenie validates and saves an immutable, downloadable artifact. Temporary previews can be recreated from it.

## Stack

- Next.js 15 and React 19
- Clerk authentication
- tRPC and TanStack Query
- Prisma with PostgreSQL
- Inngest background functions
- OpenRouter through the OpenAI-compatible Agent Kit adapter
- E2B cloud sandboxes
- Tailwind CSS, shadcn/ui, and AI Elements

## Local development

Use Node.js 22 and install dependencies:

```bash
nvm use
npm ci
npx prisma migrate deploy
```

Start the app on port 3008:

```bash
npm run dev
```

In a second terminal, start Inngest:

```bash
npx inngest-cli@latest dev -u http://localhost:3008/api/inngest
```

Open `http://localhost:3008` and sign in to create a project.

## Environment

Copy `.env.example` to `.env.local` and configure PostgreSQL, Clerk, OpenRouter, E2B, and Inngest. Use a pooled `DATABASE_URL` for the application and `DIRECT_URL` for migrations when the database provider supports separate connection strings. Never commit secrets.

Set `OPENROUTER_API_KEY` on the server that runs the Inngest functions. Existing deployments can keep `TOKENROUTER_API_KEY` and `TOKENROUTER_BASE_URL` with OpenRouter values. Nonempty `OPENROUTER_API_KEY` and `OPENROUTER_BASE_URL` take precedence. The base URL defaults to `https://openrouter.ai/api/v1`. The application uses the [OpenRouter chat endpoint](https://openrouter.ai/api/v1/chat/completions). Model overrides are optional.

| Task | Default model | Override |
| --- | --- | --- |
| Generate an app | `deepseek/deepseek-v4-flash-0731` | `OPENROUTER_PRIMARY_MODEL` |
| Complete unfinished work or refine a reference match | `minimax/minimax-m3.1-flash` | `OPENROUTER_FALLBACK_MODEL` |
| Repair a generated page that fails preview validation | `qwen/qwen3-coder-next` | `OPENROUTER_DEBUG_MODEL` |

New generations store the primary and fallback choices when queued. Provider request errors follow the existing Inngest retry policy.

## Workspace checks

Run `npm run check` with Node 22. Set `CODEGENIE_TEST_DB=1` and point `DATABASE_URL` at a disposable migrated PostgreSQL database to include the workspace race and pagination tests. These tests create and remove their own test user’s records.

The workspace loads 20 messages at a time. Opening Code or viewing an expired preview fetches the saved files. Only an explicit restart creates a replacement sandbox. Restarts use E2B resources and consume no generation credits.

## Production deployment

1. Back up PostgreSQL, then run `npx prisma migrate deploy`.
2. Deploy through Vercel and connect the official Inngest integration to `/api/inngest`.
3. Check `/api/health/live`, then call `/api/health/ready` with the `x-health-secret` header.
4. In Inngest, confirm `code-agent-v2`, `cancel-generation-sandbox` and `cleanup-stalled-generations` are registered in the current environment.
5. Run a small staging generation and confirm it reaches a terminal state, creates an artifact, and settles exactly one credit.

Generation failures are persisted with a sanitized failure code and reference ID. Prompt text, generated files, authentication data, and API keys are filtered from Sentry events. Session Replay is not enabled.

## Repository

This project is maintained at [ArjunDeshwal/codegenie](https://github.com/ArjunDeshwal/codegenie).
