"use client"

import * as React from "react"
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock,
  HelpCircle,
  Play,
  Sparkles,
} from "lucide-react"

import { AppLink } from "@/components/ui/app-link"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Container } from "@/components/ui/container"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Flex } from "@/components/ui/flex"
import { Grid } from "@/components/ui/grid"
import { Heading } from "@/components/ui/heading"
import { Heatmap } from "@/components/ui/heatmap"
import { HeroSceneMedia } from "@/components/ui/media"
import { MotionBox } from "@/components/ui/motion-box"
import { PlatformIcon } from "@/components/ui/platform-icon"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import { Text } from "@/components/ui/text"
import { ProfileLookupForm } from "@/features/landing/components/profile-lookup-form"
import { StoryPlayer } from "@/features/story-player"
import { PLATFORMS, SAMPLE_DEMO_RECAP } from "@/features/wrapped"

const HERO_HIGHLIGHTS = [
  {
    icon: BarChart3,
    label: "Your GitHub at a glance",
  },
  {
    icon: Sparkles,
    label: "Beautiful visual summary",
  },
  {
    icon: CalendarDays,
    label: "UTC calendar accuracy",
  },
] as const

const FAQ_ITEMS = [
  {
    question: "Which GitHub activity is counted?",
    answer:
      "Only public GitHub contributions recognized by GitHub's contribution calendar and public collection totals for the selected UTC calendar year.",
  },
  {
    question: "Why does the recap default to the current UTC year?",
    answer:
      "GitHub contribution dates resolve consistently on UTC midnight boundaries. Current-year recaps are labeled Year to Date and never count future days.",
  },
  {
    question: "What happens if an account is new or has zero activity?",
    answer:
      "Pre-account years explain when the profile joined GitHub and point you to eligible years. Quiet years render an honest zero-activity story without synthetic metrics.",
  },
  {
    question: "Are private repositories or tokens ever exposed?",
    answer:
      "No. Visitor logins are not requested, server credentials stay strictly server-side, and private repo names or tokens are never sent to the browser.",
  },
] as const

