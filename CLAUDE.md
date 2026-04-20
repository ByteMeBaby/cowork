# co-work

## Architecture

Turborepo monorepo using **Bun** as package manager and runtime.

### Stack

- **Frontend**: TanStack Start (`@tanstack/react-start`) — SSR (not RSC), file-based routing
- **Backend**: Hono (`hono`) — lightweight API server with type-safe RPC
- **Database**: Drizzle ORM + PostgreSQL via `postgres` (postgres.js) driver
- **Routing**: TanStack Router (file-based, type-safe)
- **Data fetching**: TanStack React Query + Hono RPC (`hono/client`)
- **UI**: shadcn/ui (new-york style) + Tailwind v4 (CSS-first, no tailwind.config)
- **Testing**: Vitest 4 + React Testing Library (TDD, no spying)
- **Linting**: ESLint 9 (flat config, strict TypeScript) + Prettier (formatting)
- **Runtime**: Bun (server preset: `bun` via `nitro/vite` plugin in vite.config.ts)
- **Build**: Vite 7 + Nitro (separate `nitro()` plugin — NOT configured inside `tanstackStart()`)

### Workspace Layout

```
apps/web/          → TanStack Start frontend (port 3000)
apps/api/          → Hono API server (port 3001)
packages/ui/       → Shared shadcn components (@workspace/ui)
packages/config-typescript/ → Shared tsconfigs (@workspace/typescript-config)
```

## Commands

```bash
bun dev            # Start all apps (via turbo)
bun build          # Build all packages and apps
bun lint           # ESLint across all workspaces
bun run lint:fix   # ESLint auto-fix across all workspaces
bun typecheck      # Type-check everything
bun format         # Prettier format all files
bun run format:check  # Prettier check (no writes)
```

From `apps/web/`:

```bash
bun run test       # Run tests in watch mode
bun run test:run   # Run tests once
```

From `apps/api/`:

```bash
bun run db:generate   # Generate migration from schema changes
bun run db:migrate    # Apply pending migrations
bun run db:push       # Sync schema directly (dev only)
bun run db:studio     # Open Drizzle Studio UI
```

## Verification

Always run before considering work done:

```bash
bun lint           # ESLint passes (0 errors)
bun typecheck      # TypeScript passes (all workspaces)
bun run test       # Tests pass (from apps/web/)
```

## User Preferences

- **No SEO** — this is an internal/hobby project, no SEO meta tags or optimization needed
- **TDD** — write tests first (RED), implement (GREEN), refactor. Tests go in `__tests__/` directories.
- **Strict TypeScript** — no `any`, no type assertions unless unavoidable, handle `undefined` from `noUncheckedIndexedAccess`
- **Function declarations** for named React components (not arrow functions) — enforced by ESLint
- **No unnecessary abstractions** — only abstract when there's real duplication, not hypothetical reuse

## Key Conventions

### React 19 Patterns

- **No `useMemo` / `useCallback`** — derive values inline or use plain functions. Manual memoization only for genuinely expensive computations.
- **`<Context>` not `<Context.Provider>`** — React 19 supports rendering contexts directly as JSX elements.
- **Ref callbacks over `useEffect`** for DOM operations (scrollIntoView, auto-focus) — avoids extra render cycle.
- **`useDeferredValue` over manual debounce** — prefer over `useState` + `useEffect` + `setTimeout` patterns.
- **`useEffect` only for external sync** — imperative DOM, subscriptions, async side effects with cleanup. Never for derived state, event handling, or parent notification.
- **Derive, don't sync** — if a value can be computed from state/props, compute it inline during render.

### Frontend Routing (apps/web)

Routes live in `apps/web/src/routes/`. File-based routing auto-generates `src/routeTree.gen.ts` — never edit that file manually.

