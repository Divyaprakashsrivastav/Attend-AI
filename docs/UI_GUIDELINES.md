# AttendAI — UI Guidelines

> **Version:** 0.1.0  
> **Last Updated:** July 2026  
> **Design Philosophy:** Dark-first, premium, minimal — inspired by Vercel, Linear, and Stripe

---

## Design Principles

1. **Dark-first** — The default experience is dark mode. Light mode is a secondary override.
2. **Clarity over decoration** — Every visual element serves comprehension or action.
3. **Motion with purpose** — Animations guide attention; they never distract.
4. **Glass, not gloss** — Depth through transparency and blur, not skeuomorphic shadows.
5. **Accessible by default** — WCAG 2.1 AA compliance is non-negotiable.

---

## Typography

### Font families

| Token               | Family     | Usage                              |
| ------------------- | ---------- | ---------------------------------- |
| `--font-geist-sans` | Geist Sans | All UI text, headings, body        |
| `--font-geist-mono` | Geist Mono | Code, IDs, timestamps, data values |

Fonts are loaded via `next/font/google` with `display: swap` to prevent FOIT.

### Type scale

| Name       | Size                | Weight | Line height | Usage                            |
| ---------- | ------------------- | ------ | ----------- | -------------------------------- |
| `display`  | `4.5rem` / `72px`   | 700    | 1.05        | Hero headlines                   |
| `h1`       | `3rem` / `48px`     | 700    | 1.1         | Page titles                      |
| `h2`       | `2.25rem` / `36px`  | 700    | 1.15        | Section headers                  |
| `h3`       | `1.5rem` / `24px`   | 600    | 1.25        | Card titles                      |
| `h4`       | `1.125rem` / `18px` | 600    | 1.35        | Subsection labels                |
| `body-lg`  | `1.125rem` / `18px` | 400    | 1.6         | Hero subtitles, intros           |
| `body`     | `1rem` / `16px`     | 400    | 1.5         | Default body text                |
| `body-sm`  | `0.875rem` / `14px` | 400    | 1.5         | Secondary text, descriptions     |
| `caption`  | `0.75rem` / `12px`  | 500    | 1.4         | Labels, badges, metadata         |
| `overline` | `0.75rem` / `12px`  | 500    | 1.4         | Uppercase tracking-widest labels |

### Rules

- Headings use `tracking-tight` (-0.02em effective)
- Body text uses `text-muted-foreground` for secondary content
- Never use more than 2 font weights in a single component
- Minimum body text size: `14px` (never below on mobile)

---

## Spacing

Based on a **4px grid**. Use Tailwind spacing tokens exclusively.

| Token | Value   | Usage                     |
| ----- | ------- | ------------------------- |
| `1`   | `4px`   | Tight internal padding    |
| `2`   | `8px`   | Icon gaps, inline spacing |
| `3`   | `12px`  | Small component padding   |
| `4`   | `16px`  | Default component padding |
| `6`   | `24px`  | Card padding              |
| `8`   | `32px`  | Section internal gaps     |
| `12`  | `48px`  | Between content blocks    |
| `16`  | `64px`  | Section padding (mobile)  |
| `24`  | `96px`  | Section padding (desktop) |
| `32`  | `128px` | Hero vertical padding     |

### Layout containers

```tsx
// Standard page container
className = "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8";

// Section vertical rhythm
className = "py-24 md:py-32";

// Card internal padding
className = "p-6";
```

---

## Colors

### Dark-first palette (OKLCH)

Colors are defined as CSS custom properties in `src/app/globals.css` and mapped to Tailwind via `@theme inline`.

| Token                  | Role               | Value (dark)                          |
| ---------------------- | ------------------ | ------------------------------------- |
| `--background`         | Page background    | `oklch(0.141 0.005 285)` — near black |
| `--foreground`         | Primary text       | `oklch(0.985 0 0)` — near white       |
| `--card`               | Card surfaces      | `oklch(0.176 0.006 285)`              |
| `--muted`              | Subtle backgrounds | `oklch(0.244 0.006 286)`              |
| `--muted-foreground`   | Secondary text     | `oklch(0.705 0.015 286)`              |
| `--primary`            | Primary actions    | `oklch(0.92 0.004 286)` — white       |
| `--primary-foreground` | Text on primary    | `oklch(0.21 0.006 285)` — black       |
| `--border`             | Borders            | `oklch(1 0 0 / 10%)` — white 10%      |
| `--destructive`        | Errors, alerts     | `oklch(0.704 0.191 22)` — red         |
| `--ring`               | Focus rings        | `oklch(0.552 0.016 285)`              |

### Accent gradients

Used for highlights, hero text, and feature card hovers:

```css
/* Primary brand gradient */
from-violet-400 via-fuchsia-400 to-cyan-400

/* Feature card hover gradients */
from-blue-500/20 to-cyan-500/20      /* Bluetooth */
from-violet-500/20 to-purple-500/20  /* Face Recognition */
from-emerald-500/20 to-teal-500/20  /* Liveness */
```

### Semantic colors

