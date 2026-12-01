import { CheckCircle2 } from "lucide-react"

import { Container } from "@/components/ui/container"
import { Flex } from "@/components/ui/flex"
import { Heading } from "@/components/ui/heading"
import {
  BrandLogo,
  ModalBackgroundMedia,
  ModalDeveloperMedia,
} from "@/components/ui/media"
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
 * Centered tactile loading presentation inspired by designs/result_loading_ui_modal.png,
 * showing honest real execution stages with indeterminate progress (no fake percentages).
 */
export function StoryLoadingState({
  username,
  year,
}: StoryLoadingStateProps) {
  return (
    <Container size="lg" className="py-8 sm:py-12">
      <Surface
        as="section"
        aria-label="Preparing your Yearbits story"
        aria-busy="true"
        variant="elevated"
        className="relative mx-auto w-full max-w-2xl overflow-hidden rounded-3xl"
      >
        <Surface className="relative h-28 w-full overflow-hidden border-b border-border/60 sm:h-32">
          <ModalBackgroundMedia priority />
          <Surface className="relative z-10 flex h-full flex-col justify-between px-5 py-4 sm:px-6">
            <Flex justify="center">
              <Surface
                variant="pill"
                padding="xs"
                className="flex items-center gap-2 px-3 py-1"
              >
                <BrandLogo size={18} />
                <Text as="span" size="xs" weight="bold">
                  yearbits.
                </Text>
              </Surface>
            </Flex>
            <Stack gap="none" align="center" className="text-center">
              <Heading level={1} size="h3">
                Preparing Your {year ? `${year} ` : ""}Yearbits
              </Heading>
              <Text size="xs" tone="muted">
                {username
                  ? `Fetching public activity for @${username} across UTC bounds…`
                  : "Fetching public profile activity and crafting your story…"}
              </Text>
            </Stack>
          </Surface>
        </Surface>

        <Stack gap="md" className="p-5 sm:p-6">
          <Flex gap="sm" align="center">
            <Skeleton className="size-12 rounded-full" />
            <Stack gap="xs" className="flex-1">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-48" />
            </Stack>
          </Flex>

          <Surface variant="card" padding="md">
            <Flex
              direction="responsive-row"
              justify="between"
              align="center"
              gap="md"
            >
              <Stack gap="sm" className="flex-1">
                <Flex gap="sm" align="center">
                  <CheckCircle2
                    className="size-4 shrink-0 text-status-success"
                    aria-hidden="true"
                  />
                  <Stack gap="none">
                    <Text size="xs" weight="semibold">
                      Validating username &amp; UTC window
                    </Text>
                    <Text size="xs" tone="muted">
                      Applying canonical bounds
                    </Text>
                  </Stack>
                </Flex>

                <Flex gap="sm" align="center">
                  <Spinner className="size-4 shrink-0 text-primary" />
                  <Stack gap="none">
                    <Text size="xs" weight="semibold">
                      Fetching public contribution calendar
                    </Text>
                    <Text size="xs" tone="muted">
                      Reading daily public events from GitHub
                    </Text>
                  </Stack>
                </Flex>

                <Flex gap="sm" align="center">
                  <Skeleton className="size-4 rounded-full" />
                  <Stack gap="none">
                    <Text size="xs" weight="semibold" tone="muted">
                      Computing streaks &amp; monthly cadence
                    </Text>
                    <Text size="xs" tone="muted">
                      Building deterministic annual story scenes
                    </Text>
                  </Stack>
                </Flex>
              </Stack>

              <Surface className="mx-auto shrink-0 sm:mx-0">
                <ModalDeveloperMedia priority />
              </Surface>
            </Flex>
          </Surface>

          <Stack gap="xs">
            <Progress
              value={null}
              aria-label="Generating Yearbits story"
            />
            <Text size="xs" tone="muted" className="text-center">
              Live public generation · Cache &amp; rate limits apply
            </Text>
          </Stack>
        </Stack>
      </Surface>
    </Container>
  )
}

