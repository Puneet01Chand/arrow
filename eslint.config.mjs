import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // The 3D home page (restored from the original Aerovate site). The React
    // Compiler rules flag patterns its animation code relies on (refs carried
    // in the cart context, refs read while rendering motion), so they stay
    // warnings here, as they were in the original project.
    files: ["src/frontend/**"],
    rules: {
      "react-hooks/refs": "warn",
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/purity": "warn",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Reference project and raw photography kept beside the app.
    "skywarriors-main/**",
    "assets-source/**",
  ]),
]);

export default eslintConfig;
