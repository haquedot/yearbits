import { spawnSync } from "node:child_process"
import { mkdirSync } from "node:fs"
import { fileURLToPath } from "node:url"

const destination = fileURLToPath(new URL("../public/audio/", import.meta.url))
mkdirSync(destination, { recursive: true })
const rate = 24_000
const tau = Math.PI * 2
const sine = (cycles) => Math.sin(tau * cycles)
const frequency = (note) => 440 * 2 ** ((note - 69) / 12)
const clamp = (value) => Math.max(0, Math.min(1, value))
let seed = 317295
function noise() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 2147483648 - 1
}

function render(name, samples, bitrate = "48k", gain = 1) {
  const pcm = Buffer.alloc(samples.length * 2)
  for (let i = 0; i < samples.length; i++) {
    pcm.writeInt16LE(Math.round(Math.tanh(samples[i] * gain) * 32767), i * 2)
  }
  const result = spawnSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-f",
      "s16le",
      "-ar",
      String(rate),
      "-ac",
      "1",
      "-i",
      "pipe:0",
      "-codec:a",
      "libmp3lame",
      "-b:a",
      bitrate,
      `${destination}${name}.mp3`,
    ],
    { input: pcm, stdio: ["pipe", "inherit", "inherit"] }
  )
  if (result.status !== 0)
    throw result.error ?? new Error(`Failed to encode ${name}`)
}

function sound(seconds) {
  return new Float32Array(Math.round(seconds * rate))
}

function add(output, at, length, sample) {
  const first = Math.round(at * rate)
  const count = Math.min(Math.round(length * rate), output.length - first)
  for (let i = 0; i < count; i++) output[first + i] += sample(i / rate)
}

function note(output, at, pitch, strength, instrument = "piano") {
  const hz = frequency(pitch)
  const decay =
    instrument === "piano" ? 2.2 : instrument === "pluck" ? 4.7 : 3.1
  const duration = instrument === "piano" ? 2.45 : 1.45
  add(output, at, duration, (t) => {
    const phase = hz * t
    const envelope =
      strength *
      clamp(t / 0.018) *
      Math.exp(-t * decay) *
      clamp((duration - t) / 0.15)
    if (instrument === "piano") {
      return (
        envelope *
        (sine(phase) * 0.66 +
          sine(phase * 1.002) * 0.13 +
          sine(phase * 2) * 0.2 * Math.exp(-t * 4) +
          sine(phase * 3.01) * 0.11 * Math.exp(-t * 9))
      )
    }
    if (instrument === "chip") {
      return (
        envelope *
        (sine(phase) + 0.2 * sine(phase * 3) + 0.08 * sine(phase * 5))
      )
    }
    return (
      envelope *
      (sine(phase) * 0.72 + sine(phase * 2) * 0.23 + sine(phase * 4) * 0.09)
    )
  })
}

const chords = [
  [50, 57, 61, 64, 66],
  [47, 54, 57, 62, 66],
  [43, 55, 59, 62, 66],
  [45, 57, 59, 64, 69],
  [50, 57, 62, 64, 69],
  [42, 54, 57, 61, 64],
  [43, 55, 59, 62, 67],
  [45, 57, 61, 64, 69],
]
const motifs = [
  [66, 69, 71, 69],
  [66, 64, 62],
  [67, 71, 74, 69],
  [64, 62, 61],
  [66, 69, 74, 76],
  [73, 69, 66],
  [71, 67, 66, 64],
  [69, 64, 62],
]

const score = sound(74)
for (let bar = 0; bar < 26; bar++) {
  const at = 0.35 + bar * 2.76
  const chord = chords[bar % chords.length]
  const melody = motifs[bar % motifs.length]
  const night = bar >= 17 && bar < 21
  const climax = bar >= 21 && bar < 25
  note(score, at, chord[0], night ? 0.11 : 0.17)
  for (const [i, pitch] of chord.slice(1).entries()) {
    note(
      score,
      at + i * 0.345 + 0.12,
      pitch,
      night ? 0.13 : 0.11,
      night ? "piano" : "pluck"
    )
    if (climax) note(score, at + 1.38 + i * 0.11, pitch + 12, 0.062, "pluck")
  }
  for (const [i, pitch] of melody.entries()) {
    const offset = [0.34, 1.035, 1.72, 2.24][i]
    note(score, at + offset, pitch, night ? 0.13 : climax ? 0.18 : 0.15)
    note(score, at + offset + 0.155, pitch, 0.02)
    if (bar > 3 && !night && i % 2 === 0)
      note(
        score,
        at + offset + 0.34,
        pitch + 12,
        climax ? 0.042 : 0.024,
        "chip"
      )
  }
}
render("garden-score", score, "80k", 2.1)