- Page routes: `src/routes/index.tsx`, `src/routes/about.tsx`
- Nested routes: `src/routes/dashboard/index.tsx`
- Layout: `src/routes/__root.tsx` uses `shellComponent` for the HTML shell
- Router: `src/router.tsx` exports `getRouter()` — configures `defaultPreload: "intent"` (preloads on hover/focus) and `scrollRestoration: true`
- Server functions: use `createServerFn` with `'use server'` directive

#### Current Routes

- `/` — landing page (static, no data fetching)
- `/antenna-patterns` — data table of antenna patterns (fetched from API, supports MSI file upload)

### Backend API (apps/api)

Hono API server on port 3001. Routes live in `apps/api/src/routes/`. Dev mode uses `bun run --hot` for fast restarts.

- Each route file exports a chained `new Hono()` instance
- Routes are mounted in `src/index.ts` via `app.route("/prefix", handler)`
- **Routes must be chained** (`.get().post()`) for RPC type inference to work
- `AppType` is exported from `src/index.ts` for frontend RPC client
- **Use relative imports** (`../db/index`) not path aliases (`~/db/index`) in any file that's part of the route chain — the web workspace typechecks API files transitively
- **CORS middleware** in `src/index.ts` — currently hardcoded to `origin: "http://localhost:3000"` with `credentials: true`
- **Current routes**: `/health` (health check), `/users` (list all, get by ID), `/antenna-patterns` (list all, get by ID, bulk create), `/antenna-model-details` (list all, get by ID, bulk create)
- The `eslint-disable` comment on the `routes` variable is intentional — `routes` is only used for the `AppType` export, not at runtime

### Database (apps/api)

Drizzle ORM with PostgreSQL via `postgres` (postgres.js) driver.

- **Client**: single `db` export from `src/db/index.ts` — never create multiple instances
- **Schema**: `src/db/schema.ts` — all table definitions in one file; export `$inferSelect` and `$inferInsert` types alongside each table
- **Migrations**: SQL files in `src/db/migrations/` — generated by drizzle-kit, never hand-edited, committed to Git
- **Primary keys**: `text` with `$defaultFn(() => crypto.randomUUID())` — not `serial`
- **Timestamps**: always `timestamp({ withTimezone: true })` — store UTC
- **Column naming**: snake_case in PostgreSQL (`created_at`), camelCase in TypeScript (`createdAt`)
- **Single-row queries**: destructure `const [row] = await db.select()...` — `row` is `T | undefined`, always null-check
- **Route naming**: if importing a table named `users`, name the Hono instance `usersRoute` to avoid collision
- **Environment**: `DATABASE_URL` in `apps/api/.env` (gitignored). Copy `.env.example` to get started.

### Hono RPC (type-safe API calls)

The frontend calls the backend with full type safety via `hono/client`:

```ts
import { apiClient } from "~/lib/api-client";
const res = await apiClient.users.$get();
const data = await res.json(); // fully typed
```

The RPC client is at `apps/web/src/lib/api-client.ts` — currently hardcoded to `http://localhost:3001/`. The `api` workspace is listed as a dependency in `apps/web/package.json` to enable the type import. The `hono` version must be identical in both `apps/api` and `apps/web`.

### Testing (apps/web)

- **Vitest** 4 + **React Testing Library** for component tests
- Test files: `src/features/<feature>/__tests__/*.test.tsx`
- Test utilities: `~/test/render` (custom render with providers, re-exports `screen`, `within`, `waitFor`, `userEvent`)
- `AllProviders` wrapper in `~/test/render` includes `QueryClientProvider` (with `retry: false`)
- Setup file: `~/test/setup.ts` — imports `@testing-library/jest-dom/vitest` matchers, mocks `ResizeObserver` and `scrollIntoView` for JSDOM, runs `cleanup()` after each test
- Vitest globals: `describe`, `it`, `expect` are globally available (configured via `vitest/globals` types in tsconfig and `globals: true` in vite config)
- `tanstackStart()` and `nitro()` plugins are conditionally disabled when `VITEST` is set (dynamic import in `vite.config.ts`)
- `css: false` in test config — CSS is not processed during tests
- Never test implementation details — test what the user sees and interacts with
- Never use spying — verify rendered output, not function calls
- **Debounced components**: use `waitFor()` to assert on elements that appear after a debounce delay — do not use fake timers
- **cmdk inputs**: query with `getByPlaceholderText()` not `getByRole("textbox")` — cmdk uses `role="combobox"` with `aria-labelledby` that overrides `aria-label`
- **Radix UI Select**: JSDOM lacks pointer capture APIs — `hasPointerCapture`, `setPointerCapture`, `releasePointerCapture` are mocked in `setup.ts`

