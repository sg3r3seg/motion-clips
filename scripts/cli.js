#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { render, findFfmpeg, launchBrowser, ROOT, SIZES, FORMATS } from './lib/render.js';
import { makeSvg } from './lib/svg.js';

const HELP = `Motion Clips - סרטוני Motion Graphics בפקודה אחת

  motion-clips list                         רשימת האפקטים
  motion-clips make <אפקט> [אפשרויות]       יצירת סרטון
  motion-clips project new <file.json>      פרויקט לעריכה (כמה סצנות ומעברים)
  motion-clips project render <file.json>   רינדור פרויקט
  motion-clips doctor                       בדיקת התקנה

Options:
  --text "..."  --sub "..."   טקסט ראשי / משני        --logo file.png
  --image-a f --image-b f     תמונות למעברים          --color "#00e5ff" --color2 "#ff2bd6"
  --size horizontal|vertical|square|WxH               --fps 24|30|60
  --duration <sec>            --format mp4,gif,webm,png,svg
  --transparent               רקע שקוף (webm/png/gif)
  --style <name>              סגנון מעבר: whip|zoom|spin (טיקטוק), light-wipe|dip (קולנועי)
  --over video.mp4            הלבשה על סרטון קיים      --audio music.mp3
  --gif-width 720             --out output/name`;

export async function templates() {
  const dir = path.join(ROOT, 'templates');
  const list = [];
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js') && !f.startsWith('_')).sort())
    list.push({ id: f.slice(0, -3), ...(await import(pathToFileURL(path.join(dir, f)))).default });
  return list;
}

const dataUrl = file => {
  if (!file) return undefined;
  const ext = path.extname(file).slice(1).toLowerCase();
  const mime = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', svg: 'image/svg+xml', webp: 'image/webp', gif: 'image/gif' }[ext];
  if (!mime) throw new Error('image must be png/jpg/svg/webp/gif: ' + file);
  return `data:${mime};base64,${fs.readFileSync(file).toString('base64')}`;
};

function parseSize(s = 'horizontal') {
  if (SIZES[s]) return SIZES[s];
  const m = /^(\d+)x(\d+)$/.exec(s);
  if (!m) throw new Error('size: horizontal, vertical, square or WxH');
  return [+m[1], +m[2]];
}

const checkTemplate = async id => { const ids = (await templates()).map(t => t.id); if (!ids.includes(id)) throw new Error(`unknown effect "${id}". Available: ${ids.join(', ')}`); };

/** Shared by `make` and `project render`. base = folder for relative asset paths. */
async function produce(job, base = process.cwd()) {
  const abs = f => f && path.resolve(base, f);
  const scenes = [];
  for (const s of job.scenes) {
    await checkTemplate(s.template);
    const p = { ...s.params };
    for (const k of ['logo', 'imageA', 'imageB']) p[k] = dataUrl(abs(p[k]));
    scenes.push({ ...s, params: p });
  }
  const formats = job.formats || ['mp4'];
  const unknown = formats.filter(f => !FORMATS.includes(f));
  if (unknown.length) throw new Error(`unknown format: ${unknown.join(', ')}`);
  const written = [];
  const raster = formats.filter(f => f !== 'svg');
  if (formats.includes('svg')) {
    if (scenes.length > 1) throw new Error('SVG export is for a single scene');
    const svg = makeSvg({ ...scenes[0], width: job.width, height: job.height, transparent: job.transparent });
    fs.mkdirSync(path.dirname(job.out), { recursive: true });
    fs.writeFileSync(job.out + '.svg', svg);
    written.push(job.out + '.svg');
  }
  if (raster.length) written.push(...await render({ ...job, scenes, formats: raster, audio: abs(job.audio), over: abs(job.over) }, m => console.log(m)));
  return written;
}

async function main() {
  const str = { type: 'string' };
  const { values: o, positionals: [cmd, a, b] } = parseArgs({ allowPositionals: true, options: {
    text: str, sub: str, logo: str, 'image-a': str, 'image-b': str, color: str, color2: str, style: str, size: str, fps: str,
    duration: str, format: str, over: str, audio: str, out: str, 'gif-width': str, transparent: { type: 'boolean' }, help: { type: 'boolean' },
  } });
  if (o.help || !cmd) return console.log(HELP);

  if (cmd === 'list') {
    for (const t of await templates()) console.log(`${t.id.padEnd(22)} ${t.name_he}  (${t.name})  ${t.duration}s`);
  } else if (cmd === 'doctor') {
    console.log('Node', process.version);
    console.log('FFmpeg:', findFfmpeg());
    const br = await launchBrowser(); console.log('Browser:', br.version()); await br.close();
    console.log('OK');
  } else if (cmd === 'make') {
    if (!a) throw new Error('which effect? see: motion-clips list');
    const [width, height] = parseSize(o.size);
    const duration = o.duration ? Number(o.duration) : undefined;
    if (o.duration && !(duration > 0 && duration <= 120)) throw new Error('duration must be between 0 and 120 seconds');
    const out = path.resolve(o.out || path.join('output', `${a}-${width}x${height}-${Date.now()}`)).replace(/\.(mp4|gif|webm|svg)$/i, '');
    const files = await produce({
      scenes: [{ template: a, duration, params: { text: o.text, sub: o.sub, logo: o.logo, imageA: o['image-a'], imageB: o['image-b'], color: o.color, color2: o.color2, style: o.style } }],
      width, height, fps: Number(o.fps || 30), formats: (o.format || 'mp4').split(','), out,
      transparent: o.transparent, over: o.over, audio: o.audio, gifWidth: o['gif-width'] && Number(o['gif-width']),
    });
    console.log('✔', files.join('\n✔ '));
  } else if (cmd === 'project' && a === 'new' && b) {
    if (fs.existsSync(b)) throw new Error('file exists, not overwriting: ' + b);
    fs.copyFileSync(path.join(ROOT, 'examples/project.json'), b);
    console.log('✔ created', b, '- edit it, then: motion-clips project render', b);
  } else if (cmd === 'project' && a === 'render' && b) {
    const p = JSON.parse(fs.readFileSync(b, 'utf8'));
    const base = path.dirname(path.resolve(b));
    const [width, height] = parseSize(p.size);
    const files = await produce({ ...p, width, height, fps: p.fps || 30, out: path.resolve(base, p.out || 'output/project') }, base);
    console.log('✔', files.join('\n✔ '));
  } else console.log(HELP);
}

// realpath: npm link / Windows shims point here through a link
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)))
  main().catch(e => { console.error('✖', e.message); process.exit(1); });
