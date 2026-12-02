"use client"

import * as React from "react"

import { AppLink } from "@/components/ui/app-link"
import { Container } from "@/components/ui/container"
import { Flex } from "@/components/ui/flex"
import { Heading } from "@/components/ui/heading"
import { BrandLogo, HeroSceneMedia } from "@/components/ui/media"
import { MotionBox } from "@/components/ui/motion-box"
import { SocialIcon } from "@/components/ui/social-icon"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import { Text } from "@/components/ui/text"
import { AUTHOR_PROFILE, AUTHOR_SOCIALS } from "@/config/app"
import { ProfileLookupForm } from "@/features/landing/components/profile-lookup-form"

/**
 * Full-width hero-only landing section aligned with designs/hero_design.png on desktop
 * and designs/hero_design_mobile.png over yearbits-mobile-living-world.svg on mobile.
 */
export function LandingExperience() {
  return (
    <Surface
      id="generate"
      as="section"
      aria-labelledby="landing-hero-heading"
      className="relative flex min-h-screen w-full items-start overflow-hidden bg-background md:items-center"
    >
      <HeroSceneMedia
        interactive
        className="opacity-100 md:opacity-100 dark:opacity-20"
      />

      <Container
        size="xl"
        className="pointer-events-none relative z-10 pt-8 pb-[340px] sm:pt-12 sm:pb-[380px] md:py-20"
      >
        <Surface className="pointer-events-auto mx-auto max-w-xl rounded-3xl bg-background/45 p-2 backdrop-blur-[1px] sm:bg-transparent sm:p-0 md:mx-0">
          <MotionBox preset="stagger">
            <Stack gap="lg">
              <AppLink
                href="/"
                variant="ghost"
                className="flex w-fit justify-start gap-2.5 rounded-full px-1 py-1 hover:bg-transparent"
              >
                <BrandLogo size={28} priority />
                <Text
                  as="span"
                  size="lg"
                  weight="bold"
                  className="font-heading tracking-tight text-foreground"
                >
                  yearbits.
                </Text>
              </AppLink>

              <Stack gap="sm">
                <Heading
                  id="landing-hero-heading"
                  level={1}
                  size="display"
                  className="text-4xl leading-[1.03] font-extrabold tracking-tight sm:text-5xl lg:text-6xl"
                >
                  Your GitHub,{" "}
                  <Text
                    as="span"
                    size="xl"
                    weight="bold"
                    tone="primary"
                    className="block font-heading text-[length:inherit] leading-[inherit] font-[inherit]"
                  >
                    bit by bit.
                  </Text>
                </Heading>

                <Text
                  size="base"
                  className="max-w-md text-foreground/90 sm:text-lg"
                >
                  Generate your personalized GitHub year in review with
                  beautiful, shareable insights.
                </Text>
              </Stack>

              <ProfileLookupForm platform="github" />

              <Flex gap="sm" align="center" wrap="wrap" className="pt-1">
                <Text size="sm" tone="muted">
                  Built by{" "}
                  <AppLink
                    href={AUTHOR_PROFILE.portfolioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline px-0 py-0 font-semibold text-foreground underline underline-offset-4 hover:text-primary"
                  >
                    {AUTHOR_PROFILE.name}
                  </AppLink>
                </Text>

                <Flex gap="xs" align="center" aria-label="Author social profiles">
                  {AUTHOR_SOCIALS.map((social) => (
                    <AppLink
                      key={social.id}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      variant="outline"
                      size="sm"
                      aria-label={social.ariaLabel}
                      className="size-8 rounded-full bg-card/90 p-0 text-foreground/85 hover:text-primary"
                    >
                      <SocialIcon name={social.id} className="size-3.5" />
                    </AppLink>
                  ))}
                </Flex>
              </Flex>
            </Stack>
          </MotionBox>
        </Surface>
      </Container>
    </Surface>
  )
}
