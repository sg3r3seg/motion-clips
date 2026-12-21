# CLIPS MOTION — DaVinci Resolve Bridge (Beta)

This folder adds a first, local integration path between Motion Clips and DaVinci Resolve 21.

> **Status:** bridge prototype, not a native Resolve effect/plugin yet. It imports a rendered Motion Clips video into the currently open Resolve project's Media Pool and can optionally append it to the current timeline. It does not yet expose a dockable Effects Library panel or convert all 19 browser-rendered effects into native Fusion templates.

## Requirements

- DaVinci Resolve 21 installed and running.
- Resolve scripting enabled in Preferences (external scripting access).
- Python available on the computer.
- A rendered Motion Clips file (MP4 is recommended).

## Use

From the repository root, run:

```bash
python davinci-resolve/scripts/import_to_resolve.py "output/my-animation.mp4"
```

To import and append the clip to the current timeline:

```bash
python davinci-resolve/scripts/import_to_resolve.py "output/my-animation.mp4" --append
```

The script searches common Resolve scripting module locations. If it cannot find `DaVinciResolveScript`, set `RESOLVE_SCRIPT_API` to the folder containing that module, then run again.

### Windows PowerShell

```powershell
$env:RESOLVE_SCRIPT_API = "C:\ProgramData\Blackmagic Design\DaVinci Resolve\Support\Developer\Scripting\Modules"
python .\davinci-resolve\scripts\import_to_resolve.py ".\output\my-animation.mp4" --append
```

### macOS

```bash
export RESOLVE_SCRIPT_API="/Library/Application Support/Blackmagic Design/DaVinci Resolve/Developer/Scripting/Modules"
python3 davinci-resolve/scripts/import_to_resolve.py output/my-animation.mp4 --append
```

## What happens

1. Connects to the running Resolve instance through the official scripting module.
2. Checks that a project is open.
3. Imports the selected rendered video into the current project's Media Pool.
4. With `--append`, appends the imported clip to the end of the current timeline.

The script never overwrites source media or existing timeline clips.

## Next development milestone

- Build a local Resolve Workflow Integration panel for browsing effects and editing parameters.
- Add preview and one-click render from the panel.
- Package selected effects as native Fusion title/transition templates where technically appropriate.
- Test on Resolve 21 Free and Studio on Windows and macOS.

See the main [Motion Clips README](../README.md) for the existing renderer and its effect catalogue.
