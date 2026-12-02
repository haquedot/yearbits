// @vitest-environment node
import { ESLint } from "eslint"
import { beforeAll, describe, expect, it } from "vitest"

const eslint = new ESLint()

async function lintSnippet(code: string, filePath: string) {
  const [result] = await eslint.lintText(code, { filePath })
  return result?.messages ?? []
}

describe("ESLint UI, token, and architecture boundary enforcement", () => {
  beforeAll(async () => {
    await lintSnippet("export const warmup = 1\n", "src/lib/warmup.ts")
  }, 120_000)

  it(
    "allows sanctioned primitives and semantic tokens in pages and features",
    async () => {
      const messages = await lintSnippet(
        `import { Container } from "@/components/ui/container"
import { Heading } from "@/components/ui/heading"
import { Button } from "@/components/ui/button"

export default function SamplePage() {
  return (
    <Container>
      <Heading level={1}>Valid Heading</Heading>
      <Button type="button">Action</Button>
    </Container>
  )
}
`,
        "src/app/sample/page.tsx"
      )

      expect(messages.filter((m) => m.severity === 2)).toEqual([])
    },
    60_000
  )

  it("rejects raw HTML tags in feature components", async () => {
    const messages = await lintSnippet(
      `export function BadWidget() {
  return <div className="p-4">Raw div</div>
}
`,
      "src/features/landing/components/bad-widget.tsx"
    )

    expect(messages.some((m) => m.ruleId === "no-restricted-syntax")).toBe(true)
  })

  it("rejects direct motion.div usage in features", async () => {
    const messages = await lintSnippet(
      `import { motion } from "framer-motion"

export function BadMotion() {
  return <motion.div animate={{ opacity: 1 }} />
}
`,
      "src/features/landing/components/bad-motion.tsx"
    )

    expect(messages.some((m) => m.ruleId === "no-restricted-syntax")).toBe(true)
  })

  it("rejects hardcoded hex and arbitrary Tailwind color values", async () => {
    const hexMessages = await lintSnippet(
      `import { Surface } from "@/components/ui/surface"

export function BadColor() {
  return <Surface className="bg-[#af3e3e]" />
}
`,
      "src/features/landing/components/bad-color.tsx"
    )

    expect(hexMessages.some((m) => m.ruleId === "no-restricted-syntax")).toBe(
      true
    )
  })

  it("rejects concrete provider imports in story-player and wrapped core", async () => {
    const messages = await lintSnippet(
      `import { something } from "@/features/github/server/github.provider"
export const x = something
`,
      "src/features/story-player/components/bad-player.ts"
    )

    expect(messages.some((m) => m.ruleId === "no-restricted-imports")).toBe(
      true
    )
  })

  it("rejects server-only imports in client UI components", async () => {
    const messages = await lintSnippet(
      `import { getServerEnv } from "@/lib/server/env"
export const leak = getServerEnv
`,
      "src/components/layout/bad-header.ts"
    )

    expect(messages.some((m) => m.ruleId === "no-restricted-imports")).toBe(
      true
    )
  })

  it("rejects non-lucide icon libraries", async () => {
    const messages = await lintSnippet(
      `import { FaGithub } from "react-icons/fa"
export const icon = FaGithub
`,
      "src/features/landing/components/bad-icon.tsx"
    )

    expect(messages.some((m) => m.ruleId === "no-restricted-imports")).toBe(
      true
    )
  })
})