| Purpose            | Color  | Tailwind                                |
| ------------------ | ------ | --------------------------------------- |
| Success / verified | Green  | `text-emerald-400`, `bg-emerald-500/10` |
| Warning / flagged  | Amber  | `text-amber-400`, `bg-amber-500/10`     |
| Error / proxy      | Red    | `text-destructive`, `bg-destructive/10` |
| Info / active      | Cyan   | `text-cyan-400`, `bg-cyan-500/10`       |
| AI / premium       | Violet | `text-violet-400`, `bg-violet-500/10`   |

### Rules

- Never use pure `#000` or `#FFF` — always use design tokens
- Borders are always low-opacity (`border-white/10`)
- Gradient text uses `bg-clip-text text-transparent`
- Status colors always include a matching `/10` background tint

---

## Icons

**Library:** Lucide React (`lucide-react`)

### Sizing

| Context               | Class     | Size |
| --------------------- | --------- | ---- |
| Inline with body text | `size-4`  | 16px |
| Button icons          | `size-4`  | 16px |
| Card feature icons    | `size-5`  | 20px |
| Section decorative    | `size-7`  | 28px |
| Empty states          | `size-12` | 48px |

### Rules

- Icons are always `aria-hidden` when decorative
- Interactive icons require `aria-label` on the parent button
- Icon color inherits from text color unless semantically colored
- Use outlined Lucide icons exclusively (no filled variants except `Play`)

### Domain icon mapping

| Feature          | Icon            |
| ---------------- | --------------- |
| Bluetooth        | `Bluetooth`     |
| Face Recognition | `ScanFace`      |
| Liveness         | `Eye`           |
| AI / Similarity  | `Brain`         |
| Analytics        | `BarChart3`     |
| Reports          | `FileText`      |
| Sessions         | `ClipboardList` |
| Security         | `ShieldCheck`   |
| Alerts           | `AlertTriangle` |

---

## Animations

**Library:** Framer Motion (`framer-motion`)

### Principles

- Animations run at 60fps — use `transform` and `opacity` only
- Respect `prefers-reduced-motion` (wrap in `useReducedMotion` check)
- Entrance animations fire once (`viewport: { once: true }`)
- Spring physics for interactive elements; easing curves for entrances

### Standard easing

```ts
// Primary ease — smooth deceleration
ease: [0.22, 1, 0.36, 1]

// Spring — interactive hovers
{ type: "spring", stiffness: 400, damping: 25 }
```

### Animation catalog

| Name           | Implementation                 | Usage                  |
| -------------- | ------------------------------ | ---------------------- |
| **Fade In**    | `opacity: 0 → 1` + `y: 32 → 0` | Section entrances      |
| **Slide**      | `x: ±32 → 0`                   | Horizontal reveals     |
| **Scale**      | `scale: 0.9 → 1`               | Card appearances       |
| **Float**      | `y: [-8, 8, -8]` infinite      | Hero dashboard cards   |
| **Hover lift** | `y: 0 → -4` on hover           | Feature cards, pricing |
| **Mouse glow** | Spring-tracked radial gradient | Hero background        |
| **Counter**    | `animate()` from 0 to value    | Statistics section     |
| **Accordion**  | Height expand/collapse         | FAQ section            |

### Duration guidelines

| Type                       | Duration    |
| -------------------------- | ----------- |
| Micro-interactions (hover) | `150–200ms` |
| Entrances                  | `500–600ms` |
| Floating loops             | `4–6s`      |
| Counter animations         | `2000ms`    |

### `FadeIn` component usage

```tsx
<FadeIn delay={0.1} direction="up">
  <h1>Content here</h1>
</FadeIn>
```

---

## Glassmorphism

The signature AttendAI visual treatment for cards, navbar, and overlays.

### `GlassCard` specification

```tsx
className={cn(
  "rounded-2xl",
  "border border-white/10",
  "bg-white/[0.03]",
  "backdrop-blur-xl",
  "shadow-[0_8px_32px_rgba(0,0,0,0.24)]",
)}
```

### Navbar glass (scrolled state)

```tsx
className={cn(
  "border-b border-white/10",
  "bg-background/60",
  "backdrop-blur-xl",
  "shadow-[0_4px_30px_rgba(0,0,0,0.3)]",
)}
```

### Rules

- Glass surfaces always have a visible border (`border-white/10`)
- Background opacity never exceeds `0.06` for readability
- `backdrop-blur-xl` is required — never use glass without blur
- Hover state: increase border to `border-white/20` and bg to `bg-white/[0.06]`

---

## Cards

### Variants

| Variant     | Usage                     | Key classes                                        |
| ----------- | ------------------------- | -------------------------------------------------- |
| **Glass**   | Testimonials, hero mockup | `GlassCard` component                              |
| **Feature** | Feature grid              | `border-white/10 bg-white/[0.02]` + hover gradient |
| **Stat**    | Dashboard metrics         | `border-white/10 bg-white/[0.03] p-3`              |
| **Pricing** | Pricing plans             | `GlassCard` + `border-violet-500/30` for popular   |

### Anatomy