function texture(name, seconds, profile) {
  const output = sound(seconds)
  let slow = 0
  let mid = 0
  add(output, 0, seconds, (t) => {
    const white = noise()
    slow += (white - slow) * 0.007
    mid += (white - mid) * 0.13
    const seam = clamp(t / 0.045) * clamp((seconds - t) / 0.045)
    return seam * profile(t, slow, mid, white)
  })
  return { output, save: () => render(name, output) }
}

const wind = texture(
  "meadow-wind",
  8,
  (t, slow, mid) =>
    (slow * 0.85 + mid * 0.055) *
    (0.65 + 0.25 * sine(t * 0.25) + 0.1 * sine(t * 0.625))
)
wind.save()
const birds = texture(
  "morning-birds",
  8,
  (t, slow, mid) => (slow * 0.47 + mid * 0.05) * (0.85 + 0.15 * sine(t * 0.375))
)
for (const [at, pitch] of [
  [0.65, 1500],
  [1.7, 2040],
  [3.6, 1740],
  [5.4, 2190],
  [6.65, 1650],
]) {
  for (let i = 0; i < 3; i++) {
    add(
      birds.output,
      at + i * 0.14,
      0.12,
      (t) =>
        0.095 *
        sine(t * (pitch + 530 * t * 8)) *
        Math.sin((Math.PI * t) / 0.12) ** 2
    )
  }
}
birds.save()
const water = texture(
  "lake-water",
  8,
  (t, slow, mid, white) =>
    (slow * 0.38 + mid * 0.38 + white * 0.033) *
    (0.65 + 0.23 * sine(t * 0.5) + 0.095 * sine(t * 1.875))
)
water.save()
const insects = texture(
  "night-insects",
  8,
  (t, slow, mid) =>
    slow * 0.3 +
    mid * 0.035 +
    0.055 *
      sine(t * 2875) *
      Math.max(0, sine(t * 2)) ** 3 *
      Math.max(0, sine(t * 35)) ** 2
)
insects.save()

function accents(name, seconds, events) {
  const output = sound(seconds)
  for (const [at, length, level, pitch] of events) {
    add(output, at, length, (t) => {
      const envelope =
        level *
        clamp(t / 0.007) *
        Math.exp((-t * 6) / length) *
        clamp((length - t) / 0.03)
      const attack = noise() * (pitch < 230 ? 0.68 : 0.1)
      return (
        envelope * (attack + sine(t * pitch * (1 - (0.22 * t) / length)) * 0.7)
      )
    })
  }
  render(name, output)
}
accents("grass-steps", 1.8, [
  [0.04, 0.14, 0.43, 105],
  [0.42, 0.18, 0.38, 126],
  [0.79, 0.14, 0.47, 104],
  [1.16, 0.19, 0.41, 120],
])
accents("keys-and-pixels", 1.8, [
  [0.05, 0.07, 0.25, 194],
  [0.17, 0.09, 0.26, 215],
  [0.28, 0.07, 0.25, 198],
  [0.57, 0.27, 0.22, 523],
  [0.86, 0.31, 0.2, 659],
  [1.09, 0.36, 0.21, 784],
])
accents("lantern-chime", 1.8, [
  [0.04, 0.62, 0.22, 784],
  [0.19, 0.72, 0.18, 988],
  [0.34, 0.85, 0.14, 1175],
])
accents("bridge-merge", 1.8, [
  [0.06, 0.19, 0.4, 115],
  [0.32, 0.22, 0.37, 132],
  [0.61, 0.2, 0.38, 139],
  [0.85, 0.5, 0.2, 494],
  [1.0, 0.57, 0.19, 740],
])
accents("village-repair", 1.8, [
  [0.1, 0.11, 0.34, 178],
  [0.29, 0.12, 0.35, 170],
  [0.57, 0.17, 0.27, 209],
  [0.82, 0.58, 0.16, 660],
])
accents("badge-reveal", 1.8, [
  [0.02, 0.63, 0.24, 587],
  [0.16, 0.68, 0.2, 740],
  [0.28, 0.77, 0.18, 880],
  [0.41, 1.1, 0.16, 1175],
])
const waterfall = texture(
  "waterfall-reveal",
  1.8,
  (t, slow, mid, white) =>
    (slow * 1.3 + mid * 0.75 + white * 0.12) *
    Math.sin((Math.PI * t) / 1.8) ** 1.6
)
note(waterfall.output, 0.65, 81, 0.15, "chip")
waterfall.save()
