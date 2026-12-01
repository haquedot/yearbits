import { AppLink } from "@/components/ui/app-link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Container } from "@/components/ui/container"
import { Heading } from "@/components/ui/heading"
import { Stack } from "@/components/ui/stack"
import { Text } from "@/components/ui/text"

export default function NotFoundPage() {
  return (
    <Container size="sm" className="py-16">
      <Card>
        <CardHeader>
          <Heading level={1} size="h2">
            Page not found
          </Heading>
          <CardTitle className="text-base font-normal text-muted-foreground">
            The route you requested does not exist in this Yearbits release.
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Stack gap="md" align="start">
            <Text size="sm" tone="muted">
              Return to the home shell to inspect supported platforms and
              primitives.
            </Text>
            <AppLink href="/" variant="primary">
              Back to Home
            </AppLink>
          </Stack>
        </CardContent>
      </Card>
    </Container>
  )
}