### Feature Structure

Features live in `apps/web/src/features/<feature>/`:

```
features/<feature>/
  types.ts              # Type definitions
  api.ts                # React Query hooks (if applicable)
  columns.tsx           # Table column definitions (if applicable)
  components/           # Feature components
  hooks/                # Feature-specific hooks (if applicable)
  data/                 # Static data, fixtures
  __tests__/            # Tests
```

Route files in `src/routes/` are thin wrappers that import from `src/features/`.

#### Existing Features

- **`antenna-patterns`** — data table with sorting, filtering (radio, select, multi-select, number-range, date-range), active filter badges, and row selection using TanStack Table. Multi-select filters use debounced search-on-type via shadcn Command (cmdk). Connected to the API via React Query hooks (`useAntennaPatterns`, `useCreateAntennaPatterns`). Supports MSI file upload and parsing, polar chart visualization, pattern comparison, and pattern combining. Has comprehensive test suite (~66 test cases).
- **`chat`** — right-side chat panel with token-based prompt input. A floating toggle button (bottom-right) opens a `w-100` (400px) `<aside>` panel that slides in from the right while the main content shrinks. The panel has a header with a **model selector** (fetches available models from `GET /models` on the API), empty message area (placeholder), and a `TokenInput` at the bottom. The input is a `contentEditable` div supporting inline token spans (`@mentions`): typing `@` opens a two-phase dropdown — first pick a field type (e.g. "Antenna Pattern", "Diagram Type"), then pick a value via async-select/date/number/custom widget. Tokens render as non-editable `<span>` chips inline with text. `showLabelInToken` flag prefixes filter tokens with field type name (e.g. "Diagram Type: ADI"). Trigger detection hook (`useTriggerDetection`) detects `/slash` commands and `@mentions`. `serializePrompt()` converts segments to text + extracted tokens for AI consumption. `hasContent()` (shared from `serialize-prompt.ts`) determines send-button state. Panel state lives in `ChatPanelContext` (root layout); pages register field types via `useChatFieldTypes` hook. `useModels()` hook in `api.ts` fetches the model list from the backend (currently raw fetch, will migrate to Hono RPC when `/models` route exists). `ModelSelector` is a props-driven component using shadcn Select. No AI backend integration yet — only the input infrastructure, model selection, and panel layout. Test suite: 83 cases across 8 files.

### UI Components

shadcn components live in `packages/ui/src/components/`. Import them as:

```ts
import { Button } from "@workspace/ui/components/button";
```

To add new shadcn components, run from `apps/web/`:

```bash
bunx shadcn@latest add <component>
```

Components are deposited into `packages/ui/` via a dual `components.json` setup:

- `apps/web/components.json` — entry point config that redirects shadcn to deposit into `packages/ui/`
- `packages/ui/components.json` — canonical config with style (`new-york`), `rsc: false`, and alias mappings

#### Installed shadcn Components

`badge`, `button`, `checkbox`, `command`, `dialog`, `input`, `popover`, `select`, `table`, `tabs`

Utility function `cn()` is at `@workspace/ui/lib/utils`.

### Styling

- Tailwind v4 CSS-first — all theme config is in `packages/ui/src/styles/globals.css` via `@theme inline` using `oklch()` color space (not HSL)
- `@tailwindcss/vite` plugin handles content scanning (no PostCSS config needed)
- App entry CSS: `apps/web/src/styles/app.css` imports tailwindcss + the shared globals
- Dark mode: `.dark` class on a parent element

