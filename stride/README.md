# Stride Monorepo

Professional Turborepo workspace for **Stride** — tasks, habits, notes, courses, statistics, graph view, and Firebase sync across **desktop (Electron)**, **web (Next.js)**, and **mobile (Expo)**.

## Architecture

```
stride/
├── packages/shared/     ← TypeScript types, Firebase helpers, Zustand stores, utilities
├── apps/desktop/        ← Electron + Vite + React (original Stride UI, full feature set)
├── apps/web/            ← Next.js 14 marketing site + /app product
├── apps/mobile/         ← Expo SDK 51 + Expo Router
├── turbo.json
├── pnpm-workspace.yaml
└── .env.example
```

Data sync uses a **single Firestore document** per user: `users/{uid}/apps/my-life-pro` (same schema as the legacy desktop app).

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Desktop   │     │    Web      │     │   Mobile    │
│  (Electron) │     │  (Next.js)  │     │   (Expo)    │
└──────┬──────┘     └──────┬──────┘     └──────┬──────┘
       │                   │                   │
       └───────────────────┼───────────────────┘
                           │
                    ┌──────▼──────┐
                    │ @stride/    │
                    │ shared      │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │  Firebase   │
                    │  Firestore  │
                    └─────────────┘
```

## Quick start

```bash
git clone https://github.com/MO-NASSER9/stride
cd stride
pnpm install
cp .env.example .env
# Fill Firebase (and optional Google OAuth for mobile) keys
pnpm dev
```

Per app:

```bash
pnpm dev:desktop   # Electron + Vite
pnpm dev:web       # Next.js
pnpm dev:mobile    # Expo
```

Build everything:

```bash
pnpm build
```

## How to add a feature across all platforms

1. Update `packages/shared/src/types/index.ts` (interfaces).
2. Update the relevant module under `packages/shared/src/firebase/` (read/write helpers).
3. Update Zustand slices in `packages/shared/src/store/` if persisted state changes.
4. Run `pnpm type-check` and fix compile errors in `apps/desktop`, `apps/web`, and `apps/mobile`.
5. Adjust UI only in each app — **no duplicated business logic outside `packages/shared`.**

## Release (desktop + mobile artifacts)

```bash
git tag v1.0.0
git push origin v1.0.0
```

GitHub Actions (`.github/workflows/release.yml`) calls reusable desktop and mobile workflows, uploads installers, and creates a GitHub Release. Configure secrets (see below). EAS builds require `EXPO_TOKEN` and a linked Expo project.

## Environment variables

See `.env.example`. Summary:

| Variable | Used by |
|----------|---------|
| `VITE_FIREBASE_*` | Desktop (Vite) |
| `NEXT_PUBLIC_SITE_URL` | Web (SEO: Open Graph, sitemap, robots) |
| `NEXT_PUBLIC_FIREBASE_*` | Web |
| `EXPO_PUBLIC_FIREBASE_*` | Mobile |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Mobile Google sign-in (Expo Auth Session) |

## GitHub Actions secrets

Add under **Settings → Secrets and variables → Actions**:

- `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` — optional Vercel deploys
- `EXPO_TOKEN` — Expo Application Services builds
- `NEXT_PUBLIC_FIREBASE_*` (or repository variables) — CI builds for web
- `FIREBASE_SERVICE_ACCOUNT` — optional for admin tooling (not required for client apps)

## نظرة عربية سريعة

**Stride** مستودع أحادي (Turborepo + pnpm) يجمع تطبيق سطح المكتب (Electron + Vite)، الويب (Next.js 14)، والجوال (Expo) مع حزمة **`@stride/shared`** لمزامنة Firebase ونفس مخطط البيانات في Firestore.

- **التشغيل:** `pnpm install` → نسخ `.env.example` إلى `.env` وتعبئة مفاتيح Firebase (واختياريًا Google للجوال).
- **التطوير:** `pnpm dev:web` | `pnpm dev:desktop` | `pnpm dev:mobile` أو `pnpm dev` لتشغيل الكل بالتوازي.
- **الجودة:** `pnpm type-check`، `pnpm lint`، `pnpm format` / `pnpm format:check`.
- **الويب:** صفحة هبوط مع تمرير سلس (Lenis)، محرر ملاحظات **Quill**، حدود أخطاء (error boundaries)، وبيانات منظَّمة JSON-LD لمحركات البحث.

---

## Author

| | |
|---|---|
| **Name** | Mohamed Nasser Abdul-Hadi |
| **Title** | AI & Software Engineer |
| **Location** | Egypt |
| **Email** | [mohamed@users.noreply.github.com](mailto:mohamed@users.noreply.github.com) |
| **GitHub** | [https://github.com/MO-NASSER9](https://github.com/MO-NASSER9) |
| **LinkedIn** | [https://linkedin.com/in/mohamed-nasser-7857702b2/](https://linkedin.com/in/mohamed-nasser-7857702b2/) |

---

© 2026 Mohamed Nasser Abdul-Hadi · Built with ♥ in Egypt
