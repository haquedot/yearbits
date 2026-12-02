import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import {
  ArrowLeft,
  Calendar,
  Clock,
  Flame,
  ShieldCheck,
} from "lucide-react"

import { ContentPageShell } from "@/components/layout/content-page-shell"
import { AppLink } from "@/components/ui/app-link"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Flex } from "@/components/ui/flex"
import { Grid } from "@/components/ui/grid"
import { Heading } from "@/components/ui/heading"
import { GardenCornerMedia, PlatformCardArtwork } from "@/components/ui/media"
import { PlatformIcon } from "@/components/ui/platform-icon"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import { Text } from "@/components/ui/text"
import { PrivateGitHubConnect } from "@/features/github/components/PrivateGitHubConnect"
import { ProfileLookupForm } from "@/features/landing"
import { LeetCodeImportExperience } from "@/features/leetcode"
import { LinkedInImportExperience } from "@/features/linkedin"
import { getPlatformMetadata } from "@/features/wrapped"

type PlatformPageProps = {
  params: Promise<{ platform: string }>
}

export async function generateMetadata({
  params,
}: PlatformPageProps): Promise<Metadata> {
  const { platform } = await params
  const meta = getPlatformMetadata(platform.toLowerCase())

  if (!meta) {
    return { title: "Platform Not Found" }
  }

  return {
    title: meta.enabled
      ? `${meta.name} Year in Review`
      : `${meta.name} (Coming Soon)`,
    description: meta.description,
  }
}

export default async function PlatformLandingPage({ params }: PlatformPageProps) {
  const { platform: rawPlatform } = await params
  const meta = getPlatformMetadata(rawPlatform.toLowerCase())

  if (!meta) {
    notFound()
  }

  if (rawPlatform !== meta.id) {
    redirect(`/${meta.id}`)
  }

  if (!meta.enabled) {
    return (
      <ContentPageShell
        size="md"
        breadcrumbs={[{ label: meta.name }]}
      >
        <Card>
          <CardHeader>
            <Flex gap="sm" align="center" justify="between" wrap="wrap">
              <Flex gap="sm" align="center">
                <Surface variant="muted" padding="sm" className="rounded-xl">
                  <PlatformIcon
                    name={meta.iconName}
                    className="size-6 text-primary"
                  />
                </Surface>
                <Stack gap="none">
                  <Heading level={1} size="h2">
                    {meta.name} Yearbits
                  </Heading>
                  <CardDescription>{meta.description}</CardDescription>
                </Stack>
              </Flex>
              <Badge variant="secondary">Coming Soon</Badge>
            </Flex>
          </CardHeader>
          <CardContent>
            <Stack gap="md">
              <Flex gap="xs" align="center">
                <Clock
                  className="size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <Text size="sm" tone="muted">
                  {meta.statusNote}
                </Text>
              </Flex>

              <Flex gap="sm" wrap="wrap">
                <AppLink href="/github" variant="primary">
                  Open GitHub Yearbits
                </AppLink>
                <AppLink href="/" variant="outline" className="gap-1.5">
                  <ArrowLeft className="size-4" aria-hidden="true" />
                  Back to Home
                </AppLink>
              </Flex>
            </Stack>
          </CardContent>
        </Card>
      </ContentPageShell>
    )
  }

  if (meta.id === "leetcode") {
    return (
      <ContentPageShell size="lg" breadcrumbs={[{ label: meta.name }]}>
        <LeetCodeImportExperience />
      </ContentPageShell>
    )
  }

  if (meta.id === "linkedin") {
    return (
      <ContentPageShell size="lg" breadcrumbs={[{ label: meta.name }]}>
        <LinkedInImportExperience />
      </ContentPageShell>
    )
  }

  return (
    <ContentPageShell
      size="lg"
      breadcrumbs={[{ label: meta.name }]}
    >
      <Surface
        id="generate"
        variant="elevated"
        padding="lg"
        className="relative overflow-hidden rounded-3xl bg-card/90 pb-10 backdrop-blur-[2px]"
      >
        <PlatformCardArtwork />

        <Stack gap="lg" className="relative z-10">
          <Flex
            gap="sm"
            align="start"
            wrap="wrap"
            justify="between"
            className="md:min-h-[116px] md:pt-2"
          >
            <Flex gap="sm" align="center" className="md:max-w-lg">
              <Surface
                variant="secondary"
                padding="sm"
                className="shrink-0 rounded-2xl shadow-tactile-sm"
              >
                <PlatformIcon
                  name={meta.iconName}
                  className="size-7 text-primary"
                />
              </Surface>
              <Stack gap="none">
                <Heading level={1} size="h1">
                  {meta.name} Year in Review
                </Heading>
                <Text size="sm" tone="muted">
                  {meta.description}
                </Text>
              </Stack>
            </Flex>
            <Badge variant="default">MVP Enabled</Badge>
          </Flex>

          <ProfileLookupForm platform={meta.id} />
          {meta.id === "github" ? <PrivateGitHubConnect /> : null}
        </Stack>
      </Surface>

      <Grid columns={3} gap="md">
        <Card className="relative overflow-hidden bg-card/90 pb-8 backdrop-blur-[2px]">
          <GardenCornerMedia size="sm" showRight />
          <CardHeader className="relative z-10">
            <Flex gap="sm" align="center">
              <Surface
                variant="secondary"
                padding="sm"
                className="rounded-xl shadow-tactile-sm"
              >
                <ShieldCheck
                  className="size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
              </Surface>
              <CardTitle className="text-base">Public &amp; Private Scope</CardTitle>
            </Flex>
          </CardHeader>
          <CardContent className="relative z-10">
            <Text size="xs" tone="muted">
              No login needed for public profiles. Optionally connect your
              GitHub account to include your own private contributions.
            </Text>
          </CardContent>
        </Card>

        <Card className="relative overflow-hidden bg-card/90 pb-8 backdrop-blur-[2px]">
          <GardenCornerMedia size="sm" showRight />
          <CardHeader className="relative z-10">
            <Flex gap="sm" align="center">
              <Surface
                variant="secondary"
                padding="sm"
                className="rounded-xl shadow-tactile-sm"
              >
                <Calendar
                  className="size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
              </Surface>
              <CardTitle className="text-base">Historical UTC Years</CardTitle>
            </Flex>
          </CardHeader>
          <CardContent className="relative z-10">
            <Text size="xs" tone="muted">
              Supports {meta.minYear} through the current UTC calendar year,
              excluding future days.
            </Text>
          </CardContent>
        </Card>

        <Card className="relative overflow-hidden bg-card/90 pb-8 backdrop-blur-[2px]">
          <GardenCornerMedia size="sm" showRight />
          <CardHeader className="relative z-10">
            <Flex gap="sm" align="center">
              <Surface
                variant="secondary"
                padding="sm"
                className="rounded-xl shadow-tactile-sm"
              >
                <Flame
                  className="size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
              </Surface>
              <CardTitle className="text-base">Interactive Heatmap</CardTitle>
            </Flex>
          </CardHeader>
          <CardContent className="relative z-10">
            <Text size="xs" tone="muted">
              Daily intensity grid with distinct zero, unknown, and future UTC
              day markers.
            </Text>
          </CardContent>
        </Card>
      </Grid>
    </ContentPageShell>
  )
}

