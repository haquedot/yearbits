"use client"

import * as React from "react"
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  GitBranch,
  Info,
  Share2,
  Sparkles,
} from "lucide-react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AppLink } from "@/components/ui/app-link"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Flex } from "@/components/ui/flex"
import { Grid } from "@/components/ui/grid"
import { Heading } from "@/components/ui/heading"
import { Heatmap } from "@/components/ui/heatmap"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { HeroSceneMedia } from "@/components/ui/media"
import { MotionBox } from "@/components/ui/motion-box"
import { PlatformIcon } from "@/components/ui/platform-icon"
import { Progress } from "@/components/ui/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Text } from "@/components/ui/text"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { PLATFORMS, type SeriesPoint } from "@/features/wrapped"

const HEATMAP_FIXTURE_POINTS: readonly SeriesPoint[] = [
  { x: "2026-01-01", y: 0, level: 0 },
  { x: "2026-01-02", y: 2, level: 1 },
  { x: "2026-01-03", y: 4, level: 2 },
  { x: "2026-01-04", y: 7, level: 3 },
  { x: "2026-01-05", y: 12, level: 4 },
  { x: "2026-01-06", y: 3, level: 2 },
  { x: "2026-01-07", y: 0, level: 0 },
  { x: "2026-01-08", y: 1, level: 1 },
  { x: "2026-01-09", y: 5, level: 2 },
  { x: "2026-01-10", y: 8, level: 3 },
  { x: "2026-01-11", y: null, level: "unknown" },
  { x: "2026-01-12", y: 11, level: 4 },
  { x: "2026-01-13", y: 2, level: 1 },
  { x: "2026-01-14", y: null, level: "future" },
]

const BRAND_SWATCHES = [
  {
    name: "Brand Cream",
    token: "--brand-cream",
    surfaceClass: "bg-brand-cream border border-border",
    role: "Canvas background",
  },
  {
    name: "Brand Coral",
    token: "--brand-coral",
    surfaceClass: "bg-brand-coral border border-border",
    role: "Decorative accent",
  },
  {
    name: "Brand Red",
    token: "--brand-red",
    surfaceClass: "bg-brand-red border border-border",
    role: "Chart & mid-intensity highlight",
  },
  {
    name: "Brand Deep Red",
    token: "--brand-deep-red",
    surfaceClass: "bg-brand-deep-red border border-border",
    role: "Primary interactive CTA & focus ring",
  },
] as const

const SEMANTIC_SWATCHES = [
  {
    name: "Card Surface",
    token: "--card",
    surfaceClass: "bg-card text-card-foreground border border-border",
  },
  {
    name: "Secondary",
    token: "--secondary",
    surfaceClass:
      "bg-secondary text-secondary-foreground border border-border",
  },
  {
    name: "Accent Pill",
    token: "--accent",
    surfaceClass: "bg-accent text-accent-foreground border border-border",
  },
  {
    name: "Muted Surface",
    token: "--muted",
    surfaceClass: "bg-muted text-muted-foreground border border-border",
  },
] as const