### Path Aliases

In `apps/web/`: `~/` → `apps/web/src/`, `@workspace/ui/*` → `packages/ui/src/*`

In `apps/api/`: `~/` → `apps/api/src/` (but avoid in route files — see Gotchas)

### Package Exports (`@workspace/ui`)

```
@workspace/ui/globals.css      → src/styles/globals.css
@workspace/ui/lib/*            → src/lib/*.ts
@workspace/ui/components/*     → src/components/*.tsx
@workspace/ui/hooks/*          → src/hooks/*.ts
```

When adding new exports, update the `exports` field in `packages/ui/package.json`.

## Documentation

Detailed documentation lives in `wiki/`:

- `wiki/technologies/` — per-technology docs (bun, drizzle, eslint, hono, react, tailwind, etc.)
- `wiki/developments/project-structure.md` — comprehensive file-by-file guide to the entire project
- `wiki/troubleshooting/` — documented gotchas and their fixes

## Gotchas

### Cross-workspace

- In `apps/api/`, use relative imports (`../db/index`) not `~/db/index` — the web workspace typechecks API source via the `api` workspace dependency, and `~/*` only resolves in the API's own tsconfig
- `hono` version must match exactly between `apps/api` and `apps/web` — mismatches cause "Type instantiation is excessively deep" errors
- Every workspace must declare its own dependencies — don't rely on hoisting (see `wiki/troubleshooting/`)
- API endpoints are in `apps/api`, NOT in `apps/web/src/routes/api/` — the web app is frontend-only

### Linting & Formatting

- **ESLint**: Single root `eslint.config.ts` (flat config). Strict TypeScript (`strictTypeChecked`), mandatory curly braces, no `any`, React hooks + Compiler rules. `eslint-config-prettier` must be last.
- **Prettier**: Semicolons required (`semi: true`), double quotes, trailing commas, `tabWidth: 2`, `printWidth: 80`. Config in root `.prettierrc`. `.prettierignore` excludes `node_modules`, `dist`, `.output`, `.vinxi`, `.turbo`, `bun.lock`, `routeTree.gen.ts`.
- ESLint 9 (not 10) — `eslint-plugin-react` v7 uses the removed `context.getFilename()` API from ESLint 10

### TanStack Start & Vite

- `routeTree.gen.ts` is auto-generated on `bun dev` — if routes look wrong, restart the dev server. It is **committed to Git** (not gitignored) but excluded from Prettier formatting.
- `shellComponent` (not `component`) is used in `__root.tsx` for the full HTML document
- Router exports `getRouter` (not `createRouter`) — this is the v1 convention the plugin expects
- Do NOT add `TanStackRouterVite` to vite.config.ts — `tanstackStart()` already includes it
- Bun preset goes in `nitro({ preset: "bun" })` as a separate plugin, NOT inside `tanstackStart({ server: ... })`
- `rsc: false` in shadcn config — TanStack Start is SSR, not React Server Components
- Use `bun --bun` prefix for vite commands to ensure Bun runtime (not Node)
- CSS imports in `__root.tsx` use `?url` suffix: `import appCss from "~/styles/app.css?url"`
- Vitest config is in `vite.config.ts` under `test:` — `tanstackStart()` and `nitro()` are dynamically imported and skipped during tests via `process.env.VITEST`

### Database

- Migration files in `src/db/migrations/` are committed to Git — they are the database's source of truth
- Never use `db:push` in production — it can drop columns silently; use `db:generate` + `db:migrate`
- The `postgres` driver (postgres.js) is Bun-native; do not swap for `pg` (node-postgres)
- Bun reads `.env` natively — no `dotenv` package needed

### Hono

- Routes must be chained (`.get().post()`) — separate `app.get()` statements break RPC type inference

### Dependencies

