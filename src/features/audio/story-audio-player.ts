import {
  AUDIO_ASSETS,
  AUDIO_TRACKS,
  planAudioClip,
  type AudioAsset,
  type AudioTrack,
  type StoryAudioTimeline,
} from "./story-audio-timeline"

export class StoryAudioPlayer {
  private readonly master: GainNode
  private readonly tracks: Record<AudioTrack, GainNode>
  private readonly sources = new Set<AudioBufferSourceNode>()
  private readonly buffers = new Map<AudioAsset, AudioBuffer>()
  private anchor: { time: number; position: number; revision: number } | null =
    null

  constructor(private readonly context: AudioContext, destination: AudioNode = context.destination) {
    this.master = context.createGain()
    this.master.gain.value = 0
    this.master.connect(destination)
    this.tracks = {
      music: context.createGain(),
      ambience: context.createGain(),
      effects: context.createGain(),
    }
    for (const track of AUDIO_TRACKS) this.tracks[track].connect(this.master)
  }

  resume() {
    return this.context.resume()
  }

  get isRunning() {
    return this.context.state === "running"
  }

  async load(timeline: StoryAudioTimeline, signal: AbortSignal) {
    const assets = [...new Set(timeline.clips.map(({ asset }) => asset))]
    const decoded = await Promise.all(
      assets.map(async (asset) => {
        if (this.buffers.has(asset)) return
        const response = await fetch(`/audio/${AUDIO_ASSETS[asset]}.mp3`, {
          signal,
        })
        if (!response.ok)
          throw new Error(`Could not load story audio (${response.status}).`)
        const buffer = await this.context.decodeAudioData(
          await response.arrayBuffer()
        )
        return [asset, buffer] as const
      })
    )
    if (!signal.aborted) {
      for (const entry of decoded) {
        if (entry) this.buffers.set(...entry)
      }
    }
  }

  mix(volume: number, tracks: Record<AudioTrack, boolean>) {
    const now = this.context.currentTime
    this.master.gain.setTargetAtTime(volume, now, 0.025)
    for (const track of AUDIO_TRACKS) {
      this.tracks[track].gain.setTargetAtTime(tracks[track] ? 1 : 0, now, 0.025)
    }
  }

  sync(timeline: StoryAudioTimeline, position: number, revision: number) {
    const now = this.context.currentTime
    if (
      this.anchor?.revision === revision &&
      Math.abs(
        this.anchor.position + Math.max(0, now - this.anchor.time) - position
      ) < 0.32
    )
      return
    this.pause()
    if (position >= timeline.duration) return

    const time = now + 0.016
    this.anchor = { time, position, revision }
    for (const clip of timeline.clips) {
      const buffer = this.buffers.get(clip.asset)
      if (!buffer) continue
      const plan = planAudioClip(clip, position, buffer.duration)
      if (!plan) continue

      const source = this.context.createBufferSource()
      const envelope = this.context.createGain()
      source.buffer = buffer
      source.loop = clip.loop
      source.connect(envelope)
      envelope.connect(this.tracks[clip.track])
      envelope.gain.setValueAtTime(plan.gain, time + plan.delay)
      for (const ramp of plan.ramps)
        envelope.gain.linearRampToValueAtTime(ramp.gain, time + ramp.at)
      source.onended = () => {
        source.disconnect()
        envelope.disconnect()
        this.sources.delete(source)
      }
      this.sources.add(source)
      source.start(time + plan.delay, plan.offset, plan.duration)
    }
  }

  pause() {
    this.anchor = null
    for (const source of this.sources) source.stop()
    this.sources.clear()
  }

  dispose() {
    this.pause()
    void this.context.close().catch(() => undefined)
  }
}