```
┌─────────────────────────────────┐
│  [Icon]  Title                  │  ← icon container: size-11 rounded-xl
│                                 │
│  Description text in muted      │  ← text-sm text-muted-foreground
│  foreground color               │
└─────────────────────────────────┘
```

### Rules

- Border radius: `rounded-2xl` for cards, `rounded-xl` for inner elements
- Cards never have drop shadows without glass blur
- Interactive cards use `whileHover={{ y: -4 }}` from Framer Motion
- Card content padding: `p-6` standard, `p-4` compact

---

## Buttons

Built on shadcn/ui `Button` with CVA variants.

### Variants

| Variant       | Usage                  | Style                        |
| ------------- | ---------------------- | ---------------------------- |
| `default`     | Primary CTA            | White bg, black text         |
| `outline`     | Secondary actions      | `border-white/10 bg-white/5` |
| `ghost`       | Navbar links, tertiary | Transparent, hover bg        |
| `destructive` | Delete, block actions  | Red background               |
| `link`        | Inline text actions    | Underline on hover           |

### Sizes

| Size      | Height | Padding | Usage              |
| --------- | ------ | ------- | ------------------ |
| `sm`      | `32px` | `px-3`  | Navbar, compact UI |
| `default` | `36px` | `px-4`  | Standard actions   |
| `lg`      | `48px` | `px-6`  | Hero CTAs          |

### Rules

- Primary CTA on dark backgrounds: **white button, black text** (`bg-white text-black`)
- Hero CTAs use `size="lg"` with `h-12`
- Buttons with icons: icon after text for forward actions (`ArrowRight`), before for play/media
- Focus state: `ring-2 ring-ring ring-offset-2 ring-offset-background`
- Disabled: `opacity-50 pointer-events-none`

---

## Accessibility

### Requirements (WCAG 2.1 AA)

- Color contrast ratio ≥ 4.5:1 for body text, ≥ 3:1 for large text
- All interactive elements keyboard accessible
- Focus indicators visible on all focusable elements
- `aria-label` on icon-only buttons
- `aria-expanded` on accordion triggers
- Semantic HTML: `nav`, `main`, `section`, `footer`, heading hierarchy

### Implementation checklist

- [x] `lang="en"` on `<html>`
- [x] `suppressHydrationWarning` on `<html>` for theme provider
- [x] `aria-hidden` on decorative icons
- [x] `aria-label` on mobile menu toggle
- [ ] Skip-to-content link in app shell
- [ ] `prefers-reduced-motion` support in animations
- [ ] Screen reader testing with NVDA / VoiceOver

### Focus management

```tsx
// Focus ring utility (applied globally)
className =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
```

---

## Responsive Rules

### Breakpoints (Tailwind defaults)

| Breakpoint | Min width | Target        |
| ---------- | --------- | ------------- |
| `sm`       | `640px`   | Large phones  |
| `md`       | `768px`   | Tablets       |
| `lg`       | `1024px`  | Laptops       |
| `xl`       | `1280px`  | Desktops      |
| `2xl`      | `1536px`  | Large screens |

### Layout patterns

| Component         | Mobile                  | Tablet         | Desktop         |
| ----------------- | ----------------------- | -------------- | --------------- |
| Hero              | Stacked (text → mockup) | Stacked        | 2-column grid   |
| Feature grid      | 1 column                | 2 columns      | 3 columns       |
| Pricing           | 1 column                | 1 column       | 3 columns       |
| Dashboard preview | Sidebar hidden          | Sidebar hidden | Sidebar visible |
| Navbar            | Hamburger menu          | Hamburger menu | Full nav links  |
| Statistics        | 2×2 grid                | 2×2 grid       | 4 columns       |

### Mobile-first rules

- Write base styles for mobile; add `md:` and `lg:` overrides
- Touch targets minimum `44×44px`
- Hero headline: `text-5xl` mobile → `text-7xl` desktop
- Horizontal padding: `px-4` mobile → `px-8` desktop
- Floating hero cards: reduced offset on mobile (`-left-4` vs `-left-8`)

---

## Component Reference

| Component          | Path                                      | Purpose                   |
| ------------------ | ----------------------------------------- | ------------------------- |
| `GlassCard`        | `components/common/glass-card.tsx`        | Glassmorphic container    |
| `GradientText`     | `components/common/gradient-text.tsx`     | Brand gradient text       |
| `FadeIn`           | `components/common/fade-in.tsx`           | Scroll-triggered entrance |
| `SectionHeader`    | `components/common/section-header.tsx`    | Section title block       |
| `SectionContainer` | `components/common/section-container.tsx` | Section wrapper           |
| `AnimatedCounter`  | `components/common/animated-counter.tsx`  | Number animations         |
| `MouseGlow`        | `components/common/mouse-glow.tsx`        | Cursor-tracking glow      |
| `Button`           | `components/ui/button.tsx`                | All buttons               |
| `Badge`            | `components/ui/badge.tsx`                 | Status badges             |
| `Accordion`        | `components/ui/accordion.tsx`             | FAQ, collapsible          |

---

_All new UI must reference this document. Deviations require design review._
