#!/usr/bin/env python3
"""Import a Motion Clips render into the currently running DaVinci Resolve project.

This is a bridge prototype, not a native Resolve plugin. It uses Blackmagic's
DaVinciResolveScript module and does not modify or delete source files.
"""
from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path


def candidate_module_paths() -> list[Path]:
    candidates: list[Path] = []
    env_path = os.environ.get("RESOLVE_SCRIPT_API")
    if env_path:
        candidates.append(Path(env_path))

    if sys.platform == "win32":
        candidates.extend([
            Path(r"C:\ProgramData\Blackmagic Design\DaVinci Resolve\Support\Developer\Scripting\Modules"),
            Path(os.environ.get("PROGRAMDATA", r"C:\ProgramData")) / "Blackmagic Design/DaVinci Resolve/Support/Developer/Scripting/Modules",
        ])
    elif sys.platform == "darwin":
        candidates.extend([
            Path("/Library/Application Support/Blackmagic Design/DaVinci Resolve/Developer/Scripting/Modules"),
            Path("/Applications/DaVinci Resolve/DaVinci Resolve.app/Contents/Developer/Scripting/Modules"),
        ])
    else:
        candidates.extend([
            Path("/opt/resolve/Developer/Scripting/Modules"),
            Path("/opt/resolve/libs/Fusion/Modules"),
        ])
    return candidates


def load_resolve_module():
    for candidate in candidate_module_paths():
        if candidate.is_dir() and str(candidate) not in sys.path:
            sys.path.insert(0, str(candidate))
    try:
        import DaVinciResolveScript  # type: ignore
        return DaVinciResolveScript
    except ImportError as exc:
        searched = "\n".join(f"  - {p}" for p in candidate_module_paths())
        raise RuntimeError(
            "Could not load DaVinciResolveScript. Enable external scripting in "
            "Resolve and set RESOLVE_SCRIPT_API to its Modules folder. Searched:\n"
            + searched
        ) from exc


def main() -> int:
    parser = argparse.ArgumentParser(description="Import a Motion Clips render into DaVinci Resolve.")
    parser.add_argument("video", help="Path to a rendered video file (MP4 recommended).")
    parser.add_argument("--append", action="store_true", help="Append the imported clip to the current timeline.")
    args = parser.parse_args()

    video = Path(args.video).expanduser().resolve()
    if not video.is_file():
        print(f"ERROR: file not found: {video}", file=sys.stderr)
        return 2

    resolve_api = load_resolve_module()
    resolve = resolve_api.scriptapp("Resolve")
    if resolve is None:
        print("ERROR: Could not connect. Open DaVinci Resolve 21 and enable scripting access.", file=sys.stderr)
        return 3

    project_manager = resolve.GetProjectManager()
    project = project_manager.GetCurrentProject() if project_manager else None
    if project is None:
        print("ERROR: No project is open in DaVinci Resolve.", file=sys.stderr)
        return 4

    media_pool = project.GetMediaPool()
    if media_pool is None:
        print("ERROR: Could not access the project's Media Pool.", file=sys.stderr)
        return 5

    imported = media_pool.ImportMedia([str(video)])
    if not imported:
        print("ERROR: Resolve did not import the video. Check its codec and file permissions.", file=sys.stderr)
        return 6

    print(f"Imported into Media Pool: {video.name}")
    if args.append:
        timeline = project.GetCurrentTimeline()
        if timeline is None:
            print("WARNING: Imported successfully, but there is no active timeline to append to.")
            return 0
        result = media_pool.AppendToTimeline([{"mediaPoolItem": imported[0]}])
        if not result:
            print("WARNING: Imported successfully, but Resolve could not append the clip.")
            return 0
        print(f"Appended to timeline: {timeline.GetName()}")

    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except RuntimeError as error:
        print(f"ERROR: {error}", file=sys.stderr)
        raise SystemExit(10)
