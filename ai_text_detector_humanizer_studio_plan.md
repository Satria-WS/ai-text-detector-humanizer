# Project Implementation Plan: AI Text Detector & Humanizer Studio

## 1. Project Metadata & Overview

| Property | Details |
| :--- | :--- |
| **Project Title** | AI Text Detector & Humanizer Studio |
| **Version / Date** | `v1.3.0` — `2026-12-18` |
| **Core Purpose** | A full-stack web application that analyzes manual text, Microsoft Word (`.docx`), and PDF (`.pdf`) documents to estimate AI-generation likelihood using structured heuristic and LLM signals, paired with a Style Rewriter (Humanizer) that transforms rigid, formulaic text into more natural, varied writing while preserving core facts and meaning. |
| **Target Roles** | **Public User (No Login Required)** — Run detections, humanizations, and manage workspace history directly without authentication. |
| **Architecture** | Full-Stack Next.js (App Router) — Strict `bulletproof-react` (~95% alignment): unidirectional imports, feature isolation, `server-only` boundaries, and ESLint-enforced architectural guardrails. |
| **Database (Local Dev)** | SQLite (`file:./dev.db`) via Prisma ORM |
| **Database (Production)** | Neon PostgreSQL (pooled + direct URL) via Prisma ORM |

### Important Disclaimers (Surface Clearly in UI)

* AI detection is **probabilistic/heuristic** (score `0–100` + label), **NOT** 100% definitive proof.
* Text humanization improves natural rhythm and readability; it does **NOT** guarantee bypassing third-party AI detectors.
* While on **Gemini API Free Tier (Unpaid Services)**, submitted content may be used by Google to improve models and reviewed by humans. Users must be warned not to submit confidential, legal, or sensitive personal documents.
* **Public History Notice:** Because login/register is intentionally excluded, all records in `/history` share a single global database table. Suitable for local use or non-sensitive public demos; add authentication before storing private user data in production.

## 2. Dependencies & Installation Commands

Run the following commands to initialize the project locally with SQLite:

### Step 2.1 — Create Next.js Project (TypeScript, ESLint, App Router, `src/`)

```bash
npx create-next-app@latest ai-text-studio --typescript --eslint --app --src-dir --import-alias "@/*"
```

> Select **No** for Tailwind CSS if styling exclusively with Material-UI `sx` prop.

### Step 2.2 — Core Backend, Database, Config & Validation Dependencies

```bash
npm install zod prisma @prisma/client @google/genai server-only
npm install -D tsx eslint-plugin-import

# Initialize Prisma for local SQLite development
npx prisma init --datasource-provider sqlite
```

### Step 2.3 — Document Extraction (Server-side Node.js Runtime)

```bash
npm install mammoth unpdf
```

### Step 2.4 — UI, Icons, State & Notifications (Material-UI + TanStack Query)

```bash
npm install @mui/material @emotion/react @emotion/styled @mui/icons-material
npm install @tanstack/react-query sonner
```

> Tailwind CSS, shadcn/ui, and authentication packages are intentionally omitted for a lighter setup using **Material-UI (`sx` prop)** with direct access.

### Step 2.5 — Optional / Phase 2+ Packages

```bash
# npm install docx           # Export humanized output as .docx file
# npm install recharts       # History score distribution charts
# npm install tesseract.js   # Local OCR fallback for scanned PDFs
```

## 3. Database Schema & Core Entities

Define models and relationships in `prisma/schema.prisma`.

### SQLite-to-Neon Portability Rule

Because SQLite does **not** support Prisma native `enum` blocks or scalar array columns (`String[]`), store categorical fields as `String` (strictly validated with Zod enums in TypeScript) and store array/object payloads as JSON-encoded `String` columns. **UI components must never see raw `*Json` string fields**—always parse and map them into clean domain types inside `src/features/history/server/queries/`.

**Local Development Datasource (SQLite):**

```prisma
datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}
```

**Production Datasource (Neon PostgreSQL in Phase 5):**

```prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")   // Neon pooled connection string
  directUrl = env("DIRECT_URL")     // Neon direct connection string (migrations)
}
```

### Core Models (No User / Auth Tables)

* **Entity 1: `DetectionRecord`**
  * Fields: `id` (PK, String), `inputType` (String: `"TEXT" | "PDF" | "DOCX"`), `fileName` (String?), `wordCount` (Int), `score` (Int, `0–100`), `label` (String: `"LIKELY_HUMAN" | "MIXED" | "LIKELY_AI"`), `confidence` (String: `"LOW" | "MEDIUM" | "HIGH"`), `summary` (String), `signalsJson` (String), `flaggedParagraphsJson` (String), `statsJson` (String), `excerptPreview` (String, truncated max 500 chars), `analysisMethod` (String), `modelUsed` (String), `createdAt` (DateTime)

