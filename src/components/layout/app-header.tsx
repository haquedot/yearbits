"use client"

import * as React from "react"
import { ChevronDown, Menu, Sparkles } from "lucide-react"

import { ThemeToggle } from "@/components/layout/theme-toggle"
import { AppLink } from "@/components/ui/app-link"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Container } from "@/components/ui/container"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Flex } from "@/components/ui/flex"
import { BrandLogo } from "@/components/ui/media"
import { PlatformIcon } from "@/components/ui/platform-icon"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"
import { Text } from "@/components/ui/text"
import { PLATFORMS } from "@/features/wrapped"

export function AppHeader() {
  const [mobileOpen, setMobileOpen] = React.useState(false)

  return (
    <Surface as="header" className="sticky top-0 z-40 py-3 sm:py-4">
      <Container size="xl">
        <Surface
          as="nav"
          aria-label="Primary navigation"
          variant="pill"
          className="px-3 py-2 sm:px-4"
        >
          <Flex justify="between" gap="sm">
            <AppLink
              href="/"
              variant="ghost"
              className="gap-2.5 rounded-full px-2 py-1 hover:bg-transparent"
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

            <Flex
              gap="xs"
              className="hidden md:flex"
              aria-label="Desktop navigation links"
            >
              <AppLink href="/" variant="navActive">
                Home
              </AppLink>

              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="rounded-full px-3.5 text-sm font-medium text-foreground/80 hover:bg-muted/70"
                    />
                  }
                >
                  Platforms
                  <ChevronDown className="size-3.5" aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="center" className="w-64">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>Supported Platforms</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {PLATFORMS.map((platform) => (
                      <DropdownMenuItem
                        key={platform.id}
                        disabled={!platform.enabled}
                        className="flex items-center justify-between gap-2"
                      >
                        <Flex gap="sm" align="center">
                          <PlatformIcon
                            name={platform.iconName}
                            className="size-4 text-primary"
                          />
                          <Text as="span" size="sm" weight="medium">
                            {platform.name}
                          </Text>
                        </Flex>
                        <Badge
                          variant={platform.enabled ? "default" : "secondary"}
                        >
                          {platform.enabled ? "Ready" : "Soon"}
                        </Badge>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>

              <AppLink href="/#tokens" variant="nav">
                Tokens
              </AppLink>
              <AppLink href="/#components" variant="nav">
                Primitives
              </AppLink>
            </Flex>

            <Flex gap="sm" align="center">
              <ThemeToggle />

              <AppLink
                href="/#preview-shell"
                variant="primary"
                size="sm"
                className="hidden sm:inline-flex"
              >
                <Sparkles className="size-3.5" aria-hidden="true" />
                Get Started
              </AppLink>

              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      className="md:hidden"
                      aria-label="Open navigation menu"
                    />
                  }
                >
                  <Menu className="size-4" aria-hidden="true" />
                </SheetTrigger>
                <SheetContent side="right" className="w-72 sm:w-80">
                  <SheetHeader>
                    <SheetTitle>Yearbits</SheetTitle>
                    <SheetDescription>
                      One place. Every profile. Your entire year.
                    </SheetDescription>
                  </SheetHeader>
                  <Stack gap="md" className="px-4 pb-6">
                    <Stack gap="xs">
                      <AppLink
                        href="/"
                        variant="navActive"
                        className="justify-start"
                        onClick={() => setMobileOpen(false)}
                      >
                        Home
                      </AppLink>
                      <AppLink
                        href="/#platforms"
                        variant="nav"
                        className="justify-start"
                        onClick={() => setMobileOpen(false)}
                      >
                        Platforms
                      </AppLink>
                      <AppLink
                        href="/#tokens"
                        variant="nav"
                        className="justify-start"
                        onClick={() => setMobileOpen(false)}
                      >
                        Tokens
                      </AppLink>
                      <AppLink
                        href="/#components"
                        variant="nav"
                        className="justify-start"
                        onClick={() => setMobileOpen(false)}
                      >
                        Primitives
                      </AppLink>
                    </Stack>

                    <Stack gap="xs">
                      <Text size="xs" weight="semibold" tone="muted">
                        PLATFORMS
                      </Text>
                      {PLATFORMS.map((platform) => (
                        <Surface
                          key={platform.id}
                          variant={platform.enabled ? "card" : "muted"}
                          padding="xs"
                        >
                          <Flex justify="between" gap="sm">
                            <Flex gap="sm" align="center">
                              <PlatformIcon
                                name={platform.iconName}
                                className="size-4 text-primary"
                              />
                              <Text as="span" size="sm" weight="medium">
                                {platform.name}
                              </Text>
                            </Flex>
                            <Badge
                              variant={
                                platform.enabled ? "default" : "secondary"
                              }
                            >
                              {platform.enabled ? "MVP" : "Soon"}
                            </Badge>
                          </Flex>
                        </Surface>
                      ))}
                    </Stack>
                  </Stack>
                </SheetContent>
              </Sheet>
            </Flex>
          </Flex>
        </Surface>
      </Container>
    </Surface>
  )
}

