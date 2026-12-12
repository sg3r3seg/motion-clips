# Motion Clips - English guide

## Install on Windows
Needs [Node.js](https://nodejs.org) 18+, FFmpeg and Git. Python and Blender are optional.

```bat
git clone https://github.com/sg3r3seg/motion-clips "%USERPROFILE%\.claude\skills\motion-clips"
cd "%USERPROFILE%\.claude\skills\motion-clips"
install.bat
```

`update.bat` pulls the latest version, `test.bat` runs real renders (`--full` for full resolution), `uninstall.bat` removes the skill and keeps your videos.

## Use
In Claude Code: `/motion-clips vertical gaming intro`. In a terminal: `motion-clips make neon --text "LIVE" --size vertical`. Run `motion-clips --help` for every option, `motion-clips project new my.json` for an editable multi-scene project.

## Export
MP4, GIF, WebM and PNG sequence for every effect; animated SVG for text-animation, neon, logo-reveal and lower-third. 24/30/60 FPS. `--transparent` works with WebM, PNG and GIF. GIFs are downscaled by default (`--gif-width`).

## Optional engines
- Blender: `blender -b -P scripts/blender_title.py -- --text "Hello" --out output/t.mp4`
- Remotion: `examples/remotion` (free for individuals and companies of up to 3 people, otherwise licensed)
- Motion Canvas: not integrated, since it exports from its browser editor.

Effects: [EFFECTS_EN.md](EFFECTS_EN.md)
