/* eslint-disable @next/next/no-img-element */
import "server-only"

import fs from "node:fs"
import path from "node:path"

const artwork = {
  "sakura-top-left": [1288, 724],
  "sakura-top-right": [1037, 1276],
  "sunrise-lake": [1632, 454],
  "contribution-emblem": [993, 995],
  "sleeping-cat-garden": [1337, 843],
  "garden-path": [2145, 299],
  "lantern-garden": [1307, 628],
  "petal-overlay": [1152, 1101],
} as const

type ArtworkName = keyof typeof artwork
type Artwork = Partial<Record<ArtworkName, string>>

export function loadExportArtwork(root: string): Artwork {
  const folder = path.join(root, "public/assets/export/github")
  const result: Artwork = {}
  for (const name of Object.keys(artwork) as ArtworkName[]) {
    try {
      const bytes = fs.readFileSync(path.join(folder, `${name}.png`))
      result[name] = `data:image/png;base64,${bytes.toString("base64")}`
    } catch (error) {
      // A missing decorative layer should never prevent a data export.
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error
    }
  }
  return result
}

export function ExportArt({
  assets,
  name,
  left,
  top,
  width,
}: {
  assets: Artwork
  name: ArtworkName
  left: number
  top: number
  width: number
}) {
  const src = assets[name]
  const [nativeWidth, nativeHeight] = artwork[name]
  if (!src) return null
  return (
    <img
      src={src}
      alt=""
      style={{
        position: "absolute",
        left,
        top,
        width,
        height: Math.round((width * nativeHeight) / nativeWidth),
      }}
    />
  )
}

// Satori resolves inline values and cannot read the application's CSS cascade.
export function getExportPalette() {
  const root = process.cwd()
  const shared = fs
    .readFileSync(path.join(root, "src/styles/tokens.css"), "utf8")
    .split(".dark {")[0]
  const postcard = fs.readFileSync(
    path.join(root, "src/features/sharing/server/export-tokens.css"),
    "utf8"
  )
  const tokens = new Map(
    Array.from(
      (shared + postcard).matchAll(
        /--([\w-]+):\s*(#[\da-f]+|var\(--[\w-]+\));/gi
      ),
      ([, name, value]) => [name, value] as const
    )
  )
  function get(name: string): string {
    const value = tokens.get(name)
    if (!value) throw new Error(`Missing export color token: ${name}`)
    return value.startsWith("var(") ? get(value.slice(6, -1)) : value
  }
  return {
    paper: get("export-paper"),
    panel: get("export-panel"),
    foreground: get("export-ink"),
    muted: get("muted-foreground"),
    edge: get("export-edge"),
    light: get("export-highlight"),
    shadow: get("export-shadow"),
    deepRed: get("brand-deep-red"),
    coral: get("brand-coral"),
    hero: get("export-hero"),
    rose: get("export-rose"),
    blue: get("export-blue"),
    sage: get("export-sage"),
    gold: get("export-gold"),
    info: get("status-info"),
    infoBg: get("status-info-bg"),
    success: get("status-success-foreground"),
    successBg: get("status-success-bg"),
    warning: get("status-warning"),
    warningBg: get("status-warning-bg"),
    heatmap: [
      get("heatmap-0"),
      get("heatmap-1"),
      get("heatmap-2"),
      get("heatmap-3"),
      get("heatmap-4"),
    ],
    unknown: get("heatmap-unknown"),
    future: get("heatmap-future"),
  }
}
