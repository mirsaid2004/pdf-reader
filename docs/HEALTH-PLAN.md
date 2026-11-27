# Project health plan

A refactor pass **before** new features (Listen, Quizzes, Scan). Goal: a codebase that is easier to navigate, has a real
UI kit, and has a safety net (CI + end-to-end tests) so that refactors and later features can't silently break things.
Behaviour should not change; every step must leave the app working.

Nothing here is approved yet. Decisions marked **(decide)** need the owner.

---

## Where we are (survey, Nov 2026)

| Area        | Finding                                                                                                                                                                                                                                             |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Structure   | Feature-Sliced Design: 6 layers, ~40 slices, each with `api/ lib/ model/ ui/` subfolders, for ~10k lines of code. Many slices hold one or two files.                                                                                                |
| Routing     | Routes in root `app/` are thin re-exports of `src/pages/*`. An empty root `pages/` folder must exist only so Next doesn't mistake `src/pages` for the Pages Router. The FSD `app` layer (`src/app`) clashes in name with the Next `app/` directory. |
| Naming      | Confusing pairs: `features/search-book` (in-book search) vs `features/search-books` (library filter); `entities/*/server.ts` vs `index.ts` split is easy to forget.                                                                                 |
| UI          | No component library. `shared/ui` has 7 hand-written pieces (dropdown, toast, skeleton…). 52 raw `<button>` elements styled one by one; 2 hand-rolled dialogs; opacity-based colours (`text-foreground/60` ×49, `border-foreground/15` ×19…).       |
| Theming     | Only 4 CSS tokens (`background`, `foreground`, `accent`, `accent-2`); dark mode follows the OS only, no toggle. Chart colours are a separate `.viz-root` set.                                                                                       |
| Large files | `widgets/pdf-reader/ui/reader-view.tsx` 574 lines; `page-view.tsx` 285; `upload-book-panel.tsx` 268; `use-book-search.ts` 250; `toolbar.tsx` 246.                                                                                                   |
| Tests       | 8 unit test files, all pure logic (tracker, stats, search index, fold, outline, rects, markdown, progress). No component tests, no E2E, no CI.                                                                                                      |
| Docs        | `CLAUDE.md` holds ~250 lines of architecture notes (valuable, but hard to scan). `README.md` is still the create-next-app boilerplate.                                                                                                              |

What's already good and should be kept: strict TypeScript, server-only boundaries (`server.ts`), `ActionResult`,
zod validation, pure + tested core logic (tracker, stats, search), presigned R2 flow, careful Next 16 handling.

---

## H1. Safety net first

Refactoring without tests means checking everything by hand. So before moving files:

1. **GitHub Actions CI** on pull requests: `typecheck`, `lint`, `format:check`, `test:unit`, `build`.
2. **Playwright smoke tests** (already planned in ROADMAP "Deferred §2"): sign-in (mocked session cookie), library
   loads, upload, open the reader and resume, highlight, bookmark. Needs the Neon test branch + test R2 bucket.
3. **Dead-code report** with `knip`, run once (`npx knip`) to list unused files/exports before the move, so we don't
   carry dead code into the new structure. Not added as a dependency unless wanted.

## H2. Simpler folder structure: done on `phase-10-restructure` (awaiting approval)

**Decision:** Option 1 (Next-native layout with domain modules) was chosen over keeping a simplified FSD. It was done
before H1, at the owner's request, so it was verified with typecheck, lint, unit tests, a production compile and a
manual browser check rather than E2E tests.

```
src/
  app/            routes, globals.css, icon; _components/ = app shell (header, user menu, landing page)
  modules/        auth, books, library, reader, annotations, stats
    <name>/index.ts          client-safe public API
    <name>/server/index.ts   server-only public API (queries, route-handler logic, async page components)
    <name>/{components,hooks,lib,actions,server}/, types.ts, schemas.ts
  components/     shared UI; components/ui = primitives (dropdown-menu, skeleton, toast)
  lib/            shared helpers safe everywhere (incl. storage-keys, public-env, auth-routes)
  server/         auth, db (client + schema), r2, env
  proxy.ts
```

What changed:

- 184 files moved with `git mv` (history kept); imports rewritten by a script, then duplicate imports merged and
  import groups sorted. No logic changes.
- The root `app/` and the empty root `pages/` folder are gone; `proxy.ts` moved to `src/proxy.ts` (Next requires it
  next to `app/`). The `src/pages` layer is gone: page components live in their module and are exported from
  `server/index.ts` (they read the DB, so they must never be reachable from the client-safe `index.ts`).
