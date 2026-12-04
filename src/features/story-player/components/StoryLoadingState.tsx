"use client"

import { useParams } from "next/navigation"
import { CheckCircle2, ExternalLink, X } from "lucide-react"

import { AppLink } from "@/components/ui/app-link"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Container } from "@/components/ui/container"
import { Flex } from "@/components/ui/flex"
import { Heading } from "@/components/ui/heading"
import {
  BrandLogo,
  HeroSceneMedia,
  ModalBackgroundMedia,
  ModalDeveloperMedia,
} from "@/components/ui/media"
import { PlatformIcon } from "@/components/ui/platform-icon"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import { Text } from "@/components/ui/text"

export interface StoryLoadingStateProps {
  username?: string
  year?: string | number
}

/**
 * Centered tactile loading modal matching designs/result_loading_ui_modal.png
 * over blurred hero landscape with yearbits-modal-background.svg and
 * yearbits-modal-developer.svg, keeping honest indeterminate P0 stages.
 */
export function StoryLoadingState({
  username: propUsername,
  year: propYear,
}: StoryLoadingStateProps) {
  const params = useParams<{ username?: string; year?: string }>()
  const rawUsername =
    propUsername ??
    (typeof params?.username === "string"
      ? decodeURIComponent(params.username)
      : undefined)
  const resolvedYear =
    propYear ?? (typeof params?.year === "string" ? params.year : undefined)
  const displayUsername = rawUsername ?? "GitHub Profile"
  const initials = displayUsername.slice(0, 2).toUpperCase() || "YB"

  return (
    <Surface className="relative min-h-svh w-full overflow-hidden py-6 sm:py-10">
      <HeroSceneMedia className="opacity-30 blur-[2px] dark:opacity-20" />

      <Container size="lg" className="relative z-10">
        <Surface
          as="section"
          aria-label="Preparing your Yearbits summary"
          aria-busy="true"
          variant="elevated"
          className="relative mx-auto w-full max-w-[970px] overflow-hidden rounded-[28px]"
        >
          <ModalBackgroundMedia priority className="dark:opacity-25" />

          <Surface className="relative z-10 p-5 sm:p-8">
            <Stack gap="lg">
              {/* Top centered brand bar + close */}
              <Flex justify="between" align="start" gap="sm">
                <Surface className="w-8" aria-hidden="true" />
                <Flex gap="xs" align="center">
                  <BrandLogo size={24} priority />
                  <Text as="span" size="lg" weight="bold" className="font-heading">
                    yearbits.
                  </Text>
                </Flex>
                <AppLink
                  href="/"
                  variant="outline"
                  size="sm"
                  className="size-8 rounded-full p-0"
                  aria-label="Cancel and return to home"
                >
                  <X className="size-4" aria-hidden="true" />
                </AppLink>
              </Flex>

              {/* Modal title */}
              <Stack gap="xs" align="center" className="text-center">
                <Heading level={1} size="h1">
                  Preparing Your{" "}
                  {resolvedYear && (
                    <Text
                      as="span"
                      size="xl"
                      weight="bold"
                      tone="primary"
                      className="font-heading text-[length:inherit] leading-[inherit] font-[inherit]"
                    >
                      {resolvedYear}{" "}
                    </Text>
                  )}
                  Yearbits
                </Heading>
                <Text size="sm" tone="muted">
                  Fetching your public GitHub data and crafting your yearly
                  summary...
                </Text>
              </Stack>

              {/* Profile strip sitting above lake/horizon */}
              <Flex gap="md" align="center" className="px-1">
                <Surface
                  variant="elevated"
                  padding="xs"
                  className="shrink-0 rounded-2xl"
                >
                  <Avatar className="size-16 rounded-xl sm:size-20">
                    <AvatarFallback className="rounded-xl bg-primary text-lg font-bold text-primary-foreground">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                </Surface>
                <Stack gap="xs">
                  <Flex gap="xs" align="center">
                    <PlatformIcon
                      name="github"
                      className="size-4 text-foreground"
                    />
                    <Heading level={2} size="h3">
                      {displayUsername}
                    </Heading>
                    {rawUsername && (
                      <ExternalLink
                        className="size-3.5 text-primary"
                        aria-hidden="true"
                      />
                    )}
                  </Flex>
                  <Text size="xs" tone="muted">
                    Analyzing public GitHub activity across UTC bounds...
                  </Text>
                </Stack>
              </Flex>

              {/* Inner staged progress panel paired with ModalDeveloperMedia */}
              <Surface
                variant="card"
                padding="none"
                className="relative overflow-hidden rounded-2xl bg-card/90 shadow-tactile-sm"
              >
                <Flex
                  direction="responsive-row"
                  justify="between"
                  align="center"
                  gap="md"
                >
                  <Stack gap="sm" className="flex-1 p-4 pb-36">
                    <Flex gap="sm" align="start">
                      <CheckCircle2
                        className="mt-0.5 size-5 shrink-0 text-status-success"
                        aria-hidden="true"
                      />
                      <Stack gap="none">
                        <Text size="sm" weight="semibold">
                          Validating GitHub profile
                        </Text>
                        <Text size="xs" tone="muted">
                          Resolving canonical handle &amp; UTC window
                        </Text>
                      </Stack>
                    </Flex>

                    <Flex gap="sm" align="start">
                      <Spinner className="mt-0.5 size-5 shrink-0 text-primary" />
                      <Stack gap="none">
                        <Text size="sm" weight="semibold">
                          Querying contribution calendar
                        </Text>
                        <Text size="xs" tone="muted">
                          Reading public calendar &amp; collection counts...
                        </Text>
                      </Stack>
                    </Flex>

                    <Flex gap="sm" align="start">
                      <Skeleton className="mt-0.5 size-5 shrink-0 rounded-full" />
                      <Stack gap="none">
                        <Text size="sm" weight="semibold" tone="muted">
                          Analyzing activity rhythm
                        </Text>
                        <Text size="xs" tone="muted">
                          Deriving streaks, monthly totals &amp; active days...
                        </Text>
                      </Stack>
                    </Flex>

                    <Flex gap="sm" align="start">
                      <Skeleton className="mt-0.5 size-5 shrink-0 rounded-full" />
                      <Stack gap="none">
                        <Text size="sm" weight="semibold" tone="muted">
                          Crafting your Yearbits summary
                        </Text>
                        <Text size="xs" tone="muted">
                          Assembling insights, heatmap, and visuals...
                        </Text>
                      </Stack>
                    </Flex>
                  </Stack>

                  <Surface className="absolute bottom-0 right-0 mx-auto shrink-0 sm:mx-0">
                    <ModalDeveloperMedia priority />
                  </Surface>
                </Flex>
              </Surface>

              {/* Honest indeterminate tactile progress bar */}
              <Flex align="center" gap="md">
                <Progress
                  value={null}
                  aria-label="Generating Yearbits summary"
                  className="h-3 flex-1 [&>[data-slot=progress-track]]:h-3 [&>[data-slot=progress-track]]:shadow-tactile-inset"
                />
                <Text size="xs" weight="semibold" tone="muted" tabular>
                  In progress
                </Text>
              </Flex>
            </Stack>
          </Surface>
        </Surface>
      </Container>
    </Surface>
  )
}
