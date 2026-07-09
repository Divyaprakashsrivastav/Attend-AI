# AttendAI — Contributing Guide

> **Version:** 0.1.0  
> **Last Updated:** July 2026

---

## Welcome

Thank you for contributing to AttendAI. This guide ensures every contributor — engineer, designer, or intern — ships code that meets our production standards. Read this before your first PR.

---

## Getting Started

### Prerequisites

| Tool    | Version                    |
| ------- | -------------------------- |
| Node.js | ≥ 20.x                     |
| npm     | ≥ 10.x                     |
| Python  | ≥ 3.12 (backend, Phase 2+) |
| Git     | ≥ 2.40                     |
| Docker  | ≥ 24.x (backend, Phase 2+) |

### Local setup

```bash
# Clone the repository
git clone https://github.com/attendai/attendai.git
cd attendai

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env.local

# Start development server
npm run dev
# → http://localhost:3000
```

### Verify your setup

```bash
npm run typecheck   # TypeScript — must pass
npm run lint        # ESLint — must pass
npm run format:check # Prettier — must pass
npm run build       # Production build — must pass
```

---

## Branch Strategy

```
main          ← production-ready; protected
develop       ← integration branch (future)
feature/*     ← new features
fix/*         ← bug fixes
docs/*        ← documentation only
chore/*       ← tooling, deps, config
```

### Branch naming

```
feature/bluetooth-session-start
fix/navbar-mobile-menu-overflow
docs/api-authentication-endpoints
chore/upgrade-next-15-6
```

---

## Commit Style

We follow **Conventional Commits** for clear history and automated changelog generation.

### Format

```
<type>(<scope>): <subject>

[optional body]

[optional footer]
```

### Types

| Type       | When to use                          |
| ---------- | ------------------------------------ |
| `feat`     | New feature or capability            |
| `fix`      | Bug fix                              |
| `docs`     | Documentation only                   |
| `style`    | Formatting, no logic change          |
| `refactor` | Code restructure, no behavior change |
| `test`     | Adding or updating tests             |
| `chore`    | Build, deps, tooling                 |
| `perf`     | Performance improvement              |

### Examples

```
feat(landing): add pricing section with three tiers

fix(navbar): resolve blur not applying on Safari

docs(api): document bluetooth check-in endpoint

chore(deps): upgrade framer-motion to v12.42

feat(dashboard): implement attendance session start flow

fix(auth): handle expired refresh token gracefully
```

### Rules

- Subject line ≤ 72 characters
- Use imperative mood: "add" not "added" or "adds"
- No period at end of subject
- Reference issue numbers in footer: `Closes #42`

---

## Pull Request Process

1. **Create a branch** from `main` using the naming convention above
2. **Make focused changes** — one concern per PR
3. **Run all checks** locally before pushing
4. **Open a PR** with a clear title and description
5. **Request review** from at least one team member
6. **Address feedback** — resolve all comments before merge
7. **Squash merge** into `main`

### PR title format

Same as commit style: `feat(scope): description`

### PR description template

```markdown
## Summary

- What changed and why

## Test plan

- [ ] Verified locally on Chrome
- [ ] Verified on mobile viewport
- [ ] `npm run build` passes
- [ ] No new lint errors

## Screenshots (if UI change)

[attach before/after]
```

---

## Folder Conventions

```
attendai/
├── docs/                    # Project documentation (this folder)
├── public/                  # Static assets (favicon, og.png)
├── src/
│   ├── app/                 # Next.js App Router pages
│   │   ├── (auth)/          # Route groups (future)
│   │   ├── (dashboard)/     # Protected routes (future)
│   │   ├── layout.tsx       # Root layout
│   │   ├── page.tsx         # Home / landing page
│   │   ├── globals.css      # Global styles + design tokens
│   │   ├── loading.tsx      # Global loading UI
│   │   ├── error.tsx        # Global error boundary
│   │   └── not-found.tsx    # 404 page
│   ├── components/
│   │   ├── ui/              # shadcn primitives (Button, Badge…)
│   │   ├── common/          # Shared layout components
│   │   ├── landing/         # Landing page sections
│   │   ├── dashboard/       # App dashboard components (future)
│   │   └── layout/          # Legacy shell components
│   ├── config/              # App configuration (site, env)
│   ├── constants/           # Static constants and content
│   ├── hooks/               # Custom React hooks
│   ├── lib/                 # Utilities (cn, metadata, api client)
│   ├── providers/           # React context providers
│   ├── stores/              # Zustand stores
│   └── types/               # Shared TypeScript types
├── backend/                 # FastAPI backend (Phase 2)
└── components.json          # shadcn/ui config
```

### File placement rules

| What                  | Where                        |
| --------------------- | ---------------------------- |
| Page route            | `src/app/{route}/page.tsx`   |
| Reusable UI primitive | `src/components/ui/`         |
| Landing section       | `src/components/landing/`    |
| Dashboard widget      | `src/components/dashboard/`  |
| Shared layout piece   | `src/components/common/`     |
| Custom hook           | `src/hooks/use-{name}.ts`    |
| Static content/data   | `src/constants/`             |
| Type definitions      | `src/types/`                 |
| API client functions  | `src/lib/api/` (future)      |
| Zustand store         | `src/stores/{name}-store.ts` |

---

## Naming Conventions

### Files

