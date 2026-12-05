import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { loadEnvConfig } from "@next/env";

/**
 * Environment for the end-to-end tests. Values come from `.env.test.local`
 * (loaded the way Next does in test mode, which never reads `.env.local`), so the
 * tests can only reach the test database and the test bucket.
 */

export const E2E_PORT = Number(process.env.E2E_PORT ?? 3100);
export const BASE_URL = `http://localhost:${E2E_PORT}`;

/** Must be set in `.env.test.local` (or the CI environment). */
export const REQUIRED_KEYS = [
  "DATABASE_URL",
  "AUTH_SECRET",
  "R2_ACCOUNT_ID",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
  "R2_BUCKET_NAME",
] as const;

/** Values the app needs that tests never use (no OAuth sign-in in E2E). */
const DUMMY_DEFAULTS: Record<string, string> = {
  AUTH_GOOGLE_ID: "e2e-unused",
  AUTH_GOOGLE_SECRET: "e2e-unused",
  AUTH_GITHUB_ID: "e2e-unused",
  AUTH_GITHUB_SECRET: "e2e-unused",
  NEXT_PUBLIC_MAX_UPLOAD_MB: "50",
};

const root = path.resolve(__dirname, "../..");
let loaded = false;

/** Loads `.env.test.local` / `.env.test` / `.env` into process.env (idempotent). */
export function loadTestEnv(): void {
  if (loaded) return;
  loaded = true;
  Object.assign(process.env, { NODE_ENV: "test" });
  loadEnvConfig(root, false, { info() {}, error: console.error });
}

/** Keys and values from `.env.local` (production settings), read only to keep them out. */
export function readLocalEnv(): Record<string, string> {
  const file = path.join(root, ".env.local");
  if (!existsSync(file)) return {};
  const env: Record<string, string> = {};
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(
      line,
    );
    if (!match) continue;
    env[match[1]!] = match[2]!.trim().replace(/^(['"])(.*)\1$/, "$2");
  }
  return env;
}

/** Throws if the test env points at the same database or bucket as `.env.local`. */
export function assertNotProduction(): void {
  loadTestEnv();
  const local = readLocalEnv();
  for (const key of ["DATABASE_URL", "R2_BUCKET_NAME"] as const) {
    if (local[key] && local[key] === process.env[key]) {
      throw new Error(
        `E2E: ${key} in the test env is the same as in .env.local. Refusing to run against production data.`,
      );
    }
  }
}

/** Throws unless every required key is set and none points at production. */
export function assertSafeTestEnv(): void {
  assertNotProduction();
  const missing = REQUIRED_KEYS.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(
      `E2E: missing ${missing.join(", ")}. Create .env.test.local (see docs/e2e.md).`,
    );
  }
}

/**
 * The environment for `next build` / `next start`. `next` loads `.env.local` in
 * production mode, so every key it holds is set here explicitly (blank when the
 * test env has no value) and `__NEXT_PROCESSED_ENV` tells it env files are done.
 */
export function appServerEnv(): Record<string, string> {
  // Checked here too: the web server starts before global setup runs.
  assertNotProduction();
  const env: Record<string, string> = {};
  for (const key of Object.keys(readLocalEnv())) env[key] = "";
  for (const key of [...REQUIRED_KEYS, "R2_ENDPOINT"]) {
    env[key] = process.env[key] ?? "";
  }
  for (const [key, value] of Object.entries(DUMMY_DEFAULTS)) {
    env[key] = process.env[key] || value;
  }
  return {
    ...env,
    NEXT_PUBLIC_APP_URL: BASE_URL,
    AUTH_URL: BASE_URL,
    NEXTAUTH_URL: BASE_URL,
    AUTH_TRUST_HOST: "true",
    NEXT_DIST_DIR: ".next-e2e",
    NEXT_TELEMETRY_DISABLED: "1",
    __NEXT_PROCESSED_ENV: "true",
  };
}