* **Entity 2: `HumanizationRecord`**
  * Fields: `id` (PK, String), `sourceDetectionId` (FK -> `DetectionRecord.id`, nullable), `inputType` (String: `"TEXT" | "PDF" | "DOCX"`), `fileName` (String?), `language` (String: `"id" | "en"`), `tone` (String: `"casual" | "semi-formal" | "formal-natural"`), `intensity` (String: `"light" | "medium" | "strong"`), `changesJson` (String), `warningsJson` (String), `beforeStatsJson` (String), `afterStatsJson` (String), `inputPreview` (String, truncated max 500 chars), `outputPreview` (String, truncated max 500 chars), `modelUsed` (String), `createdAt` (DateTime)

### Relationships & Privacy

* One `DetectionRecord` may link to zero or more `HumanizationRecord` rows via `sourceDetectionId` (`onDelete: SetNull` so humanization history remains valid if the original detection record is deleted).
* Full raw uploaded documents are processed strictly in memory and are **not** stored in the database by default (privacy-by-design).

## 4. Directory Structure (`bulletproof-react` Standard)

Strictly follow this layout. Keep `src/app/` thin (routing, layout, providers, and cross-feature composition only). Keep `src/components/` strictly domain-agnostic. All filenames and directories use `kebab-case`.

```text
├── prisma/
│   ├── schema.prisma                   # Active DB schema (SQLite locally)
│   ├── migrations/                     # Local SQLite migration history (do NOT reuse on Postgres)
│   └── seed.ts                         # Sample detection/humanization records
├── public/                             # Static assets (icons, images)
├── src/
│   ├── config/                         # 1. ENVIRONMENT & APP CONFIG
│   │   └── env.ts                      # Single Zod-validated env loader (server-only secrets)
│   │
│   ├── app/                            # 2. APPLICATION LAYER (Routing, Providers, Composition)
│   │   ├── provider.tsx                # App-level MUI ThemeProvider + QueryClientProvider + Toaster
│   │   ├── layout.tsx                  # Root layout (Fonts, <AppProvider>, Navbar, PrivacyBanner)
│   │   ├── (public)/
│   │   │   ├── _components/
│   │   │   │   └── workspace-shell.tsx # Cross-feature composition (Detector <-> Humanizer tabs)
│   │   │   └── page.tsx                # Mounts <WorkspaceShell />
│   │   ├── history/
│   │   │   ├── page.tsx                # Calls history queries & renders feature UI
│   │   │   ├── loading.tsx             # Skeleton fallback UI
│   │   │   ├── error.tsx               # Route error boundary
│   │   │   └── [id]/
│   │   │       ├── page.tsx            # Detailed detection/humanization report
│   │   │       └── loading.tsx
│   │   └── api/                        # Node.js file/LLM Route Handlers
│   │       ├── detect/route.ts         # POST multipart/JSON -> AI detection (runtime='nodejs')
│   │       └── humanize/route.ts       # POST multipart/JSON -> Style rewrite (runtime='nodejs')
│   │
│   ├── features/                       # 3. FEATURE MODULES (Self-contained, no cross-imports)
│   │   ├── ai-detector/
│   │   │   ├── api/                    # Client API wrappers + TanStack Query hooks (use-detect-content.ts)
│   │   │   ├── components/             # detector-panel.tsx, score-gauge.tsx,
│   │   │   │                           # signal-list.tsx, flagged-paragraphs.tsx
│   │   │   ├── schemas/                # detection-schema.ts (Shared Zod request/response schemas)
│   │   │   ├── server/                 # Server-only code (`import 'server-only'`)
│   │   │   │   ├── detector-provider.ts # Port interface for swappable AI detectors
│   │   │   │   └── gemini-detector.ts  # Gemini adapter + threshold calibration
│   │   │   ├── types/                  # detection.types.ts
│   │   │   └── index.ts                # Public feature API (client-safe exports ONLY)
│   │   │
│   │   ├── text-humanizer/
│   │   │   ├── api/                    # Client API wrappers + TanStack Query hooks (use-humanize-text.ts)
│   │   │   ├── components/             # humanizer-panel.tsx, tone-controls.tsx,
│   │   │   │                           # side-by-side-diff.tsx, metric-comparison.tsx
│   │   │   ├── schemas/                # humanizer-schema.ts (Shared Zod request/response schemas)
│   │   │   ├── server/                 # Server-only code (`import 'server-only'`)
│   │   │   │   └── gemini-humanizer.ts # Gemini style rewrite + fact-check warnings
│   │   │   ├── types/                  # humanizer.types.ts
│   │   │   └── index.ts                # Public feature API (client-safe exports ONLY)
│   │   │
│   │   └── history/
│   │       ├── components/             # history-table.tsx, history-detail-card.tsx
│   │       ├── schemas/                # history-schema.ts (Zod)
│   │       ├── server/                 # Server-only code (`import 'server-only'`)
│   │       │   ├── actions/            # save-detection.ts, save-humanization.ts, delete-record.ts
│   │       │   ├── queries/            # get-history.ts, get-history-by-id.ts
│   │       │   └── mappers.ts          # Maps Prisma *Json rows -> clean domain types
│   │       ├── types/                  # history.types.ts
│   │       └── index.ts                # Public feature API (client-safe exports ONLY)
│   │
│   ├── components/                     # 4. SHARED UI LAYER (Strictly domain-agnostic)
│   │   ├── ui/                         # Base MUI wrappers (buttons, cards, status chips)
│   │   └── shared/                     # navbar.tsx, privacy-banner.tsx, file-dropzone.tsx,
│   │                                   # empty-state.tsx, confirm-dialog.tsx
│   │
│   ├── lib/                            # 5. INFRASTRUCTURE, EXTRACTORS & PURE UTILITIES
│   │   ├── db.ts                       # Singleton PrismaClient instance
│   │   ├── gemini.ts                   # Singleton @google/genai client (reads src/config/env.ts)
│   │   ├── api-client.ts               # Shared fetch wrapper + standardized error parsing
│   │   ├── file-validator.ts           # Magic-byte MIME validation & size limits (max 4 MB)
│   │   ├── text-stats.ts               # Deterministic metrics (words, sentences, burstiness)
│   │   ├── fact-checker.ts             # Regex preservation check (numbers, dates, %, URLs)
│   │   ├── extractors/
│   │   │   ├── extract-text.ts         # Dispatcher routing TEXT / DOCX / PDF safely
│   │   │   ├── docx-extractor.ts       # mammoth raw text extraction
│   │   │   └── pdf-extractor.ts        # unpdf extraction + scanned-PDF empty-text detection
│   │   └── utils.ts                    # Safe JSON parsers, date formatters, truncation helpers
│   │
│   └── types/                          # 6. GLOBAL TYPES
│       └── action-response.ts          # Standardized Server Action & API error contracts
├── eslint.config.mjs                   # Enforces `import/no-restricted-paths` boundaries
├── .env                                # Local secrets (gitignored)
├── .env.example                        # Safe template for local SQLite & prod Neon variables
└── next.config.ts                      # Add serverExternalPackages if needed for PDF/DOCX libs
```

