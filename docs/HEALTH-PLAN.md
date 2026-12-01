# Project health plan

A refactor pass **before** new features (Listen, Quizzes, Scan). Goal: a codebase that is easier to navigate, has a real
UI kit, and has a safety net (CI + end-to-end tests) so that refactors and later features can't silently break things.
Behaviour should not change; every step must leave the app working.

H2 and H3 are merged; H1 part 1 (CI) is on `phase-12-ci`. Decisions marked **(decide)** need the owner.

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

Refactoring without tests means checking everything by hand. Split in two: CI and the dead-code report now
(`phase-12-ci`), Playwright later, once the test database and bucket exist.

**Part 1, done on `phase-12-ci` (awaiting approval):**

- Next.js 16.4.4 → **16.4.6** (and `eslint-config-next`): `next build` on 16.4.4 compiled, then stopped on a security
  notice for that version, so no build (local, CI, probably Netlify) could finish. 16.4.6 builds cleanly.
- `.github/workflows/ci.yml`: on pull requests and pushes to `main`, Node 24 with npm cache, `npm ci`, then
  typecheck, lint, `format:check`, `test:unit`, `build`. No secrets: verified that a copy of the repo without any
  `.env*` file builds (Auth.js config and server env are read lazily). Newer pushes cancel older runs.
- `knip` report (run once with `npx knip@5`, not a dependency). Results feed H4:
  - **No unused files.**
  - `@tailwindcss/turbopack` flagged unused: false positive (it's a loader string in `next.config.ts`).
  - `server-only` is imported by 21 server files but isn't in `package.json`; it resolves because Next bundles its
    own copy. Listing it explicitly is optional **(decide)**.
  - 76 unused exports, 37 unused exported types. Mostly module `index.ts` re-exports nothing outside the module
    imports (e.g. `library`'s `BookGrid`, `LibraryView`, `ShelfItem`; `reader`'s `SearchPanel`, `TocPanel`,
    `useBookSearch`), leftovers such as `getUserBooks`, `assertServerEnv`, `getOwnedBookStorage`,
    `DEFAULT_AFTER_SIGN_IN_PATH`, and unused shadcn sub-components (normal for copied primitives; keep those).

**Part 2, later:** Playwright smoke tests (below). The original list:

1. **GitHub Actions CI** on pull requests: `typecheck`, `lint`, `format:check`, `test:unit`, `build`.
2. **Playwright smoke tests** (already planned in ROADMAP "Deferred §2"): sign-in (mocked session cookie), library
   loads, upload, open the reader and resume, highlight, bookmark. Needs the Neon test branch + test R2 bucket.
3. **Dead-code report** with `knip`, run once (`npx knip`) to list unused files/exports before the move, so we don't
   carry dead code into the new structure. Not added as a dependency unless wanted.

## H2. Simpler folder structure: done (merged)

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

## H3. UI kit and design tokens: done (merged)

**Decisions:** shadcn/ui; keep our own toasts (no `sonner`); dark mode stays OS-based (no `next-themes` toggle for
now); like-for-like look, no visual refresh. Added: `radix-ui`, `class-variance-authority`, `clsx`, `tailwind-merge`,
`lucide-react`, `tw-animate-css` (dev).

What changed:

- **Tokens** in `globals.css` use shadcn's names but are derived from the existing `--background`/`--foreground`, so
  colours are unchanged. ~150 opacity classes (`text-foreground/60`, `bg-foreground/5`, `border-foreground/15`, …)
  became `text-muted-foreground`, `bg-muted`, `border-input`, etc. The old brand `accent` is now `brand` (shadcn's
  `accent` is the hover surface).
- **Primitives** in `components/ui`: button, input, label, textarea, dropdown-menu, dialog, alert-dialog,
  tabs, tuned to the old look (radius, menu padding, hover colour). The hand-made dropdown is gone.
- **Migrated:** header links and user menu (Radix `DropdownMenu`, was a native `popover` pinned to the viewport corner), error screens, sign-in buttons, library sidebar (shelf menu, rename/new shelf
  forms, search), book card menu (Radix menu with checkbox items), upload dialog (Radix `Dialog` instead of native
  `<dialog>`), reader toolbar (ghost icon buttons with lucide icons), reader sidebar tabs (Radix `Tabs`, panels kept
  mounted), search input, bookmarks/highlights panels, highlight popover and selection bar buttons, page-level links.
- **Behaviour changes (small, intended):** deleting a book now confirms in a dialog instead of inline text inside the
  menu; menus and tabs gain full keyboard support (arrow keys, typeahead, focus return).
- **Bug fixed on the way** (not UI): in-book search could stay on "Preparing…" forever when the reader opened with
  the Search tab already selected (or was hidden and shown again): the hook's cleanup aborted the run but never let
  `start()` run again. The cleanup now resets that flag and a stale timer.

Not done (kept custom on purpose, see `CLAUDE.md` "UI kit"): reader drawer frame, contents tree,
swatches, highlight popover positioning, toasts, chart. Possible follow-ups: `Sheet` for the narrow-screen reader
drawer, `Tooltip` for toolbar icons (they use `title` today), a theme toggle.

## H4. Code-level cleanup

- **Split `reader-view.tsx`** (574 lines) into focused hooks/components: selection + highlight interaction,
  sidebar/drawer state, keyboard handling, the scroller/page list. Same for `toolbar.tsx` and
  `upload-book-panel.tsx` (state machine into a hook, steps into small components).
- **Review `use-book-search.ts`** (250 lines) for a pure core that can be unit-tested like `BookTextIndex`.
- Remove what `knip` reported as unused (see H1 part 1): trim module `index.ts` files to what other modules import,
  delete dead functions; tidy env/config access into `server/`.
- Small tooling fixes: `@types/node` to match Node 24; `npm audit` / Renovate or Dependabot for updates **(decide)**.

## H5. Docs

- Replace the README with real content: what it is, local setup, env table, scripts, deploy (from ROADMAP "Deferred §3").
- Move the long architecture notes from `CLAUDE.md` into `docs/architecture.md` (one section per module); keep
  `CLAUDE.md` to working rules, commands, Next 16 gotchas and a pointer to the architecture doc.

---

## Suggested order and size

| Step | What                                      | Size | Depends on      |
| ---- | ----------------------------------------- | ---- | --------------- |
| H1   | CI + knip report; Playwright later        | M    | E2E: test DB/R2 |
| H2   | Folder restructure (moves, then cleanups) | M    | merged          |
| H3   | shadcn/ui + tokens, screen by screen      | L    | merged          |
| H4   | Split large components, dead code         | M    | H2              |
| H5   | README + architecture doc                 | S    | H2              |

H3 and H4 can overlap. Each step is its own branch and PR, approved before merging, per the project rules.

## Questions for the owner

1. ~~**Structure:**~~ decided: Option 1 (Next-native + domain modules).
2. ~~**UI kit:**~~ decided: shadcn/ui; own toasts kept; no theme toggle for now.
3. **Test infra:** can you create the Neon test branch and the test R2 bucket for E2E? (Same as ROADMAP question 1.)
4. **Dependency updates:** Renovate/Dependabot, or manual?
5. ~~**Visual refresh:**~~ decided: like-for-like for now.