export function LandingExperience() {
  const [sampleOpen, setSampleOpen] = React.useState(false)
  const sampleDaily = SAMPLE_DEMO_RECAP.series.daily

  return (
    <Container size="xl" className="py-4 sm:py-6">
      <Stack gap="lg">
        {/* Hero section inspired directly by designs/hero_design.png */}
        <Surface
          id="generate"
          as="section"
          aria-labelledby="landing-hero-heading"
          variant="elevated"
          className="relative overflow-hidden rounded-3xl"
        >
          <HeroSceneMedia className="opacity-40 sm:opacity-65 lg:opacity-95" />
          <Surface className="relative z-10 bg-background/85 px-5 py-8 sm:px-8 sm:py-12 lg:max-w-[60%] lg:bg-background/75 lg:px-10 lg:py-14">
            <MotionBox preset="stagger">
              <Stack gap="md">
                <Flex gap="xs" wrap="wrap" align="center">
                  <Surface
                    variant="pill"
                    padding="xs"
                    className="inline-flex items-center gap-2 px-3.5 py-1.5"
                  >
                    <PlatformIcon
                      name="github"
                      className="size-4 text-primary"
                    />
                    <Text as="span" size="xs" weight="semibold">
                      GitHub Year in Review
                    </Text>
                  </Surface>
                </Flex>

                <Stack gap="sm">
                  <Heading id="landing-hero-heading" level={1} size="display">
                    Your GitHub,{" "}
                    <Text
                      as="span"
                      size="xl"
                      weight="bold"
                      tone="primary"
                      className="text-[length:inherit] leading-[inherit] font-[inherit]"
                    >
                      bit by bit.
                    </Text>
                  </Heading>
                  <Text size="base" className="max-w-lg text-foreground/85 sm:text-lg">
                    Generate your personalized GitHub year in review with
                    clean, verifiable annual insights and tactile story cards.
                  </Text>
                </Stack>

                <ProfileLookupForm platform="github" />

                <Flex gap="md" wrap="wrap" className="pt-1">
                  {HERO_HIGHLIGHTS.map((item) => {
                    const HighlightIcon = item.icon
                    return (
                      <Flex key={item.label} gap="xs" align="center">
                        <HighlightIcon
                          className="size-4 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                        <Text size="xs" weight="medium" tone="muted">
                          {item.label}
                        </Text>
                      </Flex>
                    )
                  })}
                </Flex>
              </Stack>
            </MotionBox>
          </Surface>
        </Surface>

        {/* Platforms Directory */}
        <Surface as="section" id="platforms" aria-labelledby="platforms-heading">
          <Stack gap="md">
            <Stack gap="xs">
              <Heading id="platforms-heading" level={2} size="h2">
                Platforms
              </Heading>
              <Text size="sm" tone="muted">
                Public GitHub profiles are live now. Additional creator and
                developer platforms are planned on the same provider contract.
              </Text>
            </Stack>

            <Grid columns={3} gap="md">
              {PLATFORMS.map((platform) => (
                <Card
                  key={platform.id}
                  className={
                    platform.enabled
                      ? "flex flex-col justify-between"
                      : "flex flex-col justify-between border-dashed"
                  }
                >
                  <CardHeader>
                    <Flex justify="between" align="center" gap="sm">
                      <Flex gap="sm" align="center">
                        <Surface
                          variant={platform.enabled ? "secondary" : "muted"}
                          padding="xs"
                          className="rounded-lg"
                        >
                          <PlatformIcon
                            name={platform.iconName}
                            className="size-4 text-primary"
                          />
                        </Surface>
                        <CardTitle>{platform.name}</CardTitle>
                      </Flex>
                      <Badge
                        variant={platform.enabled ? "default" : "secondary"}
                      >
                        {platform.enabled ? "Enabled" : "Coming Soon"}
                      </Badge>
                    </Flex>
                    <CardDescription>{platform.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Flex gap="xs" align="center">
                      {platform.enabled ? (
                        <CheckCircle2
                          className="size-3.5 text-status-success"
                          aria-hidden="true"
                        />
                      ) : (
                        <Clock
                          className="size-3.5 text-muted-foreground"
                          aria-hidden="true"
                        />
                      )}
                      <Text size="xs" tone="muted">
                        {platform.statusNote}
                      </Text>
                    </Flex>
                  </CardContent>
                  <CardFooter>
                    <AppLink
                      href={`/${platform.id}`}
                      variant={platform.enabled ? "primary" : "outline"}
                      size="sm"
                      className="w-full justify-between"
                    >
                      <Text
                        as="span"
                        size="xs"
                        weight="semibold"
                        className={
                          platform.enabled
                            ? "text-primary-foreground"
                            : undefined
                        }
                      >
                        {platform.enabled
                          ? "Open GitHub Lookup"
                          : "View Status"}
                      </Text>
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </AppLink>
                  </CardFooter>
                </Card>
              ))}
            </Grid>
          </Stack>
        </Surface>

        {/* Explicitly Labeled Sample Story Showcase */}
        <Surface
          as="section"
          id="sample-story"
          aria-labelledby="sample-story-heading"
          variant="elevated"
          padding="lg"
        >
          <Stack gap="md">
            <Flex
              direction="responsive-row"
              justify="between"
              align="center"
              gap="sm"
            >
              <Stack gap="xs">
                <Flex gap="xs" align="center" wrap="wrap">
                  <Badge variant="outline">Sample Showcase Data · Demo Only</Badge>
                  <Text size="xs" tone="muted" className="font-mono">
                    @sample-builder · 2025 (UTC)
                  </Text>
                </Flex>
                <Heading id="sample-story-heading" level={2} size="h2">
                  Preview the Interactive Story Player
                </Heading>
                <Text size="sm" tone="muted" className="max-w-2xl">
                  Inspect how Yearbits animates an annual heatmap, streaks,
                  monthly distribution, and finale using illustrative fixture
                  data before running your own GitHub profile.
                </Text>
              </Stack>

              <Dialog open={sampleOpen} onOpenChange={setSampleOpen}>
                <DialogTrigger
                  render={
                    <Button
                      type="button"
                      variant="default"
                      size="default"
                      className="shrink-0 gap-2 rounded-full px-5"
                    />
                  }
                >
                  <Play className="size-4" aria-hidden="true" />
                  <Text
                    as="span"
                    size="sm"
                    weight="semibold"
                    className="text-primary-foreground"
                  >
                    Launch Sample Story
                  </Text>
                </DialogTrigger>
                <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto p-3 sm:p-5">
                  <DialogHeader>
                    <DialogTitle>Interactive Sample Story (Demo Fixture)</DialogTitle>
                    <DialogDescription>
                      This preview uses static illustrative fixture data. Enter any public GitHub username above for live stats.
                    </DialogDescription>
                  </DialogHeader>
                  <StoryPlayer recap={SAMPLE_DEMO_RECAP} isDemo />
                </DialogContent>
              </Dialog>
            </Flex>

            <Grid columns={3} gap="sm">
              <Surface variant="card" padding="md">
                <Text size="xs" tone="muted">
                  Sample annual contributions
                </Text>
                <Heading level={3} size="h2" tabular className="text-primary">
                  1,482
                </Heading>
              </Surface>
              <Surface variant="card" padding="md">
                <Text size="xs" tone="muted">
                  Sample active days
                </Text>
                <Heading level={3} size="h2" tabular className="text-primary">
                  268
                </Heading>
              </Surface>
              <Surface variant="card" padding="md">
                <Text size="xs" tone="muted">
                  Sample longest streak
                </Text>
                <Heading level={3} size="h2" tabular className="text-primary">
                  29 days
                </Heading>
              </Surface>
            </Grid>

            {sampleDaily && (
              <Surface variant="card" padding="md">
                <Heatmap
                  points={sampleDaily.points}
                  label="Sample Yearbits contribution heatmap preview"
                  summaryText="Illustrative 2025 demo heatmap rendered with semantic cream and red tokens."
                />
              </Surface>
            )}
          </Stack>
        </Surface>

        {/* Methodology & FAQ */}
        <Surface as="section" id="faq" aria-labelledby="faq-heading">
          <Stack gap="md">
            <Flex gap="xs" align="center">
              <HelpCircle className="size-5 text-primary" aria-hidden="true" />
              <Heading id="faq-heading" level={2} size="h2">
                Questions &amp; Data Integrity
              </Heading>
            </Flex>

            <Grid columns={2} gap="md">
              {FAQ_ITEMS.map((item) => (
                <Card key={item.question}>
                  <CardHeader>
                    <CardTitle className="text-base">{item.question}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Text size="sm" tone="muted">
                      {item.answer}
                    </Text>
                  </CardContent>
                </Card>
              ))}
            </Grid>
          </Stack>
        </Surface>
      </Stack>
    </Container>
  )
}
