"use client"

import * as React from "react"

import { AppLink } from "@/components/ui/app-link"
import { Container } from "@/components/ui/container"
import { Flex } from "@/components/ui/flex"
import { Heading } from "@/components/ui/heading"
import { BrandLogo, HeroSceneMedia } from "@/components/ui/media"
import { MotionBox } from "@/components/ui/motion-box"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import { Text } from "@/components/ui/text"
import { ProfileLookupForm } from "@/features/landing/components/profile-lookup-form"

/**
 * Full-width landing hero faithfully matching designs/hero_design.png
 * over the living pixel-art SVG illustration (/assets/home/hero_bg.svg).
 */
export function LandingExperience() {
  return (
    <Surface
      id="generate"
      as="section"
      aria-labelledby="landing-hero-heading"
      className="relative flex min-h-screen w-full items-center overflow-hidden border-b border-border/50 bg-background"
    >
      <HeroSceneMedia className="opacity-35 sm:opacity-65 lg:opacity-100 dark:opacity-25" />

      <Container size="xl" className="relative z-10 py-10 sm:py-16 lg:py-20">
        <Surface className="max-w-xl rounded-3xl bg-background/85 p-5 sm:bg-background/75 sm:p-7 lg:bg-transparent lg:p-0">
          <MotionBox preset="stagger">
            <Stack gap="lg">
              <AppLink
                href="/"
                variant="ghost"
                className="flex justify-start gap-2.5 rounded-full px-2 py-1 hover:bg-transparent"
              >
                <BrandLogo size={26} priority />
                <Text
                  as="span"
                  size="lg"
                  weight="bold"
                  className="tracking-tight text-foreground"
                >
                  yearbits.
                </Text>
              </AppLink>

              <Stack gap="sm">
                <Heading
                  id="landing-hero-heading"
                  level={1}
                  size="display"
                  className="text-4xl leading-[1.04] font-extrabold tracking-tight sm:text-5xl lg:text-6xl"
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

              <Flex gap="lg" wrap="wrap" className="pt-1">
                <Text size="sm" tone="muted">
                  Built by{" "}
                  <AppLink
                    href="https://merajulhaque.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline px-0 py-0 font-semibold text-foreground underline underline-offset-4 hover:text-primary"
                  >
                    Merajul Haque
                  </AppLink>
                </Text>
              </Flex>
            </Stack>
          </MotionBox>
        </Surface>
      </Container>
    </Surface>
  )
}