- `lucide-react` has different version ranges in `packages/ui` (`^0.563.0`) and `apps/web` (`^0.575.0`) — keep these aligned when updating
- `nitro` is at `3.0.1-alpha.2` (alpha) — expect breaking changes on upgrade
- `packages/ui/hooks/*` export is declared in `package.json` but the `hooks/` directory does not exist yet — create it when adding the first hook
- `radix-ui` v1 (unified `radix-ui` package) is used, not the old `@radix-ui/react-*` individual packages
- `cmdk` is an indirect dependency via shadcn's `Command` component — it uses browser APIs (`scrollIntoView`) that need JSDOM mocks in tests (see `setup.ts`)

### React Query

- `@tanstack/react-query` is installed — `QueryClientProvider` wraps the app in `__root.tsx` (inside `RootDocument` shell) and in the test `AllProviders` wrapper (with `retry: false`)

### AI SDK (v6)

Vercel AI SDK v6 for LLM integration. Uses **LM Studio** as the local inference provider (OpenAI-compatible API).

#### Architecture Decisions

- **Provider**: LM Studio (local) via `@ai-sdk/openai` with custom `baseURL` pointing at LM Studio's OpenAI-compatible endpoint
- **Streaming**: Hono streams responses via `streamText().toUIMessageStreamResponse()` — returns a standard `Response` Hono handles natively
- **Frontend**: `useChat` hook from `@ai-sdk/react` with `DefaultChatTransport` pointing at the Hono `/chat` endpoint
- **Persistence**: TBD (ephemeral for now)

#### Key v6 API Patterns

- **`streamText`** / **`generateText`** — primary functions (no separate `streamObject`/`generateObject` — use `output:` param instead)
- **Messages**: `UIMessage` type + `convertToModelMessages()` (async) — NOT the old `CoreMessage`/`convertToCoreMessages`
- **Streaming response**: `result.toUIMessageStreamResponse()` returns standard `Response` — works directly with Hono
- **Frontend hook**: `useChat` from `@ai-sdk/react` with `DefaultChatTransport` from `ai` package
- **`useChat` status**: `"submitted"` | `"streaming"` | `"ready"` | `"error"`
- **`useChat` API**: `sendMessage({ text })`, `stop()`, `regenerate()`, `messages` (array of `UIMessage` with `parts`)
- **Structured output**: via `generateText`/`streamText` with `output: Output.object({ schema: z.object({...}) })`
- **Tool calling**: `tool({ description, inputSchema: z.object({...}), execute: async (input) => result })`

#### Packages

- `ai@^6.0.97` — core SDK (installed in `apps/api`, also needed in `apps/web` for `DefaultChatTransport` + types)
- `@ai-sdk/openai` — provider for LM Studio's OpenAI-compatible API (installed in `apps/api`)
- `@ai-sdk/react` — `useChat` hook (installed in `apps/web`)

#### LM Studio Setup

LM Studio exposes an OpenAI-compatible API at `http://localhost:1234/v1`. Configure via:

```ts
import { createOpenAI } from "@ai-sdk/openai";
const lmstudio = createOpenAI({ baseURL: "http://localhost:1234/v1" });
// Usage: lmstudio("model-name") as the model param
```

Environment variable `LM_STUDIO_MODEL` in `apps/api/.env` specifies which loaded model to use.

#### Hono Chat Endpoint Pattern

```ts
import { streamText, convertToModelMessages, UIMessage } from "ai";

app.post("/", async (c) => {
  const { messages }: { messages: UIMessage[] } = await c.req.json();
  const result = streamText({
    model: lmstudio(process.env.LM_STUDIO_MODEL ?? "default"),
    messages: await convertToModelMessages(messages),
  });
  return result.toUIMessageStreamResponse();
});
```

#### Frontend useChat Pattern

```ts
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";

const { messages, sendMessage, status, stop } = useChat({
  transport: new DefaultChatTransport({
    api: "http://localhost:3001/chat",
    credentials: "include",
  }),
});
```
