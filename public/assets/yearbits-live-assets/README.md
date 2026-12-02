# Yearbits — living pixel art assets

Each SVG is self-contained, transparent, and uses looping CSS animation. No JavaScript or external image requests are needed. The illustration assets contain embedded WebP artwork with independent animated SVG layers; the particle and effects assets are vector-only.

| File | Animation | Placement |
|---|---|---|
| developer-sakura-vignette.svg | Lantern glow, falling petals | GitHub hero card |
| tapping-cat.svg | Front paw taps and subtle breathing | Independent cat decoration |
| sakura-corner-branch.svg | Gentle branch sway and falling petals | Top-left page corner |
| sakura-tree.svg | Falling petals | Right edge or card header |
| lake-landscape.svg | Shimmering lake reflections | Footer landscape |
| garden-corner.svg | Swaying grass tips | Card and footer corners |
| falling-petals.svg | Independently drifting and tumbling petals | Overlay near tree canopy |
| swaying-grass.svg | Independent grass blades | Foreground edge |
| water-ripples.svg | Moving horizontal highlights | Overlay on water surface only |
| flying-birds.svg | Flock translation and wing flaps | Sky |
| drifting-cloud.svg | Slow horizontal drift | Sky |
| coffee-steam.svg | Rising and fading vapor | Above cup; bottom-center is the anchor |

## Usage

Copy individual SVGs into `public/illustrations/environment/`. Open `preview.html` beside the SVGs to preview them. Use Next.js Image (`unoptimized`, empty alt and aria-hidden for purely decorative art), or a CSS background image. Position assets using existing layout primitives with absolute positioning, `pointer-events-none` and responsive sizing. Preserve the aspect ratio. Never stretch a sprite to fill an unrelated container.

Use either the animated full vignette or separate decorative assets; avoid rendering another cat directly over the existing cat in the vignette. The vignette's developer and cat are static artwork, while its petals and lantern glow animate. The independent cat asset has animated paws. The full lake already contains animated ripples; the separate ripples overlay is for other scenes.

Animations honor `prefers-reduced-motion`, disabling motion and hiding transient particles. SVG styles are isolated when loaded as images. For inline usage across multiple assets, scope CSS selectors or use isolated SVG components to avoid animation name conflicts.

Validation: all 12 SVGs were rendered in Chromium and each showed changing frames in normal motion and stable frames with reduced motion when inlined. External image loading may vary by browser or policy; verify in the target Next.js application.
