import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

const forbidAi = {
  patterns: [
    {
      group: ["@/shared/ai", "@/shared/ai/*", "**/shared/ai", "**/shared/ai/*"],
      message: "PRD §7: web must never call an AI provider. Enqueue an admin task instead.",
    },
  ],
};

export default [
  { ignores: [".next/**", "dist/**", "node_modules/**", "data/**", ".taste-skill/**", ".agents/**", ".claude/**", "next-env.d.ts"] },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    // PRD §7: src/app (and the UI it renders) MUST NOT import src/shared/ai.
    files: ["src/app/**/*.{ts,tsx}", "src/components/**/*.{ts,tsx}", "src/lib/**/*.{ts,tsx}"],
    rules: { "no-restricted-imports": ["error", forbidAi] },
  },
];