## 5. Feature Specifications (API Routes, Queries & Actions)

### Feature 1: AI Content Detector

* **API Route:** `src/app/api/detect/route.ts` (`POST`, `export const runtime = 'nodejs'`)
  1. Parse `JSON` (`{ text }`) or `multipart/form-data` (`{ file }`).
  2. Validate size (`<= 4 MB` for Vercel compatibility) & magic bytes for PDF/DOCX.
  3. Extract and normalize text via `src/lib/extractors/extract-text.ts`:
     * Reject empty PDF text with a clear message (*"Likely a scanned image PDF"*).
     * Reject text exceeding MVP word limit (e.g., `2,000 words`) to protect quota.
     * Flag `confidence = "LOW"` when `wordCount < 150` (warn user if `< 50` words).
  4. Compute deterministic text metrics via `src/lib/text-stats.ts` (`wordCount`, `sentenceCount`, `avgWordsPerSentence`, `sentenceLengthVariation`).
  5. Call `detectWithGemini()` through the `DetectorProvider` interface (`src/features/ai-detector/server/gemini-detector.ts`) in **one single request** (`env.GEMINI_DETECT_MODEL`, default: `gemini-3.5-flash-lite`) using Structured Output (`responseJsonSchema`).
  6. Calibrate label server-side from `score`:
     * `0–34` → `LIKELY_HUMAN`
     * `35–64` → `MIXED`
     * `65–100` → `LIKELY_AI`
  7. Validate output with Zod and return structured JSON + disclaimer.

### Feature 2: Text Humanizer / Style Rewriter

