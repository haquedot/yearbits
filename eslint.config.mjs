import { defineConfig, globalIgnores } from "eslint/config"
import nextVitals from "eslint-config-next/core-web-vitals"
import nextTs from "eslint-config-next/typescript"

const PROVIDER_IMPORTS = [
  {
    group: [
      "@/features/github",
      "@/features/github/*",
      "**/features/github/**",
      "@/features/leetcode",
      "@/features/leetcode/*",
      "**/features/leetcode/**",
      "@/features/linkedin",
      "@/features/linkedin/*",
      "**/features/linkedin/**",
      "@/features/twitter",
      "@/features/twitter/*",
      "**/features/twitter/**",
      "@/features/instagram",
      "@/features/instagram/*",
      "**/features/instagram/**",
    ],
    message:
      "Core engine, story player, and sibling features cannot import concrete provider modules directly. Use provider-neutral contracts or the server registry.",
  },
]

const SERVER_ONLY_IMPORTS = [
  {
    group: [
      "@/lib/server/*",
      "@/features/*/server/*",
      "@/features/wrapped/registry/providers.server",
      "**/*.server",
      "**/*.server.*",
    ],
    message:
      "Client-facing UI and component layers cannot import server-only modules.",
  },
]

const ICON_LIBRARY_BAN = [
  {
    group: [
      "@heroicons/*",
      "react-icons",
      "react-icons/*",
      "@radix-ui/react-icons",
      "react-feather",
      "@tabler/icons-react",
    ],
    message: "Only lucide-react is permitted for icons.",
  },
]

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    "next-env.d.ts",
  ]),
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: ICON_LIBRARY_BAN,
        },
      ],
    },
  },
  // Strict shadcn UI & motion primitive enforcement in pages, features, and layouts
  {
    files: [
      "src/app/**/*.{ts,tsx}",
      "src/features/**/*.{ts,tsx}",
      "src/components/layout/**/*.{ts,tsx}",
    ],
    ignores: [
      "src/app/layout.tsx",
      "src/components/ui/chart.tsx",
      "src/features/sharing/server/render-image*.tsx",
      "**/__tests__/**",
      "**/*.test.*",
      "**/*.spec.*",
    ],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            'JSXOpeningElement[name.type="JSXIdentifier"][name.name=/^[a-z]/]',
          message:
            "Raw HTML/SVG JSX tags are disallowed in pages, features, and layouts. Use sanctioned primitives from @/components/ui.",
        },
        {
          selector:
            'JSXOpeningElement[name.type="JSXMemberExpression"][name.object.name="motion"]',
          message:
            "Direct motion.* JSX elements are disallowed outside src/components/ui. Use MotionBox or sanctioned motion primitives.",
        },
      ],
    },
  },
  // Semantic token enforcement across UI, pages, and features
  {
    files: [
      "src/app/**/*.{ts,tsx}",
      "src/features/**/*.{ts,tsx}",
      "src/components/**/*.{ts,tsx}",
    ],
    ignores: [
      "src/components/ui/chart.tsx",
      "src/features/sharing/server/render-image*.tsx",
      "**/__tests__/**",
      "**/*.test.*",
      "**/*.spec.*",
    ],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "Literal[value=/#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\\b/]",
          message:
            "Hardcoded hex colors are disallowed in UI code. Use semantic tokens from styles/tokens.css.",
        },
        {
          selector:
            "Literal[value=/\\b(?:rgb|rgba|hsl|hsla|oklch|oklab)\\s*\\(/i]",
          message:
            "Hardcoded color functions are disallowed in UI code. Use semantic tokens from styles/tokens.css.",
        },
        {
          selector:
            "Literal[value=/(?:bg|text|border|ring|fill|stroke|from|via|to)-\\[(?:#|rgb|hsl|oklch)/i]",
          message:
            "Arbitrary Tailwind color classes are disallowed. Use semantic color tokens.",
        },
        {
          selector:
            "TemplateElement[value.raw=/#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\\b|\\b(?:rgb|rgba|hsl|hsla|oklch|oklab)\\s*\\(|(?:bg|text|border|ring|fill|stroke|from|via|to)-\\[(?:#|rgb|hsl|oklch)/i]",
          message:
            "Hardcoded colors and arbitrary color classes are disallowed in template literals. Use semantic tokens.",
        },
      ],
    },
  },
  // Re-apply raw JSX + color rules together on pages/features/layouts (since flat config overrides same-named rule keys)
  {
    files: [
      "src/app/**/*.{ts,tsx}",
      "src/features/**/*.{ts,tsx}",
      "src/components/layout/**/*.{ts,tsx}",
    ],
    ignores: [
      "src/app/layout.tsx",
      "src/components/ui/chart.tsx",
      "src/features/sharing/server/render-image*.tsx",
      "**/__tests__/**",
      "**/*.test.*",
      "**/*.spec.*",
    ],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            'JSXOpeningElement[name.type="JSXIdentifier"][name.name=/^[a-z]/]',
          message:
            "Raw HTML/SVG JSX tags are disallowed in pages, features, and layouts. Use sanctioned primitives from @/components/ui.",
        },
        {
          selector:
            'JSXOpeningElement[name.type="JSXMemberExpression"][name.object.name="motion"]',
          message:
            "Direct motion.* JSX elements are disallowed outside src/components/ui. Use MotionBox or sanctioned motion primitives.",
        },
        {
          selector:
            "Literal[value=/#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\\b/]",
          message:
            "Hardcoded hex colors are disallowed in UI code. Use semantic tokens from styles/tokens.css.",
        },
        {
          selector:
            "Literal[value=/\\b(?:rgb|rgba|hsl|hsla|oklch|oklab)\\s*\\(/i]",
          message:
            "Hardcoded color functions are disallowed in UI code. Use semantic tokens from styles/tokens.css.",
        },
        {
          selector:
            "Literal[value=/(?:bg|text|border|ring|fill|stroke|from|via|to)-\\[(?:#|rgb|hsl|oklch)/i]",
          message:
            "Arbitrary Tailwind color classes are disallowed. Use semantic color tokens.",
        },
        {
          selector:
            "TemplateElement[value.raw=/#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\\b|\\b(?:rgb|rgba|hsl|hsla|oklch|oklab)\\s*\\(|(?:bg|text|border|ring|fill|stroke|from|via|to)-\\[(?:#|rgb|hsl|oklch)/i]",
          message:
            "Hardcoded colors and arbitrary color classes are disallowed in template literals. Use semantic tokens.",
        },
      ],
    },
  },
  // Core wrapped engine and non-registry features cannot import concrete providers
  {
    files: [
      "src/features/wrapped/**/*.{ts,tsx}",
      "src/features/story-player/**/*.{ts,tsx}",
      "src/features/landing/**/*.{ts,tsx}",
      "src/features/sharing/**/*.{ts,tsx}",
    ],
    ignores: [
      "src/features/wrapped/registry/providers.server.ts",
      "**/__tests__/**",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [...ICON_LIBRARY_BAN, ...PROVIDER_IMPORTS],
        },
      ],
    },
  },
  // Providers cannot import sibling providers
  {
    files: ["src/features/github/**/*.{ts,tsx}"],
    ignores: ["**/__tests__/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            ...ICON_LIBRARY_BAN,
            {
              group: [
                "@/features/leetcode*",
                "@/features/linkedin*",
                "@/features/twitter*",
                "@/features/instagram*",
              ],
              message: "Provider modules cannot import sibling providers.",
            },
          ],
        },
      ],
    },
  },
  // Client/UI component boundaries cannot import server-only modules
  {
    files: [
      "src/components/**/*.{ts,tsx}",
      "src/features/**/components/**/*.{ts,tsx}",
      "src/features/**/hooks/**/*.{ts,tsx}",
      "src/features/story-player/**/*.{ts,tsx}",
      "src/features/landing/**/*.{ts,tsx}",
    ],
    ignores: ["**/__tests__/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            ...ICON_LIBRARY_BAN,
            ...PROVIDER_IMPORTS,
            ...SERVER_ONLY_IMPORTS,
          ],
        },
      ],
    },
  },
])

export default eslintConfig
