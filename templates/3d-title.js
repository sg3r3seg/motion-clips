export default {
  name: '3D Animation', name_he: 'אנימציית תלת-ממד', duration: 5,
  defaults: { text: 'תלת ממד', sub: '3D MOTION', color: '#ffb300', color2: '#7b2ff7' },
  create(env, R) {
    const { ctx, W, H, D, params: p, logo } = env, T = R.THREE;
    const gl = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    gl.setSize(W, H, false);
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(40, W / H, .1, 100);
    const face = color => { // text (or logo) as a texture
      const c = R.canvas(2048, 640), g = c.getContext('2d');
      if (logo) { const k = 600 / Math.max(logo.width, logo.height); g.drawImage(logo, 1024 - logo.width * k / 2, 320 - logo.height * k / 2, logo.width * k, logo.height * k); g.globalCompositeOperation = 'source-in'; if (color !== '#fff') { g.fillStyle = color; g.fillRect(0, 0, 2048, 640); } else { g.globalCompositeOperation = 'source-over'; } }
      else R.text(g, p.text, 1024, 320, { size: 420, maxW: 1960, color });
      const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; return tex;
    };
    const group = new T.Group(), geo = new T.PlaneGeometry(9, 9 * 640 / 2048);
    const side = face(p.color), front = face('#fff');
    for (let i = 0; i < 26; i++) { // stacked layers = extrusion
      const mat = new T.MeshBasicMaterial({ map: i === 25 ? front : side, transparent: true, alphaTest: .4, side: T.DoubleSide });
      if (i < 25) mat.color.setScalar(.25 + .75 * i / 25);
      const m = new T.Mesh(geo, mat); m.position.z = i * .025; group.add(m);
    }
    scene.add(group);
    const rnd = R.rng(9), cubes = [], box = new T.BoxGeometry(.28, .28, .28);
    scene.add(new T.AmbientLight(0xffffff, 1.1));
    const sun = new T.DirectionalLight(0xffffff, 2.2); sun.position.set(3, 4, 6); scene.add(sun);
    for (let i = 0; i < 60; i++) {
      const m = new T.Mesh(box, new T.MeshStandardMaterial({ color: i % 2 ? p.color : p.color2, roughness: .35 }));
      m.position.set((rnd() - .5) * 18, (rnd() - .5) * 12, -rnd() * 9 - 1); m.userData.k = rnd() * 2 + .4; cubes.push(m); scene.add(m);
    }
    const dist = Math.max(10, 9.8 / (2 * Math.tan(cam.fov * Math.PI / 360) * cam.aspect));
    return { draw(t) {
      R.background(env, ['#1d1440', '#05030d']);
      const a = R.out3(R.prog(t, 0, 1.8)), out = R.prog(t, D - .6, .6);
      group.rotation.y = R.lerp(-2.2, 0, a) + Math.sin(t * 1.1) * .22 * a + out * 1.6;
      group.rotation.x = Math.sin(t * .8) * .08;
      group.scale.setScalar(R.lerp(.2, 1, a) * (1 - out));
      cubes.forEach(c => { c.rotation.set(t * c.userData.k, t * c.userData.k * .7, 0); });
      cam.position.set(0, 0, dist - t * .2); gl.render(scene, cam);
      ctx.drawImage(gl.domElement, 0, 0);
      ctx.globalAlpha = R.prog(t, 1.4, .6) * (1 - out);
      R.text(ctx, p.sub, W / 2, H / 2 + Math.min(W, H) * .24, { size: 60 * env.u, maxW: W * .8, color: p.color });
    } };
  },
};