- `r2/keys.ts` became `lib/storage-keys.ts` because client code (upload validation) imports it; `@/server/r2` re-exports
  it. `shared/auth/routes.ts` became `lib/auth-routes.ts` (the proxy and client code import it).
- Boundaries are enforced in `eslint.config.mjs` (`no-restricted-imports`, built in): no deep imports into a module;
  `components`/`lib` can't import `modules`/`app`/`server`; `server` can't import `modules`/`components`/`app`;
  modules can't import routes.
- `drizzle.config.ts` (schema path), `.prettierrc.json` (Tailwind stylesheet path) and `CLAUDE.md` updated.

The cleanups planned as follow-ups (H4: splitting big files, renaming leftovers) are not part of this move.

## H3. UI kit and design tokens **(decide)**

### Recommended: shadcn/ui

Not an npm component library: its components are copied into `src/components/ui` and owned by us, built on Radix
primitives (accessible dialogs, menus, focus handling) and Tailwind 4, which we already use.

- **Replaces:** the hand-made dropdown menu, the 2 dialogs, the reader drawer (`Sheet`), sidebar tabs (`Tabs`),
  tooltips, and raw buttons (`Button` with variants). Toasts: keep ours or switch to `sonner` (shadcn's default).
- **Tokens:** adopt shadcn's semantic set (`muted-foreground`, `border`, `card`, `popover`, `primary`, `destructive`,
  `ring`…) mapped from the current colours, so `text-foreground/60` becomes `text-muted-foreground`, etc.
- **Dark mode toggle** (optional): class-based theme with `next-themes`, system as default.
- **Icons:** `lucide-react` replaces the few inline SVGs.
- **Dependencies to approve:** `radix-ui`, `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react`;
  optionally `sonner`, `next-themes`. Dev: the `shadcn` CLI via `npx`, not installed.

Alternatives considered: **Radix Themes** (styled, less control over look); **Mantine / MUI / Chakra** (own styling
systems that sit badly with Tailwind and add weight); **HeroUI** (Tailwind-based, but a package we don't own).

### Rollout

1. Tokens + `Button`, `Dialog`, `DropdownMenu`, `Tooltip` first; migrate shared pieces.
2. Then screen by screen: header → library (sidebar, cards, upload dialog) → reader toolbar/sidebar → stats →
   highlights page. Reader canvas/text layer and the chart stay custom.
3. Delete replaced `shared/ui` files as they go out of use.

## H4. Code-level cleanup

- **Split `reader-view.tsx`** (574 lines) into focused hooks/components: selection + highlight interaction,
  sidebar/drawer state, keyboard handling, the scroller/page list. Same for `toolbar.tsx` and
  `upload-book-panel.tsx` (state machine into a hook, steps into small components).
- **Review `use-book-search.ts`** (250 lines) for a pure core that can be unit-tested like `BookTextIndex`.
- Remove what `knip` reports as unused; tidy env/config access into `server/`.
- Small tooling fixes: `@types/node` to match Node 24; `npm audit` / Renovate or Dependabot for updates **(decide)**.

## H5. Docs

- Replace the README with real content: what it is, local setup, env table, scripts, deploy (from ROADMAP "Deferred §3").
- Move the long architecture notes from `CLAUDE.md` into `docs/architecture.md` (one section per module); keep
  `CLAUDE.md` to working rules, commands, Next 16 gotchas and a pointer to the architecture doc.

---

## Suggested order and size

| Step | What                                      | Size | Depends on         |
| ---- | ----------------------------------------- | ---- | ------------------ |
| H1   | CI + Playwright smoke tests + knip report | M    | test infra (DB/R2) |
| H2   | Folder restructure (moves, then cleanups) | M    | done (before H1)   |
| H3   | shadcn/ui + tokens, screen by screen      | L    | H2 (new paths)     |
| H4   | Split large components, dead code         | M    | H2                 |
| H5   | README + architecture doc                 | S    | H2                 |

H3 and H4 can overlap. Each step is its own branch and PR, approved before merging, per the project rules.

## Questions for the owner

1. ~~**Structure:**~~ decided: Option 1 (Next-native + domain modules).
2. **UI kit:** shadcn/ui, and which optional extras (`sonner`, `next-themes` dark-mode toggle)? _(Recommended: shadcn +
   both.)_
3. **Test infra:** can you create the Neon test branch and the test R2 bucket for E2E? (Same as ROADMAP question 1.)
4. **Dependency updates:** Renovate/Dependabot, or manual?
5. **Visual refresh:** is this a like-for-like migration, or also a chance to change the look (colours, typography,
   spacing)? A refresh is easier to do during H3 than after.
