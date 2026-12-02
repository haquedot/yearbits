"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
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
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = React.useState(false)

  const isHome = pathname === "/"
  const isGitHub = pathname.startsWith("/github")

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
              <AppLink href="/" variant={isHome ? "navActive" : "nav"}>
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
                        className="p-0"
                      >
                        <AppLink
                          href={`/${platform.id}`}
                          variant="ghost"
                          size="sm"
                          className="w-full justify-between px-2.5 py-1.5"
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
                        </AppLink>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>

              <AppLink href="/#sample-story" variant="nav">
                Sample Story
              </AppLink>

              <AppLink
                href="/about"
                variant={pathname === "/about" ? "navActive" : "nav"}
              >
                About
              </AppLink>
            </Flex>

            <Flex gap="sm" align="center">
              <ThemeToggle />

              <AppLink
                href={isGitHub ? "/github#generate" : "/#generate"}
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
                        variant={isHome ? "navActive" : "nav"}
                        className="justify-start"
                        onClick={() => setMobileOpen(false)}
                      >
                        Home
                      </AppLink>
                      <AppLink
                        href="/github"
                        variant={isGitHub ? "navActive" : "nav"}
                        className="justify-start"
                        onClick={() => setMobileOpen(false)}
                      >
                        GitHub Wrapped
                      </AppLink>
                      <AppLink
                        href="/#sample-story"
                        variant="nav"
                        className="justify-start"
                        onClick={() => setMobileOpen(false)}
                      >
                        Sample Story
                      </AppLink>
                      <AppLink
                        href="/about"
                        variant={pathname === "/about" ? "navActive" : "nav"}
                        className="justify-start"
                        onClick={() => setMobileOpen(false)}
                      >
                        About
                      </AppLink>
                    </Stack>

                    <Stack gap="xs">
                      <Text size="xs" weight="semibold" tone="muted">
                        PLATFORMS
                      </Text>
                      {PLATFORMS.map((platform) => (
                        <AppLink
                          key={platform.id}
                          href={`/${platform.id}`}
                          variant="ghost"
                          className="h-auto w-full justify-between rounded-xl border border-border/70 bg-card px-3 py-2"
                          onClick={() => setMobileOpen(false)}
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
                        </AppLink>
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