* **API Route:** `src/app/api/humanize/route.ts` (`POST`, `export const runtime = 'nodejs'`)
  1. Parse `JSON` (`{ text, options, focusExcerpts? }`) or `multipart/form-data` (`{ file, language, tone, intensity, preserveFacts }`).
  2. Validate file/word count (MVP max `1,500–2,000` words per request).
  3. Compute `beforeStats` using `src/lib/text-stats.ts`.
  4. Call Gemini in **one single request** (`env.GEMINI_HUMANIZE_MODEL`, default: `gemini-3.8-flash`) with explicit style rules:
     * Vary sentence rhythm (mix short punchy sentences with longer ones).
     * Avoid formulaic Indonesian/English transitions (e.g., *"secara keseluruhan"*, *"penting untuk dicatat"*, *"di sisi lain"*, *"in conclusion"*, *"it is important to note"*).
     * Strictly lock requested register (`casual` / `semi-formal` / `formal-natural`).
     * Never invent facts or alter names, numbers, quotes, or technical terms.
  5. Compute `afterStats` using `src/lib/text-stats.ts` (zero extra LLM cost).
  6. Run `src/lib/fact-checker.ts` to verify numbers, years, percentages, and URLs from input still appear in `rewrittenText`; populate `warnings[]` if missing.
  7. Return `{ rewrittenText, changes, statsComparison, warnings, meta }`.
  8. Do **not** auto-loop `humanize → detect` on the backend (protects Free Tier RPD).

### Feature 3: Analysis & Rewrite History

* **Server-only Queries (`src/features/history/server/queries/`):**
  * `get-history.ts` — Fetch paginated list of `DetectionRecord` & `HumanizationRecord` ordered by `createdAt desc`, mapped via `mappers.ts`.
  * `get-history-by-id.ts` — Fetch single record by `id` and map `*Json` fields into clean TypeScript objects.
* **Server-only Actions (`src/features/history/server/actions/`):**
  * `save-detection.ts` — Validate payload → Insert `DetectionRecord` (truncated `excerptPreview` only) → `revalidatePath("/history")`.
  * `save-humanization.ts` — Validate payload → Insert `HumanizationRecord` → `revalidatePath("/history")`.
  * `delete-record.ts` — Validate `id` → Delete record → `revalidatePath("/history")`.

### Cross-Feature Workspace Composition (`app/` Layer)

* **Location:** `src/app/(public)/_components/workspace-shell.tsx` (mounted by `src/app/(public)/page.tsx`)
  * Connects `ai-detector` and `text-humanizer` via their public `index.ts` exports **without** any cross-feature imports:
    * **"Rewrite This Text"** transfers text + `flaggedParagraphs` excerpts from Detector → Humanizer.
    * **"Re-check Score"** transfers `rewrittenText` from Humanizer → Detector for 1 manual scan.

## 6. Strict Coding Rules, ESLint Boundaries & AI Agent Guardrails

### Rule 1 — Naming Conventions

* Use `kebab-case` for **all** files and directories (e.g., `detector-panel.tsx`).
* Use `PascalCase` for React component names and TypeScript types/interfaces.
* Use `camelCase` for functions, variables, hooks, and Server Actions.

### Rule 2 — Unidirectional Import Flow (Enforced by ESLint)

```text
config / lib / types / components  ──►  features/*  ──►  app/*
```

* **Cross-feature imports are FORBIDDEN** (e.g., `ai-detector` MUST NOT import from `text-humanizer`).
* `src/components/`, `src/lib/`, `src/config/`, and `src/types/` MUST NOT import from `src/features/` or `src/app/`.
* `src/features/` MUST NOT import from `src/app/`.
* External callers in `src/app/` should import client-safe UI/hooks from `@/features/<name>` (`index.ts`), and Route Handlers / Server Components import server logic explicitly from `@/features/<name>/server/...`.

**Required ESLint Boundary Config (`eslint.config.mjs` snippet using `eslint-plugin-import`):**

```js
'import/no-restricted-paths': [
  'error',
  {
    zones: [
      // Prevent cross-feature imports
      {
        target: './src/features/ai-detector',
        from: './src/features',
        except: ['./ai-detector'],
      },
      {
        target: './src/features/text-humanizer',
        from: './src/features',
        except: ['./text-humanizer'],
      },
      {
        target: './src/features/history',
        from: './src/features',
        except: ['./history'],
      },
      // Enforce unidirectional flow: features cannot import from app
      {
        target: './src/features',
        from: './src/app',
      },
      // Shared layers cannot import from features or app
      {
        target: ['./src/components', './src/lib', './src/config', './src/types'],
        from: ['./src/features', './src/app'],
      },
    ],
  },
],
```

### Rule 3 — Strict Server vs Client Isolation

* Every file inside `src/features/*/server/`, `src/lib/db.ts`, `src/lib/gemini.ts`, and `src/config/env.ts` MUST start with `import 'server-only';` (except Prisma CLI `seed.ts`).
* NEVER re-export `server/` modules inside a feature's root `index.ts` (keeps `index.ts` safe for `'use client'` components).
* NEVER write direct Prisma queries inside `src/app/**/page.tsx`.
* File upload parsing and Gemini API calls live exclusively in `src/app/api/detect/route.ts` and `src/app/api/humanize/route.ts` with `export const runtime = 'nodejs'`.

