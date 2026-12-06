const width = 540
const height = 960
const margin = 32
const contentWidth = width - margin * 2

export function readPortraitPalette(styles: CSSStyleDeclaration) {
  const token = (name: string) => styles.getPropertyValue(`--${name}`).trim()
  return {
    background: token("background"), card: token("card"), muted: token("muted"),
    ink: token("foreground"), quiet: token("muted-foreground"),
    accent: token("primary"), border: token("border"), highlight: token("shadow-light"),
    heading: token("font-yearbits-heading") || "sans-serif",
    body: token("font-yearbits-sans") || "sans-serif",
  }
}

interface PortraitFrame {
  year: number
  username: string
  displayName: string
  asOf: string
  privateTotals: boolean
  chapter: string
  title: string
  narration: string
  facts: { label: string; value: string }[]
  progress: number
}

function textLines(context: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = []
  let line = ""
  for (const word of text.split(/\s+/)) {
    const candidate = line ? `${line} ${word}` : word
    if (context.measureText(candidate).width <= maxWidth) {
      line = candidate
      continue
    }
    if (line) lines.push(line)
    line = ""
    for (const character of word) {
      if (line && context.measureText(line + character).width > maxWidth) {
        lines.push(line)
        line = ""
      }
      line += character
    }
  }
  if (line) lines.push(line)
  return lines
}

export function drawPortrait(
  context: CanvasRenderingContext2D,
  palette: ReturnType<typeof readPortraitPalette>,
  artwork: CanvasImageSource,
  frame: PortraitFrame
) {
  const fill = (color: string, x: number, y: number, w: number, h: number) => {
    context.fillStyle = color
    context.fillRect(x, y, w, h)
  }
  const text = (value: string, x: number, y: number, maxWidth: number, size: number,
    color: string, weight = 600, family = palette.body, maxLines = 2) => {
    let lines: string[]
    do {
      context.font = `${weight} ${size}px ${family}, sans-serif`
      lines = textLines(context, value, maxWidth)
      if (lines.length <= maxLines || size <= 10) break
      size -= 1
    } while (true)
    context.fillStyle = color
    lines.slice(0, maxLines).forEach((line, index) =>
      context.fillText(line, x, y + size * index * 1.18, maxWidth))
    return Math.min(lines.length, maxLines) * size * 1.18
  }

  fill(palette.background, 0, 0, width, height)
  context.textBaseline = "top"
  text("yearbits.", margin, 45, contentWidth, 32, palette.accent, 800, palette.heading, 1)
  text(`${frame.displayName} · @${frame.username} · ${frame.year}`, margin, 93,
    contentWidth, 17, palette.ink, 600, palette.body, 2)

  const artTop = 143
  const artHeight = contentWidth * 9 / 16
  context.save()
  context.beginPath()
  context.roundRect(margin, artTop, contentWidth, artHeight, 16)
  context.clip()
  context.drawImage(artwork, margin, artTop, contentWidth, artHeight)
  context.restore()

  let y = artTop + artHeight + 22
  y += text(frame.chapter.toUpperCase(), margin, y, contentWidth, 14, palette.accent, 800, palette.body, 1) + 6
  y += text(frame.title, margin, y, contentWidth, 32, palette.ink, 800, palette.heading) + 8
  y += text(frame.narration, margin, y, contentWidth, 18, palette.quiet, 500, palette.body, 4) + 12

  const rowCount = Math.ceil(frame.facts.length / 2)
  const tileWidth = (contentWidth - 8) / 2
  const tileHeight = Math.min(62, (878 - y) / Math.max(1, rowCount) - 5)
  frame.facts.forEach(({ label, value }, index) => {
    const x = margin + (index % 2) * (tileWidth + 8)
    const top = y + Math.floor(index / 2) * (tileHeight + 5)
    context.beginPath()
    context.roundRect(x, top, tileWidth, tileHeight, 8)
    context.fillStyle = palette.card
    context.fill()
    context.strokeStyle = palette.border
    context.stroke()
    const condensed = tileHeight < 46
    const labelHeight = text(label, x + 8, top + 4, tileWidth - 16, condensed ? 10 : 13,
      palette.quiet, 600, palette.body, condensed ? 1 : 2)
    text(value, x + 8, top + 4 + labelHeight, tileWidth - 16, condensed ? 13 : 18,
      palette.ink, 800, palette.heading, condensed ? 1 : 2)
  })

  text(`${frame.asOf} UTC${frame.privateTotals ? " · Includes private contribution totals" : ""}`,
    margin, 900, contentWidth, 14, palette.quiet, 600, palette.body, 1)
  fill(palette.border, margin, 930, contentWidth, 3)
  fill(palette.accent, margin, 930, contentWidth * frame.progress, 3)
}
