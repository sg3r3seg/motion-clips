#!/bin/bash
# Motion Clips installer for macOS
main() {
  set -u
  local target="$HOME/.claude/skills/motion-clips"
  local url="https://github.com/sg3r3seg/motion-clips/archive/HEAD.tar.gz"
  echo "=== Motion Clips installer (Mac) ==="

  if ! command -v node >/dev/null || [ "$(node -p 'parseInt(process.versions.node)')" -lt 18 ]; then
    echo "[!!] Node.js 18 or newer is required. Install it from https://nodejs.org and run this again."
    return 1
  fi
  echo "[OK] Node.js $(node -v)"

  if ! command -v ffmpeg >/dev/null; then
    if command -v brew >/dev/null; then
      echo "[..] Installing FFmpeg with Homebrew"
      brew install ffmpeg </dev/null || return 1
    else
      echo "[!!] FFmpeg is missing. Install Homebrew from https://brew.sh, then run this again."
      return 1
    fi
  fi
  echo "[OK] FFmpeg"

  local tmp
  tmp="$(mktemp -d)" || return 1
  curl -fsSL "$url" -o "$tmp/mc.tar.gz" || { echo "[!!] Download failed"; return 1; }
  mkdir -p "$target" && tar -xzf "$tmp/mc.tar.gz" -C "$target" --strip-components=1 || return 1
  rm -rf "$tmp"
  echo "[OK] Copied to $target"

  cd "$target" || return 1
  mkdir -p output
  npm install --no-fund --no-audit </dev/null || return 1
  npx playwright install chromium </dev/null || echo "[!!] Chromium download failed - Chrome will be used if installed"
  npm link </dev/null >/dev/null 2>&1 || echo "[--] Global 'motion-clips' command not added (not needed for Claude Code)"
  node scripts/cli.js doctor </dev/null || return 1

  echo
  echo "Done. In Claude Code type:  /motion-clips"
}
main
