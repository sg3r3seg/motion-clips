// Real renders, verified with ffprobe. `npm test` = fast (small size), `npm test -- --full` = full resolution.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { render, launchBrowser, openPage, ROOT, SIZES } from '../scripts/lib/render.js';
import { templates } from '../scripts/cli.js';

const full = process.argv.includes('--full');
const out = path.join(ROOT, 'output/tests');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const size = o => full ? SIZES[o] : SIZES[o].map(v => v / 3);
let failed = 0;
async function test(name, fn) {
  try { const info = await fn(); console.log('PASS', name, info || ''); }
  catch (e) { failed++; console.log('FAIL', name, '-', e.message.split('\n')[0]); }
}
const assert = (c, m) => { if (!c) throw new Error(m); };
const probe = f => JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries', 'stream=codec_name,width,height,nb_read_frames,r_frame_rate:stream_tags=alpha_mode', '-of', 'json', f], { encoding: 'utf8' })).streams[0];
const job = (template, orient, params, extra = {}) => { const [width, height] = size(orient); return { scenes: [{ template, params, duration: extra.duration }], width, height, fps: 30, ...extra }; };
async function video(name, template, orient, params, extra = {}) {
  const j = job(template, orient, params, { out: path.join(out, name), formats: ['mp4'], ...extra });
  const [file] = await render(j);
  const s = probe(file);
  assert(s.width === j.width && s.height === j.height, `size ${s.width}x${s.height}`);
  assert(+s.nb_read_frames > 0, 'no frames');
  return `${s.codec_name} ${s.width}x${s.height} ${s.nb_read_frames} frames`;
}

await test('1 Hebrew animation', () => video('hebrew', 'text-animation', 'horizontal', { text: 'שלום עולם', sub: 'אנימציה בעברית' }));
await test('2 English animation', () => video('english', 'kinetic', 'horizontal', { text: 'MAKE IT MOVE TODAY' }));
await test('3 gaming intro', () => video('gaming', 'gaming-intro', 'horizontal', {}));
await test('4 logo reveal (with logo file)', async () => {
  const logo = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(ROOT, 'examples/logo.svg')).toString('base64');
  return video('logo', 'logo-reveal', 'square', { logo, text: 'MOTION CLIPS' });
});
await test('5 glitch', () => video('glitch', 'glitch', 'horizontal', {}));
await test('6 cinematic transition', () => video('transition', 'cinematic-transition', 'horizontal', {}));
await test('7 vertical video', () => video('vertical', 'neon', 'vertical', {}));
await test('8 horizontal video', () => video('horizontal', 'intro-cinematic', 'horizontal', {}));
await test('9 MP4 export (h264)', async () => { const r = await video('mp4', 'hud', 'square', {}, { duration: 2 }); assert(r.startsWith('h264'), r); return r; });
await test('10 GIF export', async () => {
  const [f] = await render(job('subscribe', 'square', {}, { out: path.join(out, 'gif'), formats: ['gif'], duration: 3 }));
  const s = probe(f); assert(s.codec_name === 'gif' && +s.nb_read_frames > 10, 'bad gif'); return `${s.width}x${s.height} ${s.nb_read_frames} frames`;
});
await test('WebM transparent + PNG sequence', async () => {
  const [webm, dir] = await render(job('lower-third', 'horizontal', {}, { out: path.join(out, 'alpha'), formats: ['webm', 'png'], transparent: true, duration: 2 }));
  assert(probe(webm).tags?.alpha_mode === '1', 'webm has no alpha');
  assert(fs.readdirSync(dir).length === 60, 'expected 60 png frames');
});
for (const fps of [24, 60]) await test(`${fps} FPS`, async () => {
  const [f] = await render(job('motion-bg', 'square', {}, { out: path.join(out, 'fps' + fps), formats: ['mp4'], fps, duration: 1 }));
  const s = probe(f); assert(s.r_frame_rate === `${fps}/1` && +s.nb_read_frames === fps, s.r_frame_rate);
});
await test('CLI project: scenes + transitions + SVG + overlay', () => {
  const cli = path.join(ROOT, 'scripts/cli.js');
  const run = (...a) => execFileSync('node', [cli, ...a], { cwd: out, stdio: 'pipe' });
  fs.writeFileSync(path.join(out, 'p.json'), JSON.stringify({ size: '360x640', out: 'project', scenes: [
    { template: 'neon', duration: 2, params: {} }, { template: 'text-animation', duration: 2, transition: 'slide', params: {} }] }));
  run('project', 'render', 'p.json');
  assert(+probe(path.join(out, 'project.mp4')).nb_read_frames === 102, 'expected 2+2-0.6s = 102 frames');
  run('make', 'neon', '--format', 'svg', '--out', 'neon');
  assert(fs.readFileSync(path.join(out, 'neon.svg'), 'utf8').includes('<svg'), 'no svg');
  execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=640x360:rate=30', '-f', 'lavfi', '-i', 'sine', '-t', '2', '-shortest', '-pix_fmt', 'yuv420p', path.join(out, 'base.mp4')]);
  run('make', 'lower-third', '--size', '640x360', '--duration', '2', '--over', 'base.mp4', '--out', 'overlay');
  assert(+probe(path.join(out, 'overlay.mp4')).nb_read_frames > 50, 'overlay failed');
});
await test('all 15 effects draw in 3 sizes, deterministic', async () => {
  const br = await launchBrowser(); let n = 0;
  try {
    for (const t of await templates()) for (const o of ['horizontal', 'vertical', 'square']) {
      const [width, height] = SIZES[o].map(v => v / 4).map(v => v - v % 2);
      const { page, total, errors } = await openPage(br, { scenes: [{ template: t.id }], width, height });
      const shot = x => page.evaluate(([x]) => window.frame(x, 'image/png'), [x]);
      const mid = await shot(total * .65); await shot(total * .2);
      assert(mid === await shot(total * .65), `${t.id} ${o}: not deterministic`);
      assert(mid.length > 1500 && !errors.length, `${t.id} ${o}: ${errors[0] || 'empty frame'}`);
      await page.close(); n++;
    }
  } finally { await br.close(); }
  assert(n === 45, `only ${n}`); return `${n} combinations`;
});
console.log(failed ? `\n${failed} FAILED` : '\nALL TESTS PASSED');
process.exit(failed ? 1 : 0);
