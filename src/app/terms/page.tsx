import type { Metadata } from "next"
import { FileText } from "lucide-react"

import { AppLink } from "@/components/ui/app-link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Container } from "@/components/ui/container"
import { Flex } from "@/components/ui/flex"
import { Heading } from "@/components/ui/heading"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import { Text } from "@/components/ui/text"

export const metadata: Metadata = {
  title: "Terms & Acceptable Use",
  description:
    "Terms of use, rate limits, upstream data disclaimers, and non-affiliation notice for Yearbits.",
}

export default function TermsPage() {
  return (
    <Container size="lg" className="py-8 sm:py-12">
      <Stack gap="lg">
        <Surface variant="elevated" padding="lg">
          <Stack gap="sm">
            <Flex gap="xs" align="center">
              <FileText className="size-5 text-primary" aria-hidden="true" />
              <Text size="xs" weight="semibold" tone="primary">
                TERMS &amp; ACCEPTABLE USE
              </Text>
            </Flex>
            <Heading level={1} size="h1">
              Terms of Service &amp; Fair Use
            </Heading>
            <Text size="base" tone="muted" className="max-w-2xl">
              Yearbits provides informational public activity visualizations subject to upstream provider availability and request rate limits.
            </Text>
          </Stack>
        </Surface>

        <Stack gap="md">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">1. Public Use &amp; Rate Budgets</CardTitle>
            </CardHeader>
            <CardContent>
              <Text size="sm" tone="muted">
                Automated scraping, abuse of generation or PNG export endpoints, or attempts to circumvent per-client rate limits are prohibited. Yearbits strictly queries official upstream APIs using server-configured credentials.
              </Text>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                2. Accuracy &amp; Availability Disclaimer
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Text size="sm" tone="muted">
                Metrics reflect public data returned by upstream platforms at generation time and are provided as-is without warranty of uninterrupted availability or immutable long-term storage. Live links may update when cached entries refresh.
              </Text>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">3. Non-Affiliation</CardTitle>
            </CardHeader>
            <CardContent>
              <Text size="sm" tone="muted">
                Yearbits is not affiliated with, endorsed by, or sponsored by GitHub, Inc. or any upcoming listed platform.
              </Text>
            </CardContent>
          </Card>
        </Stack>

        <Flex gap="sm" wrap="wrap">
          <AppLink href="/" variant="primary">
            Back to Home
          </AppLink>
          <AppLink href="/about" variant="outline">
            Methodology
          </AppLink>
          <AppLink href="/privacy" variant="outline">
            Privacy Disclosure
          </AppLink>
        </Flex>
      </Stack>
    </Container>
  )
}

