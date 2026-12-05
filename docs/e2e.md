# End-to-end tests (Playwright)

The E2E suite drives a real production build (`next build && next start` on port **3100**) in headless Chromium, against a **separate test database and test bucket**. It never touches `.env.local`, your dev database or your real bucket.

```bash
npm run test:e2e                          # builds into .next-e2e, starts on :3100, runs every spec
npx playwright test e2e/reader.spec.ts    # one file
npx playwright test --ui                  # watch mode / debugging
```

Locally an already running server on :3100 is reused, so for repeated runs you can start it once yourself with the same env (or just let Playwright rebuild each time).

## How it works

- **Env.** `playwright.config.ts` loads env files with `NODE_ENV=test`, which reads `.env.test.local`, `.env.test` and `.env`, never `.env.local`. The app server gets an explicit env: every key that exists in `.env.local` is passed as blank (so `next start` can't pick up production values), then the test values on top.
- **Guard.** The run refuses to start if the test `DATABASE_URL` or `R2_BUCKET_NAME` is identical to the one in `.env.local`, and global setup checks the database is reachable and migrated and that the bucket is reachable.
- **Users.** No OAuth. Each test creates its own user (`e2e+<uuid>@example.test`), the default shelves and a database session row, then sets the `authjs.session-token` cookie. After the test the user row is deleted (everything cascades) along with every object under `users/<id>/` in the bucket. Tests are independent and run in parallel.
- **Books.** `e2e/fixtures/sample.pdf` (6 pages, outline, the unique word "zephyrine" on page 4) is put straight into the bucket and inserted as a row, exactly as an upload would. Only `upload.spec.ts` goes through the upload dialog. Regenerate the PDF with `node e2e/fixtures/make-sample-pdf.mjs` and keep `e2e/support/sample-book.ts` in sync.

| Spec          | Covers                                                                                                     |
| ------------- | ---------------------------------------------------------------------------------------------------------- |
| `auth`        | signed-out redirect to sign-in, signed-in library and user menu, sign out                                  |
| `upload`      | upload dialog: metadata read from the PDF, presigned PUT to R2, book opens                                 |
| `library`     | create / fill / rename / delete a shelf, title and author filter, delete a book                            |
| `reader`      | pages render, page field, contents (cleaned titles, jump), search jump, zoom/fit                           |
| `annotations` | bookmark persists, highlight with a note persists, Markdown export                                         |
| `progress`    | saved page, auto-shelving to Reading / Finished, library progress bar, resume, no saves before interaction |
| `regressions` | search still works after leaving the reader and coming back (hidden route)                                 |

## One-time setup

### 1. Test database (Neon)

Create a **branch** of your Neon project named e.g. `e2e` (Neon console → Branches → New branch, from `main`; "schema only" if offered, the tests don't need any data). Copy its **pooled** connection string.

Then apply migrations to it (after creating `.env.test.local`, step 4):

```bash
npm run db:migrate:test
```

Re-run it whenever a new migration lands (CI does this on every run).

### 2. Test bucket (Cloudflare R2)

1. R2 → Create bucket, e.g. `pdf-reader-e2e`. Keep it private.
2. Bucket → Settings → CORS policy → paste [`docs/r2-cors-test.json`](./r2-cors-test.json) (allows `http://localhost:3100`, GET/PUT/HEAD, `content-type` and `range` headers).
3. Optional: an Object lifecycle rule "delete objects after 1 day" as a safety net if a run is killed before cleanup.

### 3. API token for the test bucket

R2 → Manage API tokens → Create API token: **Object Read & Write**, applied to **the test bucket only**. Copy the Access Key ID and Secret Access Key. (A token scoped to one bucket can't list buckets; the checks only use the bucket itself.)

### 4. `.env.test.local`

Create `.env.test.local` in the project root (git-ignored, like every `.env*` file):

| Variable               | Value                                                                                                    |
| ---------------------- | -------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`         | Neon `e2e` branch pooled connection string                                                               |
| `AUTH_SECRET`          | any random string, e.g. `npx auth secret --raw` or `openssl rand -base64 33` (don't reuse production's)  |
| `R2_ACCOUNT_ID`        | your Cloudflare account id (same as production)                                                          |
| `R2_ACCESS_KEY_ID`     | from the test token                                                                                      |
| `R2_SECRET_ACCESS_KEY` | from the test token                                                                                      |
| `R2_BUCKET_NAME`       | `pdf-reader-e2e` (must differ from production's)                                                         |
| `R2_ENDPOINT`          | only for jurisdiction buckets, e.g. `https://<account>.eu.r2.cloudflarestorage.com`; otherwise leave out |
| `NEXT_PUBLIC_APP_URL`  | `http://localhost:3100` (used by `npm run r2:check:test` to check CORS; the test server sets it itself)  |

Not needed: the Google/GitHub OAuth keys (dummies are passed) and `NEXT_PUBLIC_MAX_UPLOAD_MB` (defaults to 50).

Check it:

```bash
npm run r2:check:test
```

### 5. Browser

```bash
npx playwright install chromium
```

### 6. CI (GitHub Actions)

The `e2e` job in `.github/workflows/ci.yml` runs on every pull request and push to `main` **when the secrets exist**; otherwise it prints a notice and passes (also for pull requests from forks, which never get secrets). Add these under GitHub → repository → Settings → Secrets and variables → Actions → New repository secret:

| Secret                     | Same value as                      |
| -------------------------- | ---------------------------------- |
| `E2E_DATABASE_URL`         | `DATABASE_URL`                     |
| `E2E_AUTH_SECRET`          | `AUTH_SECRET`                      |
| `E2E_R2_ACCOUNT_ID`        | `R2_ACCOUNT_ID`                    |
| `E2E_R2_ACCESS_KEY_ID`     | `R2_ACCESS_KEY_ID`                 |
| `E2E_R2_SECRET_ACCESS_KEY` | `R2_SECRET_ACCESS_KEY`             |
| `E2E_R2_BUCKET_NAME`       | `R2_BUCKET_NAME`                   |
| `E2E_R2_ENDPOINT`          | `R2_ENDPOINT` (only if you use it) |

The job migrates the test branch, runs the suite, and uploads the HTML report and traces as an artifact when it fails.

## Writing tests

- Use `test` and `expect` from `e2e/support/fixtures.ts`. Ask for `user` (signed in) and/or `book` (the sample book in their library); both are cleaned up for you.
- Prefer roles and accessible names (`getByRole("button", { name: "Next page" })`) over CSS. The reader's own helpers: `openReader`, `pageField`, `selectText`.
- Check stored state through `e2e/support/seed.ts` (`savedPage`, `bookShelfNames`) or `testDb()` when the UI alone can't prove it.
- Reading progress is only saved after a real interaction (click/key), with a 3 s debounce; wait for the `POST /api/books/<id>/reading` response rather than sleeping.
- Test client features by navigating away and back (client navigation hides routes instead of unmounting them).