### Rule 4 — Standardized Contracts (`src/types/action-response.ts`)

Every Server Action MUST return this exact shape:

```ts
export type ActionResponse<T = null> = {
  success: boolean;
  message: string;
  data?: T;
  errors?: Record<string, string[]>;
};
```

API Route Handlers return consistent JSON error shapes:

```json
{ "success": false, "message": "string", "code": "string?", "errors": {} }
```

Handle HTTP `400` (validation), `413` (file too large), `429` (Gemini rate limit), `503` (Gemini service busy), and `500` (unexpected server errors) clearly.

### Rule 5 — Security, Privacy & Env Validation

* Validate all environment variables in `src/config/env.ts` using Zod (never scatter raw `process.env.*` across features).
* Validate 100% of API Route & Server Action inputs with Zod on the server.
* Validate uploaded files by magic bytes (PDF: `%PDF`; DOCX: ZIP/`PK` header + Word XML check), never trust browser MIME type or filename extension alone.
* NEVER prefix `GEMINI_API_KEY`, `DATABASE_URL`, or `DIRECT_URL` with `NEXT_PUBLIC_`.
* Keep code simple, linear, and readable: small single-purpose functions, explicit types, no unnecessary abstractions.

### Rule 6 — Gemini Free Tier Quota Protection

* Send exactly **1 Gemini API call per user action** (no automatic retry loops or multi-chunk fan-out in MVP).
* Surface user-friendly messages on HTTP `429` (quota exceeded) and HTTP `503` (temporary overload).
* Use separate env variables (`GEMINI_DETECT_MODEL` & `GEMINI_HUMANIZE_MODEL`) so models can be downgraded/swapped without code changes.

## 7. Step-by-Step Execution Planning (Atomic AI-Agent Tasks)
RULES MARKDONE [X] IF DONE

Execute **one task ID at a time** in strict order. Do NOT skip ahead or modify files outside the listed **Files**. After completing each phase, run its **Gate Check** command before starting the next phase.

### Phase 1 — Foundation, Config & Local SQLite Database

* [x] **Task 1.1 — Bootstrap project & install dependencies**
  * **Action:** Run commands from Section 2 (`Step 2.1` through `Step 2.4`).
  * **Verify:** `package.json` contains `@google/genai`, `zod`, `prisma`, `@prisma/client`, `server-only`, `mammoth`, `unpdf`, `@mui/material`, `@tanstack/react-query`, `sonner`, `eslint-plugin-import`.

* [x] **Task 1.2 — Environment template & Zod env loader**
  * **Files:** `.env.example`, `.env`, `src/config/env.ts`
  * **Spec:** Add `DATABASE_URL="file:./dev.db"`, `GEMINI_API_KEY=""`, `GEMINI_DETECT_MODEL="gemini-3.5-flash-lite"`, `GEMINI_HUMANIZE_MODEL="gemini-3.8-flash"`. In `src/config/env.ts`, add `import 'server-only';`, validate with Zod, and export typed `env`.

* [x] **Task 1.3 — Global types & Next.js config**
  * **Files:** `src/types/action-response.ts`, `next.config.ts`
  * **Spec:** Export `ActionResponse<T>` and `ApiErrorResponse`. In `next.config.ts`, configure `serverExternalPackages: ['mammoth', 'unpdf']` to prevent bundling issues in Node.js routes.

* [x] **Task 1.4 — ESLint architectural boundary rules**
  * **Files:** `eslint.config.mjs`
  * **Spec:** Add the `import/no-restricted-paths` snippet from Section 6 (Rule 2) so cross-feature and reversed imports fail lint immediately.

* [x] **Task 1.5 — Prisma schema (SQLite) & seed script**
  * **Files:** `prisma/schema.prisma`, `prisma/seed.ts`
  * **Spec:** Define `DetectionRecord` and `HumanizationRecord` from Section 3 using `String` enums and `*Json` columns. Seed 2 sample detection records and 1 linked humanization record in `prisma/seed.ts`.
  * **Commands:** `npx prisma migrate dev --name init && npx tsx prisma/seed.ts`

* [x] **Task 1.6 — Singleton infrastructure clients**
  * **Files:** `src/lib/db.ts`, `src/lib/gemini.ts`, `src/lib/api-client.ts`
  * **Spec:** Both `db.ts` and `gemini.ts` start with `import 'server-only';`. Export `prisma` singleton (`globalThis` guard) and `genAI` singleton using `env.GEMINI_API_KEY`. In `api-client.ts` (client-safe), export a typed `postApi<T>(url, body)` wrapper that parses `{ success: false, message, code }` errors consistently.