export function FoundationPreview() {
  const [selectedSurface, setSelectedSurface] = React.useState<string[]>([
    "tactile",
  ])
  const [sampleErrorInput, setSampleErrorInput] = React.useState(
    "https://github.com/owner/repo"
  )

  return (
    <Container size="xl" className="py-4 sm:py-6">
      <Stack gap="2xl">
        {/* Hero Shell Preview */}
        <Surface
          id="preview-shell"
          variant="elevated"
          className="relative min-h-[28rem] overflow-hidden"
        >
          <HeroSceneMedia />

          <Surface className="relative z-10 min-h-[28rem] bg-gradient-to-r from-background/90 via-background/55 to-background/10 p-6 sm:p-10 lg:p-12">
            <MotionBox preset="stagger">
              <Stack gap="lg" className="max-w-xl">
                <MotionBox preset="fadeUp">
                  <Flex gap="sm" wrap="wrap" align="center">
                    <Badge variant="outline" className="bg-card px-3 py-1">
                      <GitBranch className="size-3.5" aria-hidden="true" />
                      GitHub Year in Review
                    </Badge>
                    <Badge variant="secondary" className="px-3 py-1">
                      Phase 01 Design Shell Preview
                    </Badge>
                  </Flex>
                </MotionBox>

                <MotionBox preset="fadeUp">
                  <Stack gap="sm">
                    <Heading level={1} size="display">
                      Your GitHub,{" "}
                      <Text as="span" weight="bold" tone="primary">
                        bit by bit.
                      </Text>
                    </Heading>
                    <Text size="lg" tone="muted">
                      Generate your personalized GitHub year in review with
                      beautiful, shareable insights.
                    </Text>
                  </Stack>
                </MotionBox>

                <MotionBox preset="fadeUp">
                  <Surface
                    variant="card"
                    padding="sm"
                    className="rounded-2xl sm:rounded-full"
                  >
                    <Flex
                      direction="responsive-row"
                      gap="sm"
                      align="stretch"
                      className="sm:items-center"
                    >
                      <InputGroup className="flex-1 rounded-full">
                        <InputGroupAddon align="inline-start">
                          <GitBranch className="size-4" aria-hidden="true" />
                        </InputGroupAddon>
                        <InputGroupInput
                          disabled
                          aria-label="GitHub username preview input (disabled in Phase 01)"
                          placeholder="Enter your GitHub username"
                        />
                      </InputGroup>

                      <Button
                        type="button"
                        size="lg"
                        disabled
                        aria-label="2026 Yearbits preview button (enabled in Phase 03)"
                      >
                        <Sparkles className="size-4" aria-hidden="true" />
                        2026 Yearbits
                      </Button>
                    </Flex>
                  </Surface>
                </MotionBox>

                <MotionBox preset="fadeUp">
                  <Stack gap="xs">
                    <Text size="xs" tone="muted" weight="medium">
                      Shell preview only: live GitHub queries and story
                      generation unlock in Phases 02–03.
                    </Text>
                    <Grid columns={3} gap="sm" className="pt-1">
                      <Flex gap="xs" align="center">
                        <BarChart3
                          className="size-4 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                        <Text size="xs" weight="medium">
                          Your GitHub at a glance
                        </Text>
                      </Flex>
                      <Flex gap="xs" align="center">
                        <Sparkles
                          className="size-4 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                        <Text size="xs" weight="medium">
                          Beautiful visual summary
                        </Text>
                      </Flex>
                      <Flex gap="xs" align="center">
                        <Share2
                          className="size-4 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                        <Text size="xs" weight="medium">
                          Share your year in code
                        </Text>
                      </Flex>
                    </Grid>
                  </Stack>
                </MotionBox>
              </Stack>
            </MotionBox>
          </Surface>
        </Surface>

        {/* Platform Registry Matrix */}
        <Stack as="section" id="platforms" gap="md">
          <Stack gap="xs">
            <Heading level={2}>Platform Registry Foundation</Heading>
            <Text size="sm" tone="muted">
              Client-safe platform metadata driven by the typed registry. Only
              GitHub is enabled for the MVP; upcoming providers stay gated until
              API feasibility is verified.
            </Text>
          </Stack>

          <Grid columns={3} gap="md">
            {PLATFORMS.map((platform) => (
              <Card
                key={platform.id}
                className={platform.enabled ? "" : "bg-muted/40"}
              >
                <CardHeader>
                  <Flex justify="between" gap="sm" align="center">
                    <Flex gap="sm" align="center">
                      <Surface variant="accent" padding="xs">
                        <PlatformIcon
                          name={platform.iconName}
                          className="size-4"
                        />
                      </Surface>
                      <CardTitle>{platform.name}</CardTitle>
                    </Flex>
                    <Badge
                      variant={platform.enabled ? "default" : "secondary"}
                    >
                      {platform.enabled ? "MVP Enabled" : "Coming Soon"}
                    </Badge>
                  </Flex>
                  <CardDescription>{platform.description}</CardDescription>
                </CardHeader>
                <CardFooter className="justify-between">
                  <Text size="xs" tone="muted">
                    {platform.statusNote}
                  </Text>
                </CardFooter>
              </Card>
            ))}
          </Grid>
        </Stack>

        {/* Semantic Brand Tokens */}
        <Stack as="section" id="tokens" gap="md">
          <Stack gap="xs">
            <Heading level={2}>Brand &amp; Semantic Tokens</Heading>
            <Text size="sm" tone="muted">
              Exact brand palette anchors mapped to accessible WCAG 2.2 AA
              semantic CSS variables. No hardcoded colors appear in feature UI.
            </Text>
          </Stack>

          <Grid columns={4} gap="md">
            {BRAND_SWATCHES.map((swatch) => (
              <Card key={swatch.token} size="sm">
                <CardContent>
                  <Stack gap="sm">
                    <Surface
                      padding="md"
                      className={`h-12 rounded-xl ${swatch.surfaceClass}`}
                      aria-hidden="true"
                    />
                    <Stack gap="none">
                      <Text size="sm" weight="bold">
                        {swatch.name}
                      </Text>
                      <Text size="xs" mono weight="semibold">
                        {swatch.token}
                      </Text>
                      <Text size="xs" tone="muted">
                        {swatch.role}
                      </Text>
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Grid>

          <Grid columns={4} gap="md">
            {SEMANTIC_SWATCHES.map((swatch) => (
              <Surface
                key={swatch.token}
                padding="md"
                className={`rounded-xl shadow-tactile-sm ${swatch.surfaceClass}`}
              >
                <Stack gap="xs">
                  <Text size="sm" weight="semibold" tone="inherit">
                    {swatch.name}
                  </Text>
                  <Text size="xs" mono tone="inherit">
                    {swatch.token}
                  </Text>
                </Stack>
              </Surface>
            ))}
          </Grid>
        </Stack>

        {/* Tactile Component States & Primitives */}
        <Stack as="section" id="components" gap="md">
          <Stack gap="xs">
            <Heading level={2}>Tactile Primitives &amp; State Matrix</Heading>
            <Text size="sm" tone="muted">
              Interactive preview fixture verifying default, hover, active,
              focus-visible, disabled, and error states across official shadcn
              components.
            </Text>
          </Stack>

          <Tabs defaultValue="controls">
            <TabsList>
              <TabsTrigger value="controls">Controls &amp; Inputs</TabsTrigger>
              <TabsTrigger value="feedback">Feedback &amp; Dialogs</TabsTrigger>
              <TabsTrigger value="heatmap">Heatmap Fixture</TabsTrigger>
            </TabsList>

            <TabsContent value="controls" className="pt-3">
              <Grid columns={2} gap="md">
                <Card>
                  <CardHeader>
                    <CardTitle>Tactile Buttons &amp; Toggles</CardTitle>
                    <CardDescription>
                      Raised primary/secondary controls, outline surfaces, and
                      flat disabled states.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Stack gap="md">
                      <Flex gap="sm" wrap="wrap">
                        <Button
                          type="button"
                          onClick={() =>
                            toast.success("Primary tactile action triggered")
                          }
                        >
                          Primary Action
                        </Button>
                        <Button type="button" variant="secondary">
                          Secondary
                        </Button>
                        <Button type="button" variant="outline">
                          Outline
                        </Button>
                        <Button type="button" variant="ghost">
                          Ghost
                        </Button>
                        <Button type="button" variant="destructive">
                          Destructive
                        </Button>
                        <Button type="button" disabled>
                          Disabled
                        </Button>
                        <Button type="button" variant="outline" disabled>
                          <Spinner />
                          Loading
                        </Button>
                      </Flex>

                      <Stack gap="xs">
                        <Text size="xs" weight="semibold" tone="muted">
                          PRESSED / RECESSED TOGGLE GROUP
                        </Text>
                        <ToggleGroup
                          value={selectedSurface}
                          onValueChange={setSelectedSurface}
                        >
                          <ToggleGroupItem value="tactile">
                            Tactile
                          </ToggleGroupItem>
                          <ToggleGroupItem value="compact">
                            Compact
                          </ToggleGroupItem>
                          <ToggleGroupItem value="static">
                            Static
                          </ToggleGroupItem>
                        </ToggleGroup>
                      </Stack>
                    </Stack>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Inset Fields &amp; Validation States</CardTitle>
                    <CardDescription>
                      Recessed inputs with clear focus rings, disabled surfaces,
                      and accessible error messaging.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Stack gap="md">
                      <Field>
                        <FieldLabel htmlFor="preview-valid-input">
                          Default Username Input
                        </FieldLabel>
                        <Input
                          id="preview-valid-input"
                          placeholder="e.g. octocat"
                        />
                        <FieldDescription>
                          Accepts a GitHub handle or canonical profile URL.
                        </FieldDescription>
                      </Field>

                      <Field data-invalid="true">
                        <FieldLabel htmlFor="preview-invalid-input">
                          Error State Example
                        </FieldLabel>
                        <Input
                          id="preview-invalid-input"
                          aria-invalid="true"
                          value={sampleErrorInput}
                          onChange={(e) => setSampleErrorInput(e.target.value)}
                        />
                        <FieldError>
                          Repository URLs are rejected; enter a profile URL or
                          username.
                        </FieldError>
                      </Field>

                      <Grid columns={2} gap="sm">
                        <Field>
                          <FieldLabel htmlFor="preview-year-select">
                            Year Selector
                          </FieldLabel>
                          <Select defaultValue="2026">
                            <SelectTrigger
                              id="preview-year-select"
                              aria-label="Select year preview"
                              className="w-full"
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="2026">2026 (UTC)</SelectItem>
                              <SelectItem value="2025">2025</SelectItem>
                              <SelectItem value="2024">2024</SelectItem>
                            </SelectContent>
                          </Select>
                        </Field>

                        <Field>
                          <FieldLabel htmlFor="preview-disabled-input">
                            Disabled State
                          </FieldLabel>
                          <Input
                            id="preview-disabled-input"
                            disabled
                            value="Disabled input"
                            readOnly
                          />
                        </Field>
                      </Grid>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            </TabsContent>

            <TabsContent value="feedback" className="pt-3">
              <Grid columns={2} gap="md">
                <Card>
                  <CardHeader>
                    <CardTitle>Alerts, Progress &amp; Skeletons</CardTitle>
                    <CardDescription>
                      Honest loading skeletons and distinct status feedback.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Stack gap="md">
                      <Alert>
                        <Info className="size-4" aria-hidden="true" />
                        <AlertTitle>UTC Year Coverage</AlertTitle>
                        <AlertDescription>
                          Recap boundaries run from Jan 1 through Dec 31 UTC.
                        </AlertDescription>
                      </Alert>

                      <Alert variant="destructive">
                        <AlertTriangle className="size-4" aria-hidden="true" />
                        <AlertTitle>Upstream Rate Limit Example</AlertTitle>
                        <AlertDescription>
                          GitHub is temporarily busy. Retry after cooldown.
                        </AlertDescription>
                      </Alert>

                      <Stack gap="xs">
                        <Text size="xs" weight="medium" tone="muted">
                          Determinate progress indicator (65%)
                        </Text>
                        <Progress
                          value={65}
                          aria-label="Sample progress indicator"
                        />
                      </Stack>

                      <Flex gap="sm" align="center">
                        <Avatar>
                          <AvatarFallback>YB</AvatarFallback>
                        </Avatar>
                        <Stack gap="xs" className="flex-1">
                          <Skeleton className="h-4 w-36" />
                          <Skeleton className="h-3 w-52" />
                        </Stack>
                      </Flex>
                    </Stack>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Dialogs, Tooltips &amp; Links</CardTitle>
                    <CardDescription>
                      Accessible modal focus management and semantic AppLink
                      composition.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Stack gap="md">
                      <Flex gap="sm" wrap="wrap" align="center">
                        <Dialog>
                          <DialogTrigger
                            render={
                              <Button type="button" variant="outline">
                                Open Tactile Dialog
                              </Button>
                            }
                          />
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>
                                Phase 01 Accessibility Check
                              </DialogTitle>
                              <DialogDescription>
                                Dialog focus trapping, Escape handling, and
                                contrast tokens are powered by Base UI + shadcn.
                              </DialogDescription>
                            </DialogHeader>
                            <DialogFooter>
                              <Flex gap="sm" align="center">
                                <CheckCircle2
                                  className="size-4 text-status-success"
                                  aria-hidden="true"
                                />
                                <Text size="sm">Ready for Phase 02</Text>
                              </Flex>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>

                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button type="button" variant="secondary">
                                Hover or Focus Tooltip
                              </Button>
                            }
                          />
                          <TooltipContent>
                            Keyboard focusable tooltip label
                          </TooltipContent>
                        </Tooltip>
                      </Flex>

                      <Flex gap="md" wrap="wrap">
                        <AppLink href="/#platforms" variant="inline">
                          Jump to Platforms
                        </AppLink>
                        <AppLink href="/#tokens" variant="outline" size="sm">
                          Inspect Tokens
                        </AppLink>
                      </Flex>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            </TabsContent>

            <TabsContent value="heatmap" className="pt-3">
              <Card>
                <CardHeader>
                  <Flex justify="between" align="center" wrap="wrap" gap="sm">
                    <Stack gap="xs">
                      <CardTitle>Accessible Heatmap Primitive</CardTitle>
                      <CardDescription>
                        Static Phase 01 fixture (not live GitHub data).
                        Distinguishes zero, levels 1–4, unknown, and future
                        dates.
                      </CardDescription>
                    </Stack>
                    <Badge variant="secondary">Preview Fixture</Badge>
                  </Flex>
                </CardHeader>
                <CardContent>
                  <Heatmap
                    points={HEATMAP_FIXTURE_POINTS}
                    label="Two-week design system fixture heatmap"
                    summaryText="Sample fixture: 12 active days, 1 unknown day, 1 future day."
                  />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </Stack>
      </Stack>
    </Container>
  )
}

