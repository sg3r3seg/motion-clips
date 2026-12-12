import * as R from './runtime.js';

const FONTS = [['Heebo', 'heebo', [400, 700, 900]], ['Rubik', 'rubik', [400, 700, 900]], ['Secular One', 'secular-one', [400]]];
const RANGES = { hebrew: 'U+0590-05FF, U+200C-2010, U+20AA, U+25CC, U+FB1D-FB4F', latin: 'U+0000-00FF, U+2013-206F, U+2190-2193' };
const TRANSITION = 0.6;

async function loadFonts() {
  const jobs = [];
  for (const [family, pkg, weights] of FONTS)
    for (const w of weights)
      for (const [sub, range] of Object.entries(RANGES)) {
        const f = new FontFace(family, `url(/node_modules/@fontsource/${pkg}/files/${pkg}-${sub}-${w}-normal.woff2)`, { weight: String(w), unicodeRange: range });
        document.fonts.add(f); jobs.push(f.load());
      }
  await Promise.all(jobs);
}
const loadImage = src => new Promise((res, rej) => { if (!src) return res(null); const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('cannot load image')); i.src = src; });

async function makeScene(cfg, sc) {
  const mod = (await import(`/templates/${sc.template}.js`)).default;
  const c = R.canvas(cfg.width, cfg.height);
  const given = Object.fromEntries(Object.entries(sc.params || {}).filter(([, v]) => v !== undefined && v !== ''));
  const env = {
    ctx: c.getContext('2d'), W: cfg.width, H: cfg.height, u: Math.min(cfg.width, cfg.height) / 1080,
    D: sc.duration || mod.duration, params: { ...mod.defaults, ...given }, transparent: cfg.transparent,
    logo: await loadImage(given.logo), imageA: await loadImage(given.imageA), imageB: await loadImage(given.imageB),
  };
  const inst = await mod.create(env, R);
  return {
    canvas: c, D: env.D, transition: sc.transition || 'cut',
    draw(t) { const x = env.ctx; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.filter = 'none'; x.clearRect(0, 0, env.W, env.H); x.save(); inst.draw(t); x.restore(); },
  };
}

let scenes = [], main, mctx;
window.setup = async cfg => {
  await loadFonts();
  main = R.canvas(cfg.width, cfg.height); document.body.appendChild(main); mctx = main.getContext('2d');
  let end = 0;
  for (const [i, sc] of cfg.scenes.entries()) {
    const s = await makeScene(cfg, sc);
    const overlap = i && s.transition !== 'cut' ? Math.min(TRANSITION, s.D / 2, scenes[i - 1].D / 2) : 0;
    s.start = end - overlap; end = s.start + s.D; scenes.push(s);
  }
  return end; // total duration in seconds
};

window.frame = (t, mime) => {
  const W = main.width, H = main.height;
  mctx.clearRect(0, 0, W, H);
  const live = scenes.filter(s => t >= s.start && t < s.start + s.D);
  if (!live.length) live.push(scenes.at(-1));
  live.forEach(s => s.draw(t - s.start));
  if (live.length === 1) mctx.drawImage(live[0].canvas, 0, 0);
  else {
    const [a, b] = live.slice(-2), p = R.io3(R.clamp((t - b.start) / (a.start + a.D - b.start)));
    mctx.save();
    if (b.transition === 'slide') { mctx.drawImage(a.canvas, -p * W, 0); mctx.drawImage(b.canvas, (1 - p) * W, 0); }
    else if (b.transition === 'zoom') {
      mctx.translate(W / 2, H / 2); mctx.scale(1 + p, 1 + p); mctx.drawImage(a.canvas, -W / 2, -H / 2);
      mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.globalAlpha = p; mctx.drawImage(b.canvas, 0, 0);
    } else { // fade
      mctx.globalAlpha = 1 - p; mctx.drawImage(a.canvas, 0, 0);
      mctx.globalAlpha = p; mctx.globalCompositeOperation = 'lighter'; mctx.drawImage(b.canvas, 0, 0);
    }
    mctx.restore();
  }
  return main.toDataURL(mime, .93);
};
window.ready = true;
