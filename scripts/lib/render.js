import { chromium } from 'playwright';
import ffmpegStatic from 'ffmpeg-static';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const SIZES = { horizontal: [1920, 1080], vertical: [1080, 1920], square: [1080, 1080] };
export const FPS = [24, 30, 60];
export const FORMATS = ['mp4', 'gif', 'webm', 'png', 'svg'];
const MIME = { '.js': 'text/javascript', '.woff2': 'font/woff2' };

export function findFfmpeg() {
  const bin = process.env.FFMPEG_PATH || ffmpegStatic || 'ffmpeg';
  if (spawnSync(bin, ['-version']).status !== 0) throw new Error('FFmpeg not found. Windows: winget install Gyan.FFmpeg (then open a new terminal). Mac: brew install ffmpeg. Or set FFMPEG_PATH.');
  return bin;
}

export async function launchBrowser() {
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  const tries = [];
  if (process.env.MOTION_CLIPS_BROWSER) tries.push({ executablePath: process.env.MOTION_CLIPS_BROWSER });
  tries.push({}, { channel: 'chrome' }, { channel: 'msedge' });
  const pw = process.env.PLAYWRIGHT_BROWSERS_PATH || '/opt/pw-browsers'; // preinstalled Chromium in cloud sandboxes
  if (fs.existsSync(pw)) for (const d of fs.readdirSync(pw)) {
    const p = path.join(pw, d, 'chrome-linux64', 'chrome');
    if (/^chromium-/.test(d) && fs.existsSync(p)) tries.push({ executablePath: p });
  }
  let last;
  for (const o of tries) { try { return await chromium.launch({ ...o, args }); } catch (e) { last = e; } }
  throw new Error('No browser found. Run: npx playwright install chromium\n' + last.message.split('\n')[0]);
}

export async function openPage(browser, cfg) {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('http://mc.local/**', route => {
    const url = new URL(route.request().url());
    if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><body><script src="/node_modules/gsap/dist/gsap.min.js"></script><script type="module" src="/scripts/lib/page.js"></script>' });
    const file = path.join(ROOT, decodeURIComponent(url.pathname));
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: 'not found' });
    route.fulfill({ contentType: MIME[path.extname(file)] || 'application/octet-stream', body: fs.readFileSync(file) });
  });
  await page.goto('http://mc.local/');
  await page.waitForFunction(() => window.ready);
  const total = await page.evaluate(c => window.setup(c), cfg);
  return { page, total, errors };
}

const run = (bin, args) => { const r = spawnSync(bin, args, { encoding: 'utf8', maxBuffer: 1 << 26 }); if (r.status !== 0) throw new Error('ffmpeg failed: ' + r.stderr.slice(-800)); };

/** job = { scenes:[{template, duration, transition, params}], width, height, fps, formats, out, transparent, audio, over, gifWidth } */
export async function render(job, log = () => {}) {
  const { width, height, fps = 30, formats = ['mp4'], transparent = false, audio, over, gifWidth } = job;
  if (!FPS.includes(fps)) throw new Error(`fps must be one of ${FPS.join(', ')}`);
  if (!(width > 0 && height > 0 && width % 2 === 0 && height % 2 === 0)) throw new Error('width and height must be positive even numbers');
  const bad = formats.filter(f => !['mp4', 'gif', 'webm', 'png'].includes(f));
  if (bad.length) throw new Error(`unsupported format: ${bad.join(', ')}`);
  for (const f of [audio, over].filter(Boolean)) if (!fs.existsSync(f)) throw new Error('file not found: ' + f);
  const ffmpeg = findFfmpeg();
  const out = path.resolve(job.out);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const alpha = transparent || !!over;
  const tmp = fs.mkdtempSync(path.join(path.dirname(out), '.frames-'));
  const written = [];
  let browser;
  try {
    browser = await launchBrowser();
    const { page, total, errors } = await openPage(browser, { scenes: job.scenes, width, height, transparent: alpha });
    const n = Math.max(1, Math.round(total * fps));
    const mime = alpha || formats.includes('png') ? 'image/png' : 'image/jpeg';
    const ext = mime === 'image/png' ? 'png' : 'jpg';
    for (let i = 0; i < n; i++) {
      const url = await page.evaluate(([t, m]) => window.frame(t, m), [i / fps, mime]);
      fs.writeFileSync(path.join(tmp, `${String(i).padStart(5, '0')}.${ext}`), Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
      if (i % fps === 0) log(`  frame ${i}/${n}`);
    }
    if (errors.length) throw new Error('template error: ' + errors[0]);

    const frames = ['-framerate', String(fps), '-i', path.join(tmp, `%05d.${ext}`)];
    const inputs = over ? ['-i', over, ...frames] : frames; // optionally composite over the user's video
    const graph = over ? `[0:v]scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},fps=${fps},setsar=1[bg];[bg][1:v]overlay=shortest=1[v]` : null;
    const dur = ['-t', (n / fps).toFixed(3)];
    const encode = (file, codec, audioCodec) => {
      const a = [...inputs];
      if (audio) a.push('-i', audio);
      if (graph) a.push('-filter_complex', graph, '-map', '[v]'); else a.push('-map', '0:v');
      if (audio) a.push('-map', `${over ? 2 : 1}:a`, '-c:a', audioCodec);
      else if (over) a.push('-map', '0:a?', '-c:a', audioCodec);
      run(ffmpeg, ['-y', ...a, ...codec, '-r', String(fps), ...dur, file]);
      written.push(file);
    };
    for (const f of formats) {
      if (f === 'mp4') encode(out + '.mp4', ['-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'], 'aac');
      if (f === 'webm') encode(out + '.webm', ['-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '32', '-deadline', 'good', '-cpu-used', '4', '-row-mt', '1', '-pix_fmt', transparent && !over ? 'yuva420p' : 'yuv420p'], 'libopus');
      if (f === 'gif') {
        const w = gifWidth || Math.min(width, height > width ? 432 : 720);
        const src = graph ? `${graph};[v]` : '[0:v]';
        run(ffmpeg, ['-y', ...inputs, '-filter_complex', `${src}fps=${fps === 24 ? 24 : 20},scale=${w}:-1:flags=lanczos,split[a][b];[a]palettegen=reserve_transparent=${transparent && !over ? 1 : 0}[p];[b][p]paletteuse=dither=bayer:bayer_scale=4`, ...dur, '-loop', '0', out + '.gif']);
        written.push(out + '.gif');
      }
      if (f === 'png') {
        const dir = out + '_png';
        if (over) throw new Error('png sequence cannot be combined with --over');
        fs.mkdirSync(dir, { recursive: true });
        for (const name of fs.readdirSync(tmp)) fs.copyFileSync(path.join(tmp, name), path.join(dir, name));
        written.push(dir);
      }
    }
  } finally {
    await browser?.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  return written;
}