| Type            | Convention                    | Example            |
| --------------- | ----------------------------- | ------------------ |
| React component | `kebab-case.tsx`              | `hero-section.tsx` |
| Hook            | `use-kebab-case.ts`           | `use-scroll.ts`    |
| Utility         | `kebab-case.ts`               | `metadata.ts`      |
| Store           | `kebab-case-store.ts`         | `app-store.ts`     |
| Constants       | `kebab-case.ts`               | `landing.ts`       |
| Types           | `kebab-case.ts` or `index.ts` | `index.ts`         |

### Code

| Type             | Convention              | Example                       |
| ---------------- | ----------------------- | ----------------------------- |
| React component  | `PascalCase`            | `HeroSection`                 |
| Function         | `camelCase`             | `constructMetadata`           |
| Constant         | `SCREAMING_SNAKE_CASE`  | `QUERY_STALE_TIME`            |
| Type / Interface | `PascalCase`            | `AttendanceRecord`            |
| Enum values      | `snake_case`            | `bluetooth+face`              |
| CSS variables    | `--kebab-case`          | `--muted-foreground`          |
| File exports     | Named exports preferred | `export function HeroSection` |

### Components

```tsx
// ✅ Correct — named export, PascalCase, props interface
interface HeroSectionProps {
  className?: string;
}

export function HeroSection({ className }: HeroSectionProps) {
  return <section className={cn("...", className)} />;
}

// ❌ Avoid — default export for components
export default function HeroSection() {}
```

---

## Code Formatting

### Prettier (enforced)

```json
{
  "semi": true,
  "singleQuote": false,
  "tabWidth": 2,
  "trailingComma": "all",
  "printWidth": 80
}
```

Run before committing:

```bash
npm run format        # Auto-fix
npm run format:check  # CI check
```

### ESLint (enforced)

- `eslint-config-next` — Next.js rules
- `eslint-config-prettier` — no conflicts with Prettier
- `eslint-plugin-prettier` — Prettier as ESLint rule
- `@tanstack/eslint-plugin-query` — TanStack Query best practices

```bash
npm run lint       # Check
npm run lint:fix   # Auto-fix
```

### TypeScript

- `strict: true` — always
- `noUncheckedIndexedAccess: true` — array access returns `T | undefined`
- No `any` — use `unknown` and narrow
- No `@ts-ignore` — use `@ts-expect-error` with explanation

---

## Best Practices

### React / Next.js

```tsx
// ✅ Server Component by default
export default function StudentsPage() {
  return <StudentList />;
}

// ✅ Client Component only when needed
"use client";
export function SessionControls() {
  const [active, setActive] = useState(false);
}

// ✅ Colocate data fetching in Server Components
async function StudentList() {
  const students = await getStudents();
  return <ul>{students.map(...)}</ul>;
}

// ❌ Avoid useEffect for data fetching
useEffect(() => { fetch(...) }, []); // Use TanStack Query instead
```

### State management

| State type                      | Tool                     |
| ------------------------------- | ------------------------ |
| Server data (API)               | TanStack Query           |
| UI state (sidebar, modals)      | Zustand                  |
| Form state                      | React Hook Form          |
| URL state (filters, pagination) | `searchParams` (Next.js) |

### Styling

```tsx
// ✅ Use cn() for conditional classes
import { cn } from "@/lib/utils";
className={cn("base-class", isActive && "active-class", className)}

// ✅ Use design tokens
className="bg-background text-foreground border-border"

// ❌ Avoid hardcoded colors
className="bg-[#0a0a0a] text-white"
```

### API calls (future)

```tsx
// ✅ TanStack Query hook
export function useStudents() {
  return useQuery({
    queryKey: ["students"],
    queryFn: () => api.get("/students"),
  });
}

// ✅ Zod validation on API responses
const StudentSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
});
```

### Error handling

```tsx
// ✅ Error boundaries per route
// src/app/dashboard/error.tsx

// ✅ Loading states per route
// src/app/dashboard/loading.tsx

// ✅ Empty states in components
if (students.length === 0) return <EmptyState />;
```

### Security

- Never commit `.env.local` or secrets
- Never store raw biometric images — embeddings only
- Validate all user input with Zod on client and Pydantic on server
- Use `institution_id` scope on every database query
- Sanitize any user-generated content before rendering

### Performance

- Use `next/image` for all images with explicit `width` and `height`
- Lazy load below-fold sections with `dynamic(() => import(...))`
- Keep client components small — push data fetching to server
- Use `viewport: { once: true }` on scroll animations

---

## Documentation

When adding a feature:

1. Update `ROADMAP.md` checkbox
2. Add API endpoints to `API_DOCUMENTATION.md`
3. Add database tables to `DATABASE_DESIGN.md`
4. Update `UI_GUIDELINES.md` if new patterns are introduced

---

## Code Review Checklist

Reviewers verify:

- [ ] TypeScript compiles with no errors
- [ ] ESLint and Prettier pass
- [ ] No `console.log` left in production code
- [ ] No hardcoded secrets or API keys
- [ ] Components are responsive (mobile + desktop)
- [ ] Accessible (keyboard nav, aria labels, contrast)
- [ ] Follows folder and naming conventions
- [ ] PR is focused — no unrelated changes

---

## Questions?

- **Product questions** → `docs/PROJECT_VISION.md`
- **Architecture questions** → `docs/SYSTEM_ARCHITECTURE.md`
- **Design questions** → `docs/UI_GUIDELINES.md`
- **API questions** → `docs/API_DOCUMENTATION.md`

---

_Great code is written once and read a hundred times. Optimize for the reader._
