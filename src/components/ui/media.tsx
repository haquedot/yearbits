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

export interface ModalMediaProps {
  className?: string
  priority?: boolean
}

/**
 * Renders the approved animated mountain, lake, and cherry blossom backdrop
 * for centered loading and recap modals.
 */
export function ModalBackgroundMedia({
  className,
  priority = false,
}: ModalMediaProps) {
  return (
    <Image
      src="/assets/home/yearbits-modal-background.svg"
      alt=""
      aria-hidden="true"
      fill
      unoptimized
      priority={priority}
      sizes="(max-width: 768px) 100vw, 720px"
      className={cn("object-cover object-right-top select-none", className)}
    />
  )
}

/**
 * Renders the approved animated pixel-art developer vignette (laptop, mug, petals)
 * used inside loading and progress cards.
 */
export function ModalDeveloperMedia({
  className,
  priority = false,
}: ModalMediaProps) {
  return (
    <Image
      src="/assets/home/yearbits-modal-developer.svg"
      alt="Illustrated developer sitting with laptop and coffee mug under blossom petals"
      width={260}
      height={181}
      unoptimized
      priority={priority}
      className={cn("h-auto w-full max-w-[220px] select-none object-contain", className)}
    />
  )
}
