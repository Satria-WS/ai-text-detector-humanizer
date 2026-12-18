import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "import/no-restricted-paths": [
        "error",
        {
          zones: [
            // Prevent cross-feature imports
            {
              target: "./src/features/ai-detector",
              from: "./src/features",
              except: ["./ai-detector"],
            },
            {
              target: "./src/features/text-humanizer",
              from: "./src/features",
              except: ["./text-humanizer"],
            },
            {
              target: "./src/features/history",
              from: "./src/features",
              except: ["./history"],
            },
            // Enforce unidirectional flow: features cannot import from app
            {
              target: "./src/features",
              from: "./src/app",
            },
            // Shared layers cannot import from features or app
            {
              target: [
                "./src/components",
                "./src/lib",
                "./src/config",
                "./src/types",
              ],
              from: ["./src/features", "./src/app"],
            },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