* [x] **Task 1.7 — App-level Providers & Root Layout**
  * **Files:** `src/app/provider.tsx`, `src/app/layout.tsx`
  * **Spec:** Mark `provider.tsx` with `'use client'`; wrap children in MUI `ThemeProvider` (with `CssBaseline`), TanStack `QueryClientProvider`, and Sonner `<Toaster position="top-right" richColors />`. Render `<AppProvider>` inside `src/app/layout.tsx`.

* **Phase 1 Gate Check:** Run `npx tsc --noEmit && npm run lint`. Both must pass with **0 errors**.

---


### Phase 2 — Pure Utilities & Document Extractors (`src/lib/`)

* [x] **Task 2.1 — Helper utilities**
  * **Files:** `src/lib/utils.ts`
  * **Spec:** Export `safeJsonParse<T>(raw: string, fallback: T): T`, `truncateText(text: string, maxLength = 500): string`, and `formatDateId(date: Date | string): string`.

* [x] **Task 2.2 — Deterministic text statistics**
  * **Files:** `src/lib/text-stats.ts`
  * **Spec:** Export `TextStats` type and `computeTextStats(text: string): TextStats` returning `{ wordCount, sentenceCount, avgWordsPerSentence, sentenceLengthVariation }`. Must be pure TypeScript (no Node/browser-only APIs).

* [x] **Task 2.3 — Fact preservation checker**
  * **Files:** `src/lib/fact-checker.ts`
  * **Spec:** Export `findMissingFacts(originalText: string, rewrittenText: string): string[]`. Extract numbers, 4-digit years, percentages (`\d+%`), and URLs via regex; return warning strings for tokens missing in `rewrittenText`.

* [x] **Task 2.4 — File magic-byte validator**
  * **Files:** `src/lib/file-validator.ts`
  * **Spec:** Export `MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024` and `validateDocumentFile(file: File): Promise<{ inputType: 'PDF' | 'DOCX'; buffer: Buffer }>`. Inspect leading magic bytes (`%PDF` for PDF; `PK` ZIP header for DOCX). Throw typed errors with HTTP status metadata (`400` invalid type, `413` too large).

* [x] **Task 2.5 — Document extractors (DOCX, PDF & Dispatcher)**
  * **Files:** `src/lib/extractors/docx-extractor.ts`, `src/lib/extractors/pdf-extractor.ts`, `src/lib/extractors/extract-text.ts`
  * **Spec:**
    * `docx-extractor.ts`: use `mammoth.extractRawText({ buffer })` and normalize whitespace.
    * `pdf-extractor.ts`: use `unpdf` (`extractText`) and throw a clear `400` error if extracted text is empty (*"PDF contains no readable text; likely a scanned image"*).
    * `extract-text.ts`: export `extractTextFromRequest(request: Request)` supporting both `application/json` (`{ text }`) and `multipart/form-data` (`file`). Return `{ inputType: 'TEXT' | 'PDF' | 'DOCX', fileName: string | null, text: string }`.

* **Phase 2 Gate Check:** Run `npx tsc --noEmit && npm run lint`. Zero errors.

---

### Phase 3 — Feature: AI Detector (`src/features/ai-detector/` + `api/detect`)

* [x] **Task 3.1 — Schemas & types**
  * **Files:** `src/features/ai-detector/schemas/detection-schema.ts`, `src/features/ai-detector/types/detection.types.ts`
  * **Spec:** Define Zod schemas for `detectTextInputSchema`, `geminiDetectionOutputSchema` (`score`, `summary`, `signals[]`, `flaggedParagraphs[]`), and `detectionResultSchema`. Re-export inferred TypeScript types in `detection.types.ts`.

* [x] **Task 3.2 — Detector port interface & Gemini adapter**
  * **Files:** `src/features/ai-detector/server/detector-provider.ts`, `src/features/ai-detector/server/gemini-detector.ts`
  * **Spec:** Add `import 'server-only';` to both. Define `DetectorProvider` interface in `detector-provider.ts`. Implement `geminiDetector` in `gemini-detector.ts`:
    * Enforce 1 single call to `genAI.models.generateContent` using `env.GEMINI_DETECT_MODEL` with JSON output schema.
    * Calibrate `label` server-side: `0–34` → `LIKELY_HUMAN`, `35–64` → `MIXED`, `65–100` → `LIKELY_AI`.
    * Set `confidence`: `< 150` words → `LOW`, `150–399` → `MEDIUM`, `>= 400` → `HIGH`.

