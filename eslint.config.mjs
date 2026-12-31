import { fileURLToPath } from "node:url";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import betterTailwindcss from "eslint-plugin-better-tailwindcss";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["**/*.{js,jsx,ts,tsx}"],
    plugins: {
      "better-tailwindcss": betterTailwindcss,
    },
    settings: {
      "better-tailwindcss": {
        cwd: fileURLToPath(new URL(".", import.meta.url)),
        entryPoint: "src/app/globals.css",
        variables: ["^classNames?$", "^classes$", "^styles?$", ".*Styles$"],
      },
    },
    rules: {
      "better-tailwindcss/no-unnecessary-whitespace": "warn",
      "better-tailwindcss/enforce-consistent-line-wrapping": [
        "error",
        { printWidth: 100, strictness: "loose", preferSingleLine: true },
      ],
      "better-tailwindcss/enforce-canonical-classes": ["warn", { rootFontSize: 16 }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    ".local/**",
    ".storyblok/**",
    ".netlify/**",
    "test-results/**",
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
