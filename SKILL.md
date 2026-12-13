---
name: motion-clips
description: Motion Clips - AI motion graphics editor (Hebrew by default, English too). Creates videos with code instead of After Effects - intros, logo reveals, text/kinetic typography, glitch, neon, particles, gaming intros, subscribe animations, TikTok/cinematic transitions, lower thirds, 3D, motion backgrounds, HUD, boss entrance, lucky wheel, live poll, new follower alert. Exports MP4, GIF, WebM, SVG, PNG sequence. Use when asked to create a video, animation, intro, outro or motion graphic (סרטון, אנימציה, פתיח, סיומת, מעבר, לוגו מונפש).
---

# Motion Clips

Turn a request ("תעשה לי פתיח גיימינג אנכי") into a rendered video. Reply in the user's language; Hebrew is the default.

## Setup (once)
Run from this skill's folder (the folder holding this file):

    node scripts/cli.js doctor

If it fails: `npm install`, then `npx playwright install chromium`. FFmpeg must be on PATH.

## Workflow
1. Pick the effect (`node scripts/cli.js list`, details in `references/EFFECTS_HE.md` / `EFFECTS_EN.md`).
2. Pick size: TikTok/Reels/Shorts = `vertical`, YouTube = `horizontal`, feed = `square`.
3. Render:

       node scripts/cli.js make gaming-intro --text "SHAYGAMER" --sub "מתחילים!" --size vertical --format mp4 --out output/intro

4. Check the result before delivering: extract a frame (`ffmpeg -ss 2 -i output/intro.mp4 -frames:v 1 output/check.png`) and look at it. Verify Hebrew order, that nothing is cut off, and colours.
5. Give the user the file and the exact command, so they can change and re-run it.

Ask only for missing essentials (the text to show). Default: horizontal, 30 fps, MP4.

## Choosing an engine
| Need | Use |
|---|---|
| Text, 2D, effects, transitions | built-in canvas engine (GSAP timelines) |
| 3D titles, 3D objects | `3d-title` (Three.js) |
| Heavier 3D with real lighting | `scripts/blender_title.py` (Blender, optional) |
| Scalable vector output | `--format svg` (text-animation, neon, logo-reveal, lower-third) |
| Encoding, GIF, audio, overlay | FFmpeg (built in) |
| Existing React video project | `examples/remotion/` (check Remotion's licence) |

## Editable projects
`project new my.json`, edit scenes (effect, text, duration, transition: cut/fade/slide/zoom), then `project render my.json`.

## New effect
Add `templates/<id>.js` exporting `{name, name_he, duration, defaults, create(env, R)}` returning `{draw(t)}`. `draw` must be deterministic (no `Math.random`, no clock; use `R.rng`). Draw Hebrew with `R.text` / `R.layoutLetters` so direction is right. Then run `npm test`.

## Rules
- Never overwrite the user's files without asking.
- Do not copy brand logos or copyrighted characters; animate the user's own assets.
