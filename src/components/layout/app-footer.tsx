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
              <Text size="xs" tone="muted">
                Phase 01 Foundation &amp; Design System Shell · Public GitHub MVP
              </Text>
              <Text size="xs" tone="muted">
                No visitor login · UTC year boundaries · Independent of GitHub, Inc.
              </Text>
            </Stack>
          </Flex>
        </Stack>
      </Container>
    </Surface>
  )
}

