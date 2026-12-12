// Self-contained animated SVG (CSS animation, embedded Hebrew+Latin font).
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './render.js';

export const SVG_TEMPLATES = ['text-animation', 'neon', 'logo-reveal', 'lower-third'];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const font = sub => fs.readFileSync(path.join(ROOT, `node_modules/@fontsource/heebo/files/heebo-${sub}-900-normal.woff2`)).toString('base64');
const heb = s => /^[^A-Za-z]*[֐-׿]/.test(s);

export function makeSvg({ template, params = {}, width, height, duration = 4, transparent }) {
  if (!SVG_TEMPLATES.includes(template)) throw new Error(`SVG export supports only: ${SVG_TEMPLATES.join(', ')}. Use mp4/webm/gif/png for other templates.`);
  const text = params.text || 'מושן קליפס', sub = params.sub || '';
  const c1 = params.color || '#00e5ff', c2 = params.color2 || '#ff2bd6';
  const u = Math.min(width, height) / 1080, cx = width / 2, cy = height / 2;
  const size = Math.round(Math.min(170 * u, width * 1.5 / Math.max(4, [...text].length)));
  const T = (str, x, y, s, fill, cls, extra = '') => `<text class="${cls}" x="${x}" y="${y}" font-size="${s}" fill="${esc(fill)}" text-anchor="middle" dominant-baseline="middle" direction="${heb(str) ? 'rtl' : 'ltr'}" ${extra}>${esc(str)}</text>`;
  let body, css;
  if (template === 'text-animation') {
    css = `.a{animation:up ${duration}s infinite both}.b{animation:up ${duration}s .25s infinite both}@keyframes up{0%{opacity:0;transform:translateY(${80 * u}px)}20%,85%{opacity:1;transform:none}100%{opacity:0}}`;
    body = T(text, cx, cy, size, '#fff', 'a') + (sub ? T(sub, cx, cy + size, size * .4, c1, 'b') : '');
  } else if (template === 'neon') {
    css = `.a{filter:drop-shadow(0 0 ${8 * u}px ${c1}) drop-shadow(0 0 ${30 * u}px ${c1});animation:fl ${duration}s infinite both}@keyframes fl{0%,4%,9%{opacity:.1}6%,12%,100%{opacity:1}}`;
    body = T(text, cx, cy, size, '#fff', 'a', `stroke="${esc(c1)}" stroke-width="${3 * u}"`) + (sub ? T(sub, cx, cy + size, size * .4, c2, '') : '');
  } else if (template === 'logo-reveal') {
    const r = 250 * u, L = Math.ceil(2 * Math.PI * r);
    css = `.ring{stroke-dasharray:${L};animation:draw ${duration}s both}.a{animation:pop ${duration}s both;transform-origin:${cx}px ${cy}px}@keyframes draw{0%{stroke-dashoffset:${L}}35%,100%{stroke-dashoffset:0}}@keyframes pop{0%,20%{opacity:0;transform:scale(.4)}40%{opacity:1;transform:scale(1.08)}48%,100%{opacity:1;transform:scale(1)}}`;
    const mark = params.logo
      ? `<image class="a" href="${esc(params.logo)}" x="${cx - r * .7}" y="${cy - r * .7}" width="${r * 1.4}" height="${r * 1.4}"/>` + T(text, cx, cy + r + 90 * u, size * .6, '#fff', 'a')
      : T(text, cx, cy, Math.min(size, r * 2.6 / Math.max(4, [...text].length)), '#fff', 'a');
    body = `<circle class="ring" cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${esc(c1)}" stroke-width="${10 * u}"/>${mark}`;
  } else {
    const rtl = heb(text), w = Math.min(820 * u, width * .85), h = 190 * u, x = rtl ? width - w - 70 * u : 70 * u, y = height * .72, off = rtl ? width : -width;
    css = `.g{animation:in ${duration}s infinite both}@keyframes in{0%{transform:translateX(${off}px)}15%,85%{transform:none}100%{transform:translateX(${off}px)}}`;
    body = `<g class="g"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${18 * u}" fill="#101522" opacity=".92"/><rect x="${rtl ? x + w - 16 * u : x}" y="${y}" width="${16 * u}" height="${h}" fill="${esc(c1)}"/>${T(text, x + w / 2, y + h * .36, 66 * u, '#fff', '')}${T(sub, x + w / 2, y + h * .74, 40 * u, c1, '')}</g>`;
  }
  const faces = [['hebrew', 'U+0590-05FF,U+FB1D-FB4F'], ['latin', 'U+0000-00FF,U+2000-206F']].map(([s, r]) => `@font-face{font-family:H;font-weight:900;src:url(data:font/woff2;base64,${font(s)}) format("woff2");unicode-range:${r}}`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><style>${faces}text{font-family:H,sans-serif;font-weight:900}${esc(css).replace(/&quot;|&#39;/g, "'")}</style>${transparent ? '' : '<rect width="100%" height="100%" fill="#070a14"/>'}${body}</svg>\n`;
}
