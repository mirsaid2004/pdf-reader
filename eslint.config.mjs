import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

// Folder boundaries (see CLAUDE.md "Architecture"):
//   app -> modules -> components / lib / server.
// Modules are used only through their public entry points: `@/modules/<name>` (client-safe)
// and `@/modules/<name>/server` (server-only). `no-restricted-imports` replaces the whole option
// list per matching config block, so every block repeats the shared pattern.
const noDeepModuleImports = {
  regex: "^@/modules/[^/]+/(?!server$).+",
  message:
    "Import a module through its public API: @/modules/<name> or @/modules/<name>/server.",
};
const forbid = (layers, message) => ({
  group: layers.map((layer) => `@/${layer}`).flatMap((p) => [p, `${p}/**`]),
  message,
});
const boundaries = (...extra) => ({
  "no-restricted-imports": [
    "error",
    { patterns: [noDeepModuleImports, ...extra] },
  ],
});

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": "error",
      ...boundaries(),
    },
  },
  {
    files: ["src/modules/**"],
    rules: boundaries(
      forbid(["app"], "Modules must not import from routes (src/app)."),
    ),
  },
  {
    files: ["src/components/**"],
    rules: boundaries(
      forbid(
        ["app", "modules", "server"],
        "src/components holds shared UI only: no routes, modules or server code.",
      ),
    ),
  },
  {
    files: ["src/lib/**"],
    rules: boundaries(
      forbid(
        ["app", "modules", "components", "server"],
        "src/lib holds shared helpers only: no routes, modules, components or server code.",
      ),
    ),
  },
  {
    files: ["src/server/**"],
    rules: boundaries(
      forbid(
        ["app", "modules", "components"],
        "src/server is infrastructure: it must not depend on routes, modules or UI.",
      ),
    ),
  },
  // Must stay last: turns off stylistic rules that conflict with Prettier.
  prettier,
  globalIgnores([
    ".next/**",
    ".next-e2e/**",
    "playwright-report/**",
    "test-results/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "drizzle/**",
  ]),
]);

export default eslintConfig;
