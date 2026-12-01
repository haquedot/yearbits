import * as React from "react"
import Image from "next/image"

import { cn } from "@/lib/utils"

export interface BrandLogoProps {
  size?: number
  className?: string
  priority?: boolean
}

export function BrandLogo({
  size = 28,
  className,
  priority = false,
}: BrandLogoProps) {
  return (
    <Image
      src="/assets/logos/logo_icon.png"
      alt="Yearbits mark"
      width={size}
      height={size}
      priority={priority}
      className={cn("shrink-0 object-contain", className)}
    />
  )
}

export interface HeroSceneMediaProps {
  className?: string
  priority?: boolean
}

/**
 * Renders the animated SVG hero landscape inside a safe unoptimized Next.js Image boundary
 * so internal CSS keyframes and prefers-reduced-motion rules remain active.
 */
export function HeroSceneMedia({
  className,
  priority = true,
}: HeroSceneMediaProps) {
  return (
    <Image
      src="/assets/home/hero_bg.svg"
      alt="Yearbits illustrated pixel-art developer landscape"
      fill
      unoptimized
      priority={priority}
      sizes="(max-width: 1280px) 100vw, 1200px"
      className={cn("object-cover object-bottom-right select-none", className)}
    />
  )
}

