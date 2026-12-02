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
 * Renders the animated SVG hero landscapes (desktop hero_bg.svg and mobile yearbits-mobile-living-world.svg)
 * inside safe unoptimized Next.js Image boundaries so CSS keyframes and reduced-motion rules stay active.
 */
export function HeroSceneMedia({
  className,
  priority = true,
}: HeroSceneMediaProps) {
  return (
    <>
      <Image
        src="/assets/home/yearbits-mobile-living-world.svg"
        alt="Yearbits mobile living pixel-art developer landscape"
        fill
        unoptimized
        priority={priority}
        sizes="100vw"
        className={cn(
          "block object-cover object-bottom select-none md:hidden",
          className
        )}
      />
      <Image
        src="/assets/home/hero_bg.svg"
        alt="Yearbits illustrated pixel-art developer landscape"
        fill
        unoptimized
        priority={priority}
        sizes="100vw"
        className={cn(
          "hidden object-cover object-bottom-right select-none md:block",
          className
        )}
      />
    </>
  )
}

export interface ModalMediaProps {
  className?: string
  priority?: boolean
}

/**
 * Renders the full 970x816 animated modal canvas artwork (cherry blossom sky, hills, lake,
 * and corner wildflowers) for centered loading and result modals.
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
      sizes="(max-width: 1024px) 100vw, 970px"
      className={cn("object-cover object-center select-none", className)}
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
      width={320}
      height={223}
      unoptimized
      priority={priority}
      className={cn(
        "h-auto w-full max-w-[260px] select-none object-contain sm:max-w-[290px]",
        className
      )}
    />
  )
}
