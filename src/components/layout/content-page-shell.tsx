import * as React from "react"
import { Home } from "lucide-react"

import { AppFooter } from "@/components/layout/app-footer"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Container, type ContainerProps } from "@/components/ui/container"
import { Flex } from "@/components/ui/flex"
import { BrandLogo, PageEnvironmentMedia } from "@/components/ui/media"
import { Stack } from "@/components/ui/stack"
import { Surface } from "@/components/ui/surface"

export interface ContentBreadcrumbItem {
  label: string
  href?: string
}

export interface ContentPageShellProps {
  breadcrumbs: readonly ContentBreadcrumbItem[]
  size?: ContainerProps["size"]
  children: React.ReactNode
}

/**
 * Shared layout shell for non-landing content routes (/[platform], /about, /privacy, /terms).
 * Provides an accessible top breadcrumb trail, living pixel-art environment, and enhanced footer (light theme only).
 */
export function ContentPageShell({
  breadcrumbs,
  size = "lg",
  children,
}: ContentPageShellProps) {
  return (
    <Surface className="relative flex min-h-svh flex-col overflow-x-hidden bg-background">
      <PageEnvironmentMedia />

      <Container size={size} className="relative z-10 pt-6 sm:pt-8">
        <Surface
          variant="pill"
          className="w-max border border-border/75 bg-card/90 px-4 py-2.5 shadow-tactile-sm backdrop-blur-[2px]"
        >
          <Flex justify="between" align="center" gap="sm">
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href="/" className="gap-1.5 text-foreground">
                    <BrandLogo size={18} />
                    <Home className="size-3.5 text-primary" aria-hidden="true" />
                    Home
                  </BreadcrumbLink>
                </BreadcrumbItem>

                {breadcrumbs.map((crumb, index) => {
                  const isLast = index === breadcrumbs.length - 1
                  return (
                    <React.Fragment key={crumb.label}>
                      <BreadcrumbSeparator />
                      <BreadcrumbItem>
                        {isLast || !crumb.href ? (
                          <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                        ) : (
                          <BreadcrumbLink href={crumb.href}>
                            {crumb.label}
                          </BreadcrumbLink>
                        )}
                      </BreadcrumbItem>
                    </React.Fragment>
                  )
                })}
              </BreadcrumbList>
            </Breadcrumb>
          </Flex>
        </Surface>
      </Container>

      <Container size={size} className="relative z-10 flex-1 py-6 sm:py-10">
        <Stack gap="lg">{children}</Stack>
      </Container>

      <AppFooter />
    </Surface>
  )
}
