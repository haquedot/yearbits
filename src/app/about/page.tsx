import type { Metadata } from "next"
import { BookOpen, Calendar, ShieldCheck } from "lucide-react"

import { AppLink } from "@/components/ui/app-link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Container } from "@/components/ui/container"
import { Flex } from "@/components/ui/flex"
import { Grid } from "@/components/ui/grid"
import { Heading } from "@/components/ui/heading"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import { Text } from "@/components/ui/text"

export const metadata: Metadata = {
  title: "About & Methodology",
  description:
    "How Yearbits calculates annual GitHub metrics, UTC calendar boundaries, and coverage disclosures.",
}

export default function AboutPage() {
  return (
    <Container size="lg" className="py-8 sm:py-12">
      <Stack gap="lg">
        <Surface variant="elevated" padding="lg">
          <Stack gap="sm">
            <Flex gap="xs" align="center">
              <BookOpen className="size-5 text-primary" aria-hidden="true" />
              <Text size="xs" weight="semibold" tone="primary">
                METHODOLOGY &amp; SCOPE
              </Text>
            </Flex>
            <Heading level={1} size="h1">
              How Yearbits Measures Your Year
            </Heading>
            <Text size="base" tone="muted" className="max-w-2xl">
              Yearbits turns public activity from supported platforms into concise visual recaps without visitor logins, scraping, or fabricated rankings. Yearbits is an independent application and is not affiliated with GitHub, Inc.
            </Text>
          </Stack>
        </Surface>

        <Grid columns={2} gap="md">
          <Card>
            <CardHeader>
              <Flex gap="xs" align="center">
                <Calendar className="size-4 text-primary" aria-hidden="true" />
                <CardTitle className="text-base">
                  Recognized Public Contributions &amp; UTC
                </CardTitle>
              </Flex>
            </CardHeader>
            <CardContent>
              <Stack gap="sm">
                <Text size="sm" tone="muted">
                  All periods span January 1 00:00:00 UTC to the end of the selected calendar year (or current UTC day for Year-to-Date recaps). Future days are excluded.
                </Text>
                <Text size="sm" tone="muted">
                  Contribution totals come from GitHub’s GraphQL contribution calendar (`totalContributions`) alongside category totals for commits, pull requests opened, issues opened, PR reviews, and repositories created.
                </Text>
              </Stack>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Flex gap="xs" align="center">
                <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
                <CardTitle className="text-base">
                  Missing Data, Streaks &amp; Consistency
                </CardTitle>
              </Flex>
            </CardHeader>
            <CardContent>
              <Stack gap="sm">
                <Text size="sm" tone="muted">
                  Verified zero-count days are stored distinctly from unknown dates (`null`). Unknown dates always break consecutive streak runs and suppress exact annual consistency percentages.
                </Text>
                <Text size="sm" tone="muted">
                  Ties for peak month, peak day, favorite weekday, or longest streak select the earliest UTC occurrence deterministically. Optional repository or language enrichment is excluded unless explicitly enabled.
                </Text>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Flex gap="sm" wrap="wrap">
          <AppLink href="/github" variant="primary">
            Generate GitHub Recap
          </AppLink>
          <AppLink href="/privacy" variant="outline">
            Privacy Disclosure
          </AppLink>
          <AppLink href="/terms" variant="outline">
            Terms of Use
          </AppLink>
        </Flex>
      </Stack>
    </Container>
  )
}