* [x] **Task 3.3 — `POST /api/detect` Route Handler**
  * **Files:** `src/app/api/detect/route.ts`
  * **Spec:** Add `export const runtime = 'nodejs';`. Flow: `extractTextFromRequest` → reject `< 50` or `> 2000` words (`400`) → `computeTextStats` → `geminiDetector.analyze` → return JSON. Map Gemini `429` / `503` errors to clean HTTP `429` / `503` JSON responses.
  * **Deviation (implemented):** `export const runtime = 'nodejs'` was omitted — it is rejected by `nextConfig.cacheComponents` in Next.js 16.5.3 (Node is the default runtime anyway). Also maps `401`/`403` → `502 GEMINI_AUTH_FAILED` and fails fast when `GEMINI_API_KEY` is empty.

* [x] **Task 3.4 — Client mutation hook**
  * **Files:** `src/features/ai-detector/api/use-detect-content.ts`
  * **Spec:** `'use client'`; export `useDetectContent()` using TanStack Query `useMutation` accepting `{ text: string } | { file: File }` and calling `POST /api/detect`.

* [x] **Task 3.5 — Detector UI components & public barrel**
  * **Files:** `src/features/ai-detector/components/score-gauge.tsx`, `signal-list.tsx`, `flagged-paragraphs.tsx`, `detector-panel.tsx`, `src/features/ai-detector/index.ts`
  * **Spec:** Style strictly with MUI `sx` prop. Accept optional `initialText` prop and `onSendToHumanizer?: (payload: { text: string; focusExcerpts: string[] }) => void` callback. Export only client-safe components, hooks, schemas, and types from `index.ts` (NO `server/` exports).

* **Phase 3 Gate Check:** Run `npx tsc --noEmit && npm run lint`. Zero errors.

---

### Phase 4 — Feature: Text Humanizer (`src/features/text-humanizer/` + `api/humanize`)

* [x] **Task 4.1 — Schemas & types**
  * **Files:** `src/features/text-humanizer/schemas/humanizer-schema.ts`, `src/features/text-humanizer/types/humanizer.types.ts`
  * **Spec:** Define Zod enums for `language` (`'id' | 'en'`), `tone` (`'casual' | 'semi-formal' | 'formal-natural'`), `intensity` (`'light' | 'medium' | 'strong'`), `humanizeOptionsSchema`, and `humanizeResultSchema`.

* [x] **Task 4.2 — Gemini humanizer service**
  * **Files:** `src/features/text-humanizer/server/gemini-humanizer.ts`
  * **Spec:** Add `import 'server-only';`. Call `genAI.models.generateContent` **once** using `env.GEMINI_HUMANIZE_MODEL`. Inject strict anti-cliché rules (Indonesian & English), sentence rhythm variation, and locked tone register. Compute `beforeStats` & `afterStats` via `computeTextStats`, and `warnings` via `findMissingFacts`.

* [x] **Task 4.3 — `POST /api/humanize` Route Handler**
  * **Files:** `src/app/api/humanize/route.ts`
  * **Spec:** Add `export const runtime = 'nodejs';`. Flow: `extractTextFromRequest` (or JSON body with `options` + optional `focusExcerpts`) → enforce max `2000` words (`400`) → `humanizeWithGemini` → return JSON with HTTP `429`/`503` mapping.
  * **Deviation (implemented):** Same as Task 3.3 — `export const runtime = 'nodejs'` omitted (rejected by `nextConfig.cacheComponents` in Next.js 16.5.3; Node is the default runtime). Also maps `401`/`403` → `502 GEMINI_AUTH_FAILED` and fails fast when `GEMINI_API_KEY` is empty. Multipart options (`language`, `tone`, `intensity`, `preserveFacts`) are read from a cloned request after `extractTextFromRequest` consumes the body.

* [x] **Task 4.4 — Client mutation hook**
  * **Files:** `src/features/text-humanizer/api/use-humanize-text.ts`
  * **Spec:** `'use client'`; export `useHumanizeText()` using TanStack Query `useMutation` calling `POST /api/humanize`.

* [x] **Task 4.5 — Humanizer UI components & public barrel**
  * **Files:** `src/features/text-humanizer/components/tone-controls.tsx`, `metric-comparison.tsx`, `side-by-side-diff.tsx`, `humanizer-panel.tsx`, `src/features/text-humanizer/index.ts`
  * **Spec:** Style with MUI `sx` prop. Accept optional `initialText`, `focusExcerpts`, and `onRecheckScore?: (rewrittenText: string) => void` callback. Include copy-to-clipboard button with Sonner toast and optional `.txt` download button. Keep `index.ts` strictly client-safe.

* **Phase 4 Gate Check:** Run `npx tsc --noEmit && npm run lint`. Zero errors.

---

### Phase 5 — Shared UI, Workspace Composition & History Feature

* [x] **Task 5.1 — Shared domain-agnostic UI components**
  * **Files:** `src/components/shared/navbar.tsx`, `privacy-banner.tsx`, `file-dropzone.tsx`, `empty-state.tsx`, `confirm-dialog.tsx`
  * **Spec:** Pure UI using MUI `sx` prop. Must NOT import from `@/features/*` or `@/app/*`. `privacy-banner.tsx` must warn Free Tier users not to upload confidential documents.

