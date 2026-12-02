import { AppLink } from "@/components/ui/app-link"
import { Container } from "@/components/ui/container"
import { Flex } from "@/components/ui/flex"
import { BrandLogo } from "@/components/ui/media"
import { Separator } from "@/components/ui/separator"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import { Text } from "@/components/ui/text"
import { APP_NAME, APP_TAGLINE } from "@/config/app"

export function AppFooter() {
  return (
    <Surface as="footer" className="mt-12 pb-8 pt-4">
      <Container size="xl">
        <Stack gap="md">
          <Separator />
          <Flex
            direction="responsive-row"
            justify="between"
            align="start"
            gap="md"
          >
            <Stack gap="xs">
              <Flex gap="sm" align="center">
                <BrandLogo size={20} />
                <Text as="span" size="sm" weight="bold">
                  {APP_NAME}
                </Text>
              </Flex>
              <Text size="xs" tone="muted">
                {APP_TAGLINE}
              </Text>
            </Stack>

            <Stack gap="xs" className="sm:items-end">
              <Flex gap="sm" wrap="wrap">
                <AppLink href="/" variant="ghost" size="sm">
                  Home
                </AppLink>
                <AppLink href="/github" variant="ghost" size="sm">
                  GitHub Lookup
                </AppLink>
                <AppLink href="/about" variant="ghost" size="sm">
                  About
                </AppLink>
                <AppLink href="/privacy" variant="ghost" size="sm">
                  Privacy
                </AppLink>
                <AppLink href="/terms" variant="ghost" size="sm">
                  Terms
                </AppLink>
              </Flex>
              <Text size="xs" tone="muted">
                Public GitHub MVP · No visitor login · UTC year boundaries ·
                Independent of GitHub, Inc.
              </Text>
            </Stack>
          </Flex>
        </Stack>
      </Container>
    </Surface>
  )
}
