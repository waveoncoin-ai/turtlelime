import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "assets_source/**",
    // Third-party Liquid Glass registry files (copied verbatim via shadcn)
    "src/components/liquid-glass/dom-snapshot.ts",
    "src/components/liquid-glass/engine.ts",
    "src/components/liquid-glass/glass-button.tsx",
    "src/components/liquid-glass/glass-button-group.tsx",
    "src/components/liquid-glass/glass-layer.tsx",
    "src/components/liquid-glass/glass-popup.tsx",
  ]),
]);

export default eslintConfig;
