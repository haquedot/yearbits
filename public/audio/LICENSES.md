# Yearbits story audio

All MP3s in this directory were synthesized for Yearbits from original musical
phrases and procedural sound design, with no samples or recordings from other
works. The generated files are dedicated to the public domain under
[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) where applicable.

| Files | Content |
| --- | --- |
| garden-score.mp3 | Original piano, plucked strings and chiptune score with a quieter passage and a fuller finale |
| morning-birds.mp3, meadow-wind.mp3, lake-water.mp3, night-insects.mp3 | Synthesized eight-second ambience beds |
| grass-steps.mp3, keys-and-pixels.mp3, lantern-chime.mp3, bridge-merge.mp3, village-repair.mp3, badge-reveal.mp3, waterfall-reveal.mp3 | Synthesized scene effects |

Run `node scripts/generate-story-audio.mjs` with FFmpeg on PATH to regenerate the
assets. Playback and export can both use the clip positions, loop flags, levels
and fades in `src/features/audio/story-audio-timeline.ts`.
