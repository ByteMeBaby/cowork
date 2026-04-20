import { type Linter } from "eslint";
import eslint from "@eslint/js";
import tseslint from "typescript-eslint";
import reactPlugin from "eslint-plugin-react";
import reactHooksPlugin from "eslint-plugin-react-hooks";
import eslintConfigPrettier from "eslint-config-prettier";
import globals from "globals";

const reactFiles = ["apps/web/**/*.{ts,tsx}", "packages/ui/**/*.{ts,tsx}"];

export default [
  // ─── Global ignores ───────────────────────────────────────────────
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/.output/**",
      "**/.vinxi/**",
      "**/.turbo/**",
      "**/routeTree.gen.ts",
    ],
  },

  // ─── Base: JS recommended ─────────────────────────────────────────
  eslint.configs.recommended,

  // ─── TypeScript: strict + stylistic with type checking ─────────────
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,

  // ─── Global TypeScript parser options ──────────────────────────────
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },

  // ─── Custom rules for ALL TypeScript files ─────────────────────────
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      // Mandatory curly braces for all control statements
      curly: ["error", "all"],

      // Strict no-any (already in strictTypeChecked, ensure error level)
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unsafe-assignment": "error",
      "@typescript-eslint/no-unsafe-call": "error",
      "@typescript-eslint/no-unsafe-member-access": "error",
      "@typescript-eslint/no-unsafe-return": "error",
      "@typescript-eslint/no-unsafe-argument": "error",

      // Prefer const
      "prefer-const": "error",

      // No console.log in production code
      "no-console": "warn",

      // Enforce consistent type imports
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "inline-type-imports" },
      ],

      // Allow unused vars with underscore prefix
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],

      // Allow numbers and booleans in template literals
      "@typescript-eslint/restrict-template-expressions": [
        "error",
        { allowNumber: true, allowBoolean: true },
      ],
    },
  },

  // ─── React: apps/web + packages/ui ─────────────────────────────────
  {
    files: reactFiles,
    ...reactPlugin.configs.flat.recommended,
    ...reactPlugin.configs.flat["jsx-runtime"],
    languageOptions: {
      globals: {
        ...globals.browser,
      },
    },
    settings: {
      react: {
        version: "detect",
      },
    },
    rules: {
      // React 19: no need to import React
      "react/react-in-jsx-scope": "off",
      // TypeScript handles prop types
      "react/prop-types": "off",

      // Modern React patterns
      "react/self-closing-comp": "error",
      "react/jsx-no-target-blank": "error",
      "react/jsx-boolean-value": ["error", "never"],
      "react/jsx-curly-brace-presence": [
        "error",
        { props: "never", children: "never" },
      ],
      "react/hook-use-state": "error",
      "react/no-unstable-nested-components": "error",
      "react/jsx-no-useless-fragment": ["error", { allowExpressions: true }],
      "react/no-array-index-key": "warn",
      "react/function-component-definition": [
        "error",
        {
          namedComponents: "function-declaration",
          unnamedComponents: "arrow-function",
        },
      ],
    },
  },

  // ─── React Hooks + Compiler rules ──────────────────────────────────
  {
    files: reactFiles,
    plugins: {
      "react-hooks": reactHooksPlugin,
    },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      // React Compiler rules (merged into react-hooks v7+)
      "react-hooks/no-deriving-state-in-effects": "warn",
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/purity": "warn",
    },
  },

  // ─── API workspace: Bun/Node globals, no React ─────────────────────
  {
    files: ["apps/api/**/*.ts"],
    languageOptions: {
      globals: {
        ...globals.node,
        Bun: "readonly",
      },
    },
  },

  // ─── Test files: relaxed rules ─────────────────────────────────────
  {
    files: ["**/*.test.{ts,tsx}", "**/test/**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-unsafe-assignment": "off",
      "@typescript-eslint/no-unsafe-call": "off",
      "@typescript-eslint/no-unsafe-member-access": "off",
      "@typescript-eslint/no-unsafe-argument": "off",
      "@typescript-eslint/no-non-null-assertion": "off",
      "no-console": "off",
    },
  },

  // ─── shadcn/ui components: relax rules for generated code ──────────
  {
    files: ["packages/ui/src/components/**/*.tsx"],
    rules: {
      "@typescript-eslint/no-empty-object-type": "off",
    },
  },

  // ─── Prettier: MUST be last ────────────────────────────────────────
  eslintConfigPrettier,

  // ─── Re-enable rules that Prettier disables but doesn't cover ────
  {
    rules: {
      curly: ["error", "all"],
    },
  },
] satisfies Linter.Config[];
