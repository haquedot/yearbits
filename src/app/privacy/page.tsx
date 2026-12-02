import type { Metadata } from "next"
import { Lock } from "lucide-react"

import { AppLink } from "@/components/ui/app-link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Container } from "@/components/ui/container"
import { Flex } from "@/components/ui/flex"
import { Heading } from "@/components/ui/heading"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import { Text } from "@/components/ui/text"

export const metadata: Metadata = {
  title: "Privacy Disclosure",
  description:
    "Data collection, public caching windows, rate-limiting identifiers, and removal policy for Yearbits.",
}

export default function PrivacyPage() {
  return (
    <Container size="lg" className="py-8 sm:py-12">
      <Stack gap="lg">
        <Surface variant="elevated" padding="lg">
          <Stack gap="sm">
            <Flex gap="xs" align="center">
              <Lock className="size-5 text-primary" aria-hidden="true" />
              <Text size="xs" weight="semibold" tone="primary">
                PRIVACY DISCLOSURE
              </Text>
            </Flex>
            <Heading level={1} size="h1">
              Public Data &amp; Minimal Retention
            </Heading>
            <Text size="base" tone="muted" className="max-w-2xl">
              Yearbits operates without visitor accounts, persistent user databases, or private-repository OAuth flows in this release.
            </Text>
          </Stack>
        </Surface>

        <Stack gap="md">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                1. What Data Is Read &amp; Displayed
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Text size="sm" tone="muted">
                When you enter a public GitHub username, Yearbits queries GitHub’s public GraphQL profile and contribution calendar from the server. Private repository names, emails, private contributions, and server credentials are never requested for client display or exposed in API responses, exports, or server logs.
              </Text>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                2. Temporary Caching &amp; Rate Limiting
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Text size="sm" tone="muted">
                Sanitized annual recaps are cached temporarily (defaults: 1 hour for the active UTC year, 24 hours for historical years, and 5 minutes for missing-user negative lookups). Request IP headers are normalized solely for short 60-second fixed-window rate limits and are redacted from application logs. Story and summary URLs carry `noindex, nofollow` headers.
              </Text>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                3. Cache Removal Requests
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Text size="sm" tone="muted">
                Cached recaps expire automatically within their configured TTL window and are not permanently archived. To request early removal of a cached public recap or report an issue, open a request with the site operator via the Yearbits GitHub repository (`haquedot/yearbits`).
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
          <AppLink href="/terms" variant="outline">
            Terms of Use
          </AppLink>
        </Flex>
      </Stack>
    </Container>
  )
}

