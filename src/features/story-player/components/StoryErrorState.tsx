"use client"

import * as React from "react"
import {
  AlertTriangle,
  ArrowLeft,
  CalendarX2,
  Clock,
  RefreshCw,
  SearchX,
  ShieldAlert,
} from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AppLink } from "@/components/ui/app-link"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Container } from "@/components/ui/container"
import { Flex } from "@/components/ui/flex"
import { Heading } from "@/components/ui/heading"
import {
  BrandLogo,
  HeroSceneMedia,
  ModalBackgroundMedia,
} from "@/components/ui/media"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import { Text } from "@/components/ui/text"
import type { AppErrorCode } from "@/lib/errors"

export interface StoryErrorStateProps {
  code: AppErrorCode
  message: string
  platform: string
  username?: string
  year?: string | number
  retryable?: boolean
  retryAfterSeconds?: number
  requestId?: string
  onRetry?: () => void
}

function resolveErrorPresentation(code: AppErrorCode): {
  title: string
  hint: string
  badge: string
  icon: "not-found" | "year" | "timeout" | "rate" | "access" | "upstream"
} {
  switch (code) {
    case "NOT_FOUND":
      return {
        title: "Profile Not Found",
        hint: "Double-check the spelling or verify the profile is public.",
        badge: "404 · Not Found",
        icon: "not-found",
      }
    case "UNSUPPORTED_YEAR":
    case "INVALID_INPUT":
      return {
        title:
          code === "UNSUPPORTED_YEAR"
            ? "Year Outside Supported Range"
            : "Invalid Profile Input",
        hint: "Enter a valid username or https://github.com/username URL and choose a supported UTC year.",
        badge: "400 · Check Input",
        icon: "year",
      }
    case "PLATFORM_DISABLED":
      return {
        title: "Platform Coming Soon",
        hint: "Only public GitHub recaps are enabled in this release.",
        badge: "Unavailable",
        icon: "access",
      }
    case "ACCESS_DENIED":
      return {
        title: "Access Denied by Provider",
        hint: "GitHub rejected this request due to credential or visibility constraints.",
        badge: "403 · Denied",
        icon: "access",
      }
    case "RATE_LIMITED":
    case "PROVIDER_RATE_LIMITED":
      return {
        title: "Rate Limit Reached",
        hint: "Too many recap requests right now. Please wait briefly before trying again.",
        badge: "429 · Throttled",
        icon: "rate",
      }
    case "TIMEOUT":
      return {
        title: "Request Timed Out",
        hint: "The upstream response took longer than allowed. Retry to check again.",
        badge: "504 · Timeout",
        icon: "timeout",
      }
    case "UPSTREAM_UNAVAILABLE":
    case "UPSTREAM_ERROR":
      return {
        title: "GitHub Service Temporarily Unavailable",
        hint: "We could not verify contribution history right now, and no synthetic stats were substituted.",
        badge: code === "UPSTREAM_UNAVAILABLE" ? "503 · Temporary" : "502 · Upstream",
        icon: "upstream",
      }
    default:
      return {
        title: "Unable to Generate Recap",
        hint: "Something went wrong while assembling this story. Please try again.",
        badge: "Error",
        icon: "upstream",
      }
  }
}

export function StoryErrorState({
  code,
  message,
  platform,
  username,
  year,
  retryable = false,
  retryAfterSeconds,
  requestId,
  onRetry,
}: StoryErrorStateProps) {
  const headingRef = React.useRef<HTMLHeadingElement>(null)
  const meta = resolveErrorPresentation(code)

  React.useEffect(() => {
    headingRef.current?.focus()
  }, [])

  const Icon =
    meta.icon === "not-found"
      ? SearchX
      : meta.icon === "year"
        ? CalendarX2
        : meta.icon === "timeout" || meta.icon === "rate"
          ? Clock
          : meta.icon === "access"
            ? ShieldAlert
            : AlertTriangle

  return (
    <Surface className="relative min-h-svh w-full overflow-hidden py-8 sm:py-12">
      <HeroSceneMedia className="opacity-30 blur-[2px] dark:opacity-20" />

      <Container size="lg" className="relative z-10">
        <Surface
          as="section"
          role="alert"
          aria-live="assertive"
          variant="elevated"
          className="relative mx-auto w-full max-w-[780px] overflow-hidden rounded-[28px]"
        >
          <ModalBackgroundMedia className="dark:opacity-25" />

          <Surface className="relative z-10 p-6 sm:p-8">
            <Stack gap="lg">
              <Flex justify="between" align="center" gap="sm">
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
                <Badge variant="outline">{meta.badge}</Badge>
              </Flex>

              <Surface
                variant="card"
                padding="lg"
                className="rounded-2xl bg-card/90 shadow-tactile-sm"
              >
                <Stack gap="md">
                  <Flex gap="sm" align="center">
                    <Surface variant="secondary" padding="sm" className="rounded-full">
                      <Icon className="size-5 text-primary" aria-hidden="true" />
                    </Surface>
                    <Stack gap="none">
                      <Heading
                        ref={headingRef}
                        level={1}
                        size="h2"
                        tabIndex={-1}
                        className="outline-none"
                      >
                        {meta.title}
                      </Heading>
                      {username && (
                        <Text size="xs" tone="muted" className="font-mono">
                          /{platform}/{username}
                          {year ? `/${year}` : ""}
                        </Text>
                      )}
                    </Stack>
                  </Flex>

                  <Alert variant="destructive">
                    <AlertTitle>{message}</AlertTitle>
                    <AlertDescription>
                      {meta.hint}
                      {retryAfterSeconds !== undefined
                        ? ` Suggested wait: ${retryAfterSeconds}s.`
                        : ""}
                    </AlertDescription>
                  </Alert>

                  <Flex gap="sm" wrap="wrap" className="pt-1">
                    {retryable && onRetry && (
                      <Button
                        type="button"
                        variant="default"
                        onClick={onRetry}
                        className="gap-2 rounded-full"
                      >
                        <RefreshCw className="size-4" aria-hidden="true" />
                        <Text
                          as="span"
                          size="sm"
                          weight="semibold"
                          className="text-primary-foreground"
                        >
                          Retry
                        </Text>
                      </Button>
                    )}
                    <AppLink
                      href={platform === "github" ? "/github" : "/"}
                      variant={retryable && onRetry ? "secondary" : "primary"}
                      className="gap-2 rounded-full"
                    >
                      <ArrowLeft className="size-4" aria-hidden="true" />
                      <Text
                        as="span"
                        size="sm"
                        weight="semibold"
                        className={
                          retryable && onRetry ? undefined : "text-primary-foreground"
                        }
                      >
                        Try Another Profile
                      </Text>
                    </AppLink>
                  </Flex>

                  {requestId && (
                    <Text size="xs" tone="muted" className="font-mono">
                      Request ID: {requestId}
                    </Text>
                  )}
                </Stack>
              </Surface>
            </Stack>
          </Surface>
        </Surface>
      </Container>
    </Surface>
  )
}

