import { AppLink } from "@/components/ui/app-link"
import { Container } from "@/components/ui/container"
import { Flex } from "@/components/ui/flex"
import { BrandLogo, GardenCornerMedia } from "@/components/ui/media"
import { Separator } from "@/components/ui/separator"
import { SocialIcon } from "@/components/ui/social-icon"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import { Text } from "@/components/ui/text"
import {
  APP_NAME,
  APP_TAGLINE,
  AUTHOR_PROFILE,
  AUTHOR_SOCIALS,
} from "@/config/app"

/**
 * Enhanced tactile footer displayed on secondary content routes (/about, /privacy, /terms, /[platform]).
 * Intentionally omitted from the hero-only landing page (/) per design direction.
 */
export function AppFooter() {
  return (
    <Surface as="footer" className="relative z-10 mt-10 pb-8 pt-4">
      <Container size="lg">
        <Surface
          variant="card"
          padding="lg"
          className="relative overflow-hidden rounded-3xl border border-border/75 bg-card/90 pb-10 shadow-tactile-sm backdrop-blur-[2px]"
        >
          <GardenCornerMedia size="sm" showRight />

          <Stack gap="lg" className="relative z-10">
            <Surface className="grid grid-cols-1 gap-8 md:grid-cols-12">
              <Stack gap="sm" className="md:col-span-5">
                <AppLink
                  href="/"
                  variant="ghost"
                  className="w-fit gap-2 rounded-full px-0 py-0 hover:bg-transparent"
                >
                  <BrandLogo size={24} />
                  <Text
                    as="span"
                    size="lg"
                    weight="bold"
                    className="font-heading text-foreground"
                  >
                    {APP_NAME.toLowerCase()}.
                  </Text>
                </AppLink>

                <Text size="sm" tone="muted" className="max-w-xs">
                  {APP_TAGLINE} Turn coding milestones into calm, factual
                  stories.
                </Text>

                <Text size="xs" tone="muted">
                  Public data &amp; local imports · UTC year boundaries
                </Text>
              </Stack>

              <Stack gap="xs" className="md:col-span-3">
                <Text
                  size="xs"
                  weight="semibold"
                  className="uppercase tracking-wider text-primary"
                >
                  Explore
                </Text>
                <Stack gap="none">
                  <AppLink
                    href="/"
                    variant="ghost"
                    size="sm"
                    className="w-fit px-0 font-medium text-muted-foreground hover:bg-transparent hover:text-foreground"
                  >
                    Home
                  </AppLink>
                  <AppLink
                    href="/github"
                    variant="ghost"
                    size="sm"
                    className="w-fit px-0 font-medium text-muted-foreground hover:bg-transparent hover:text-foreground"
                  >
                    GitHub Yearbits
                  </AppLink>
                  <AppLink
                    href="/leetcode"
                    variant="ghost"
                    size="sm"
                    className="w-fit px-0 font-medium text-muted-foreground hover:bg-transparent hover:text-foreground"
                  >
                    LeetCode Yearbits
                  </AppLink>
                  <AppLink
                    href="/linkedin"
                    variant="ghost"
                    size="sm"
                    className="w-fit px-0 font-medium text-muted-foreground hover:bg-transparent hover:text-foreground"
                  >
                    LinkedIn Yearbits
                  </AppLink>
                </Stack>
              </Stack>

              <Stack gap="xs" className="md:col-span-4">
                <Text
                  size="xs"
                  weight="semibold"
                  className="uppercase tracking-wider text-primary"
                >
                  Transparency &amp; Legal
                </Text>
                <Stack gap="none">
                  <AppLink
                    href="/about"
                    variant="ghost"
                    size="sm"
                    className="w-fit px-0 font-medium text-muted-foreground hover:bg-transparent hover:text-foreground"
                  >
                    About &amp; Methodology
                  </AppLink>
                  <AppLink
                    href="/privacy"
                    variant="ghost"
                    size="sm"
                    className="w-fit px-0 font-medium text-muted-foreground hover:bg-transparent hover:text-foreground"
                  >
                    Privacy Disclosure
                  </AppLink>
                  <AppLink
                    href="/terms"
                    variant="ghost"
                    size="sm"
                    className="w-fit px-0 font-medium text-muted-foreground hover:bg-transparent hover:text-foreground"
                  >
                    Terms of Use
                  </AppLink>
                </Stack>
              </Stack>
            </Surface>

            <Separator />

            <Flex
              direction="responsive-row"
              justify="between"
              align="center"
              gap="sm"
            >
              <Flex gap="sm" align="center" wrap="wrap">
                <Text size="xs" tone="muted">
                  Independent of GitHub, Inc. · Built by{" "}
                  <AppLink
                    href={AUTHOR_PROFILE.portfolioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="ghost"
                    size="sm"
                    className="inline px-0 py-0 text-xs font-semibold text-foreground underline underline-offset-4 hover:bg-transparent hover:text-primary"
                  >
                    {AUTHOR_PROFILE.name}
                  </AppLink>
                </Text>

                <Flex gap="xs" align="center" aria-label="Author social links">
                  {AUTHOR_SOCIALS.map((social) => (
                    <AppLink
                      key={social.id}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      variant="outline"
                      size="sm"
                      aria-label={social.ariaLabel}
                      className="size-7 rounded-full p-0 text-foreground/85 hover:text-primary"
                    >
                      <SocialIcon name={social.id} className="size-3.5" />
                    </AppLink>
                  ))}
                </Flex>
              </Flex>
            </Flex>
          </Stack>
        </Surface>
      </Container>
    </Surface>
  )
}