* [x] **Task 5.2 — Workspace shell & root public page**
  * **Files:** `src/app/(public)/_components/workspace-shell.tsx`, `src/app/(public)/page.tsx`
  * **Spec:** `'use client'` inside `workspace-shell.tsx`; manages active tab (`detect` | `humanize`) and shared handoff state between `<DetectorPanel />` and `<HumanizerPanel />` (imported via each feature's `index.ts`). Mount `<WorkspaceShell />` in `src/app/(public)/page.tsx`.

* [x] **Task 5.3 — History schemas, types & Prisma mapper**
  * **Files:** `src/features/history/schemas/history-schema.ts`, `src/features/history/types/history.types.ts`, `src/features/history/server/mappers.ts`
  * **Spec:** `mappers.ts` (`import 'server-only';`) converts Prisma `DetectionRecord` / `HumanizationRecord` rows (parsing `*Json` string columns with `safeJsonParse`) into clean domain objects.

* [x] **Task 5.4 — History Server Queries & Server Actions**
  * **Files:** `src/features/history/server/queries/get-history.ts`, `get-history-by-id.ts`, `src/features/history/server/actions/save-detection.ts`, `save-humanization.ts`, `delete-record.ts`
  * **Spec:** All files start with `import 'server-only';` (plus `'use server';` on actions). Validate inputs with Zod, truncate previews to 500 chars, return `ActionResponse<T>`, and call `revalidatePath('/history')` after mutations.

* [x] **Task 5.5 — History UI & App Routes**
  * **Files:** `src/features/history/components/history-table.tsx`, `history-detail-card.tsx`, `src/features/history/index.ts`, `src/app/history/page.tsx`, `src/app/history/loading.tsx`, `src/app/history/error.tsx`, `src/app/history/[id]/page.tsx`, `src/app/history/[id]/loading.tsx`
  * **Spec:** `page.tsx` calls server queries and passes mapped objects to feature components. Add skeleton loaders, error boundary, and `EmptyState` when 0 records exist.

* **Phase 5 Gate Check:** Run `npx tsc --noEmit && npm run lint && npm run build`. All three must pass with **0 errors**.

---

### Phase 6 — End-to-End Local Verification

* [ ] **Task 6.1 — Manual functional matrix**
  * Detect Indonesian & English manual text (`< 50` words warning, `50–149` LOW confidence, `>= 400` words).
  * Detect real `.docx` and text-based `.pdf` files.
  * Detect a scanned image-only `.pdf` (confirm graceful `400` message).
  * Humanize text with a year/percentage (e.g., `2026`, `45%`) and confirm `metric-comparison` + `warnings` behavior.
  * Click **"Rewrite This Text"** (Detector → Humanizer) and **"Re-check Score"** (Humanizer → Detector).
  * Save records and verify list, detail page, and delete flow on `/history`.

* [x] **Task 6.2 — Error & boundary check**
  * Upload oversized file (`> 4 MB`) → verify `413` toast.
  * Rename `.txt` to `.pdf` and upload → verify magic-byte `400` rejection.
  * Confirm `npm run lint` reports zero `import/no-restricted-paths` violations.

---

### Phase 7 — Production Migration (SQLite → Neon PostgreSQL) & Vercel Deploy

* [ ] **Task 7.1 — Provision Neon & update Prisma datasource**
  * Copy pooled URL (`DATABASE_URL`) and direct URL (`DIRECT_URL`) from Neon dashboard.
  * Update `prisma/schema.prisma`: set `provider = "postgresql"` and add `directUrl = env("DIRECT_URL")`.

* [ ] **Task 7.2 — Clean PostgreSQL migration baseline**
  * Remove/archive local SQLite `prisma/migrations/` folder (do **not** apply SQLite SQL migrations to PostgreSQL).
  * Run `npx prisma migrate dev --name init_postgres` against a Neon dev branch (or `npx prisma db push` for initial schema sync, then `npx prisma migrate deploy` for subsequent releases).

* [ ] **Task 7.3 — Configure Vercel & verify production**
  * Ensure `package.json` includes `"postinstall": "prisma generate"` and build runs `prisma generate && next build`.
  * Set Vercel env vars: `DATABASE_URL`, `DIRECT_URL`, `GEMINI_API_KEY`, `GEMINI_DETECT_MODEL`, `GEMINI_HUMANIZE_MODEL`.
  * Deploy and smoke-test upload (`< 4.5 MB`), Gemini detection/humanization, Neon `/history` persistence, and privacy banner visibility.