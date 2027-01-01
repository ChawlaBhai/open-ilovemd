import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // The readers of foreign files come without types for what they return.
      "@typescript-eslint/no-explicit-any": "off",
      // The saved theme, drafts and the preview are only known in the browser, after the first paint.
      "react-hooks/set-state-in-effect": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // copied or built by scripts/
    "public/**",
    "dist/**",
  ]),
]);

export default eslintConfig;
