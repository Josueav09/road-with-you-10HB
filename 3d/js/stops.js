/* ==========================================================================
   Nuestra Ruta 3D — paradas
   Cada parada define: su escenario 3D (build), el guion que se reproduce al
   llegar (arrive), los botones de interacción (actions) y su ambientación.
   Coordenadas locales: el frente de cada edificio mira hacia +Z (hacia el camino).
   ========================================================================== */
(function () {
  const T = THREE;
  const R = window.Ruta;
  const C = R.C;
  const { box, cyl, sphere, cone, at, ico, torus, capsule, sign, heart, prism } = R;
  const PI = Math.PI;

  const clickable = (obj, fn) => ((obj.userData.click = fn), obj);
  const noPick = (obj) => (obj.traverse((o) => (o.raycast = () => { })), obj);

  // ------------------------------------------------------------------ props
  function star(size, color, o) {
    const g = R.geo('star' + size, () => {
      const s = new T.Shape();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? size * 0.45 : size;
        const a = (i / 10) * PI * 2 + PI / 2;
        if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      const e = new T.ExtrudeGeometry(s, { depth: size * 0.3, bevelEnabled: true, bevelThickness: size * 0.08, bevelSize: size * 0.08, bevelSegments: 2 });
      e.center();
      return e;
    });
    return R.mesh(g, R.mat(color, o));
  }

  let stripeTex = null;
  function stripeMat() {
    if (!stripeTex) {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 8;
      const g = c.getContext('2d');
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 ? '#FFFFFF' : '#F28C9E';
        g.fillRect(i * 16, 0, 16, 8);
      }
      stripeTex = new T.CanvasTexture(c);
      stripeTex.colorSpace = T.SRGBColorSpace;
    }
    const m = R.mat('#FFFFFF', { unique: true });
    m.map = stripeTex;
    return m;
  }

  function bench(parent, x, z, ry = 0, color = C.wood) {
    const g = at(parent, new T.Group(), x, 0, z, 0, ry, 0);
    at(g, box(2.2, 0.12, 0.6, color, { r: 0.04 }), 0, 0.46, 0);
    at(g, box(2.2, 0.45, 0.1, color, { r: 0.04 }), 0, 0.84, -0.28, -0.12);
    for (const sx of [-0.95, 0.95]) for (const sz of [-0.22, 0.22]) at(g, box(0.1, 0.42, 0.1, C.woodDark), sx, 0.21, sz);
    return g;
  }

  function lamp(parent, x, z) {
    const g = at(parent, new T.Group(), x, 0, z);
    at(g, cyl(0.07, 0.1, 2.4, '#8C7A8F', 10), 0, 1.2, 0);
    at(g, sphere(0.22, R.mat('#FFF1C9', { glow: [0.15, 1.2] })), 0, 2.55, 0);
    at(g, cone(0.27, 0.22, '#8C7A8F', 10), 0, 2.82, 0);
    return g;
  }

  function puffTree(parent, x, z, s = 1, pal = ['#F9C6D6', '#F6B3C8', '#FBD5E1']) {
    const g = at(parent, new T.Group(), x, 0, z, 0, 0, 0, s);
    at(g, cyl(0.14, 0.2, 1.4, '#B48A6E', 8), 0, 0.7, 0);
    at(g, ico(1, pal[0]), 0, 1.95, 0);
    at(g, ico(0.65, pal[1]), 0.62, 1.5, 0.2);
    at(g, ico(0.7, pal[2]), -0.56, 1.55, -0.1);
    return g;
  }

  function balloon(color, len = 1.6) {
    const g = new T.Group();
    const b = at(g, sphere(0.3, color, { seg: 20 }), 0, len, 0);
    b.scale.set(1, 1.18, 1);
    at(g, cone(0.06, 0.1, color, 8), 0, len - 0.37, 0, PI);
    at(g, cyl(0.008, 0.008, len - 0.3, '#9C8C96', 4, { shadow: false }), 0, (len - 0.3) / 2, 0);
    return g;
  }

  function gift(color, ribbon, s = 0.45) {
    const g = new T.Group();
    at(g, box(s, s * 0.8, s, color, { r: 0.03 }), 0, s * 0.4, 0);
    at(g, box(s * 0.18, s * 0.81, s * 1.02, ribbon), 0, s * 0.4, 0);
    at(g, box(s * 1.02, s * 0.81, s * 0.18, ribbon), 0, s * 0.4, 0);
    const lid = at(g, new T.Group(), 0, s * 0.8, 0);
    at(lid, box(s * 1.08, s * 0.18, s * 1.08, color, { r: 0.03 }), 0, s * 0.09, 0);
    at(lid, torus(s * 0.14, s * 0.05, ribbon), -s * 0.13, s * 0.28, 0, 0, 0, 0.6);
    at(lid, torus(s * 0.14, s * 0.05, ribbon), s * 0.13, s * 0.28, 0, 0, 0, -0.6);
    g.userData.lid = lid;
    return g;
  }

  // Objetos que los personajes sostienen (inclinados para verse derechos en la mano)
  function held(build) {
    const g = new T.Group();
    const inner = at(g, new T.Group(), 0, 0, 0.04, 0.9);
    build(inner);
    return g;
  }
  const iceCreamItem = (color) =>
    held((g) => {
      at(g, cone(0.08, 0.26, '#E8B57A', 12), 0, 0.02, 0, PI);
      at(g, sphere(0.1, color), 0, 0.18, 0);
      at(g, sphere(0.07, '#FFF6EA'), 0, 0.28, 0);
      at(g, sphere(0.025, '#E2667C', { seg: 8 }), 0, 0.36, 0);
    });
  const chocolateItem = () =>
    held((g) => {
      at(g, cyl(0.15, 0.12, 0.14, '#F7A8C0', 16), 0, 0.02, 0);
      for (let i = 0; i < 5; i++) at(g, sphere(0.055, i % 2 ? '#7A4A3A' : '#9C5F45', { seg: 8 }), Math.cos(i * 1.26) * 0.07, 0.12, Math.sin(i * 1.26) * 0.07);
      at(g, heart(0.1, '#E2667C', 0.04), 0, 0.2, 0);
    });
  const ticketsItem = () =>
    held((g) => {
      at(g, box(0.3, 0.02, 0.15, '#F7A8C0'), 0, 0.05, 0, 0, 0.2);
      at(g, box(0.3, 0.02, 0.15, '#FFE7A3'), 0.02, 0.08, 0.02, 0, -0.15);
    });
  const roseItem = () =>
    held((g) => {
      at(g, cyl(0.012, 0.012, 0.36, '#7AA68A', 6), 0, 0.1, 0);
      at(g, sphere(0.07, '#EE6F8F'), 0, 0.3, 0);
    });

  function ballerina() {
    const g = new T.Group();
    const skin = '#F8DCC8';
    for (const sx of [-1, 1]) at(g, capsule(0.035, 0.36, skin), 0.05 * sx, 0.23, 0);
    at(g, cyl(0.12, 0.44, 0.07, '#FFD1DF', 24), 0, 0.46, 0);
    at(g, cyl(0.1, 0.36, 0.06, '#FFE4EC', 24), 0, 0.52, 0);
    at(g, cyl(0.085, 0.11, 0.28, '#F6A4BC', 14), 0, 0.68, 0);
    at(g, sphere(0.13, skin), 0, 0.95, 0);
    at(g, R.mesh(R.geo('balHair', () => new T.SphereGeometry(0.138, 16, 10, 0, PI * 2, 0, PI * 0.52)), R.mat('#6B4636')), 0, 0.96, -0.01, -0.3);
    at(g, sphere(0.07, '#6B4636'), 0, 1.09, -0.07);
    at(g, torus(0.07, 0.012, C.gold), 0, 1.07, 0.02, PI / 2 - 0.4);
    const arms = [];
    for (const sx of [-1, 1]) {
      const a = at(g, new T.Group(), 0.1 * sx, 0.79, 0, 0, 0, 2.4 * sx);
      at(a, capsule(0.025, 0.3, skin), 0, -0.17, 0);
      arms.push(a);
    }
    g.userData.arms = arms;
    return g;
  }

  function nutcracker() {
    const g = new T.Group();
    for (const sx of [-1, 1]) {
      at(g, cyl(0.07, 0.08, 0.22, '#3E3A4F', 10), 0.08 * sx, 0.11, 0);
      at(g, cyl(0.065, 0.07, 0.28, '#FFFFFF', 10), 0.08 * sx, 0.36, 0);
      const ep = at(g, sphere(0.07, C.gold), 0.19 * sx, 0.9, 0);
      ep.scale.set(1, 0.5, 1);
    }
    at(g, cyl(0.17, 0.19, 0.42, '#E2667C', 16), 0, 0.71, 0);
    at(g, cyl(0.195, 0.195, 0.05, '#3E3A4F', 16), 0, 0.55, 0);
    for (let i = 0; i < 3; i++) at(g, sphere(0.022, C.gold, { seg: 8 }), 0, 0.64 + i * 0.08, 0.175);
    at(g, capsule(0.05, 0.3, '#E2667C'), 0.22, 0.72, 0);
    const arm = at(g, new T.Group(), -0.22, 0.88, 0);
    at(arm, capsule(0.05, 0.3, '#E2667C'), 0, -0.17, 0);
    at(g, cyl(0.14, 0.14, 0.26, '#F7D9C4', 16), 0, 1.06, 0);
    for (const sx of [-1, 1]) at(g, sphere(0.022, '#2E2A35', { seg: 8 }), 0.05 * sx, 1.12, 0.13);
    at(g, sphere(0.03, '#F2B0A0', { seg: 8 }), 0, 1.07, 0.15);
    const beard = at(g, sphere(0.13, '#FFFFFF'), 0, 0.98, 0.07);
    beard.scale.set(1, 0.6, 0.6);
    at(g, cyl(0.15, 0.14, 0.34, '#3E4466', 16), 0, 1.36, 0);
    at(g, cyl(0.152, 0.152, 0.045, C.gold, 16), 0, 1.22, 0);
    at(g, sphere(0.06, '#F7A8C0'), 0, 1.57, 0);
    g.userData.arm = arm;
    return g;
  }

  function xmasTree(parent, x, z, s = 1) {
    const g = at(parent, new T.Group(), x, 0, z, 0, 0, 0, s);
    at(g, cyl(0.18, 0.22, 0.6, '#B48A6E', 8), 0, 0.3, 0);
    const tiers = [[1.35, 1.6, 1.25], [1.05, 1.35, 2.15], [0.72, 1.1, 2.95]];
    tiers.forEach(([r, h, y]) => at(g, cone(r, h, '#9DD3B5', 12), 0, y, 0));
    const rnd = R.rng(11);
    const orns = [];
    for (let i = 0; i < 16; i++) {
      const [r, h, y] = tiers[i % 3];
      const f = 0.12 + rnd() * 0.6;
      const a = rnd() * PI * 2;
      const rad = r * (1 - f) + 0.04;
      const col = R.PASTELS[i % R.PASTELS.length];
      orns.push(at(g, sphere(0.09, R.mat(col, { glow: [0.25, 0.9] }), { seg: 10 }), Math.sin(a) * rad, y - h / 2 + f * h, Math.cos(a) * rad));
    }
    const st = at(g, star(0.32, '#FFE08A', { glow: [0.3, 1] }), 0, 3.75, 0);
    at(g, gift('#CDBDF2', '#F7A8C0', 0.5), 0.95, 0, 0.6, 0, 0.4);
    at(g, gift('#BFE6CF', '#FFE7A3', 0.4), -0.85, 0, 0.75, 0, -0.3);
    g.userData = { star: st, orns };
    return g;
  }

  function duck() {
    const g = new T.Group();
    const b = at(g, sphere(0.2, '#FFE7A3'), 0, 0.1, 0);
    b.scale.set(1.3, 0.8, 1);
    at(g, sphere(0.12, '#FFE7A3'), 0.2, 0.28, 0);
    at(g, cone(0.045, 0.12, '#F6A05A', 8), 0.34, 0.27, 0, 0, 0, -PI / 2);
    for (const sz of [-1, 1]) at(g, sphere(0.018, '#2E2A35', { seg: 6 }), 0.27, 0.32, 0.07 * sz);
    at(g, cone(0.07, 0.14, '#FFE7A3', 8), -0.28, 0.18, 0, 0, 0, 0.9);
    return g;
  }

  function seat(parent, x, z) {
    const g = at(parent, new T.Group(), x, 0, z);
    at(g, box(0.8, 0.42, 0.72, '#E9879F', { r: 0.1 }), 0, 0.21, 0);
    at(g, box(0.8, 0.8, 0.16, '#E9879F', { r: 0.07 }), 0, 0.62, 0.32);
    for (const sx of [-1, 1]) at(g, box(0.1, 0.22, 0.6, '#D06C88', { r: 0.04 }), 0.44 * sx, 0.52, 0.04);
    return g;
  }

  // ------------------------------------------------------------ acciones comunes
  async function hug(c, ms = 2200) {
    c.faceEach();
    await c.wait(350);
    c.act(c.A, 'hug', ms / 1000);
    c.act(c.J, 'hug', ms / 1000);
    c.fx.hearts(c.mid(2.1), 9);
    c.audio.hearts();
    await c.wait(ms);
  }

  async function crownOn(c) {
    if (c.A.crown.visible) {
      c.fx.sparkles(c.head(c.A, 0.4), 16);
      c.act(c.A, 'laugh', 1.2);
      return;
    }
    c.state.crown = true;
    R.popIn(c.A.crown, 0.7);
    c.fx.sparkles(c.head(c.A, 0.4), 22);
    c.audio.chime();
    c.act(c.A, 'laugh', 1.4);
  }

  // ================================================================== PARADAS
  const STOPS = [];

  // ---------------------------------------------------------------- 0. Inicio
  STOPS.push({
    id: 'inicio', chip: 'Inicio', date: 'DIC 2026', emoji: '🏡', tier: 'start',
    title: 'Aquí empieza nuestra ruta', tag: 'Punto de partida',
    desc: 'Anita y Josué salen juntos de casa. Diciembre viene lleno de planes bonitos… ¡vamos por ellos!',
    row: 0, x: -15, zOff: -7, fp: [8, 6, 0], zone: [6, 4.5, '#FFF3D9'], theme: 'morning', labelY: 4.6,
    cam: { t: [0, 1.2, 6.6], o: [0, 4.6, 11] },
    build(g, P) {
      at(g, box(3.4, 2.2, 2.8, '#FFF1E0', { r: 0.1 }), 0, 1.1, 0);
      at(g, prism(3.9, 1.5, 3.4, '#F4A7B9'), 0, 2.2, 0);
      at(g, box(0.42, 0.9, 0.42, '#E89A8A', { r: 0.04 }), 1.0, 3.05, -0.55);
      at(g, box(0.75, 1.15, 0.1, '#D8A47F', { r: 0.04 }), 0, 0.58, 1.42);
      at(g, sphere(0.05, C.gold), 0.25, 0.6, 1.49);
      const win = R.mat('#CDE8F7', { emissive: '#FFD98A', glow: [0, 0.8] });
      for (const sx of [-1, 1]) {
        at(g, box(0.72, 0.64, 0.08, win, { r: 0.03 }), sx * 1.08, 1.32, 1.41);
        at(g, box(0.06, 0.64, 0.1, '#FFFFFF'), sx * 1.08, 1.32, 1.44);
        at(g, box(0.72, 0.06, 0.1, '#FFFFFF'), sx * 1.08, 1.32, 1.44);
        at(g, box(0.82, 0.15, 0.22, '#C99A7B', { r: 0.03 }), sx * 1.08, 0.93, 1.5);
        for (let k = 0; k < 4; k++) at(g, sphere(0.07, ['#F7A8C0', '#FFE7A3', '#CDBDF2', '#FFFFFF'][k], { seg: 8 }), sx * 1.08 - 0.27 + k * 0.18, 1.06, 1.52);
      }
      for (let k = 0; k < 4; k++) {
        const st = at(g, cyl(0.32, 0.34, 0.06, '#E8DCD0', 14), (k % 2 ? 0.15 : -0.15), 0.03, 2.0 + k * 1.05);
        st.scale.z = 0.8;
      }
      // Buzón con corazón
      at(g, box(0.1, 0.9, 0.1, C.wood), 2.5, 0.45, 2.7);
      at(g, box(0.45, 0.36, 0.62, '#F7A8C0', { r: 0.1 }), 2.5, 1.0, 2.7);
      at(g, heart(0.18, '#FFFFFF', 0.2), 2.5, 1.02, 3.03);
      // Cartel de inicio
      at(g, box(0.12, 1.4, 0.12, C.woodDark), -2.9, 0.7, 3.4);
      at(g, box(1.9, 0.75, 0.1, C.wood, { r: 0.05 }), -2.9, 1.45, 3.4);
      at(g, sign([{ t: '¡Nuestra Ruta! ♥', s: 46, w: 700, c: '#C9587A' }, { t: 'Diciembre 2026', s: 30, c: '#6A5A8E' }], 1.8, 0.66, { bg: '#FFF6EA', radius: 18, ppu: 200 }), -2.9, 1.45, 3.46);
      puffTree(g, -3.8, -1.2, 0.95, ['#A8DDB5', '#B9E4C5', '#9FD6B0']);
      puffTree(g, 3.5, -1.5, 1);
      P.smokeT = 0;
      P.update = (dt, t, env, st) => {
        P.smokeT += dt;
        if (P.smokeT > 0.7) {
          P.smokeT = 0;
          env.fx.smoke(st.W(1.0, 3.55, -0.55), 1, { size: 0.16, rise: 0.7 });
        }
      };
    },
    async arrive(c) {
      await c.goBoth([-0.6, 5.9], [0.6, 5.9]);
      c.faceCam();
      await c.wait(300);
      c.say(c.J, 'Anita, este diciembre lo planeé pensando en ti ✨ ¿Vamos?', 2800);
      c.act(c.J, 'wave', 1.6);
      await c.wait(2600);
      c.say(c.A, '¡Contigo, a donde sea! 💕', 2400);
      c.act(c.A, 'jump', 1.1);
      c.fx.hearts(c.mid(2.2), 6);
      c.audio.hearts();
      await c.wait(1800);
    },
    actions: [
      { icon: '👋', label: 'Saludar', run: async (c) => { c.faceCam(); c.act(c.A, 'wave', 1.6); c.act(c.J, 'wave', 1.6); c.audio.chime(); } },
      { icon: '🤗', label: 'Abrazo', run: (c) => hug(c) },
      {
        icon: '🌹', label: 'Una flor para ella', run: async (c) => {
          c.faceEach();
          c.J.hold(roseItem());
          c.act(c.J, 'give', 1.4);
          c.say(c.J, 'Una flor para empezar bonito el camino 🌹', 1800);
          await c.wait(1300);
          c.J.drop('R');
          c.A.hold(roseItem(), 'L');
          c.act(c.A, 'laugh', 1.2);
          c.fx.hearts(c.head(c.A, 0.3), 5);
          c.audio.hearts();
        }
      }
    ]
  });

  // ---------------------------------------------------------------- 1. 09/12 previa (rinconcito privado)
  async function enterCabin(c) {
    const P = c.P;
    if (P.state !== 'out') return;
    P.state = 'busy';
    await c.goBoth([-0.35, 1.9], [0.35, 1.9]);
    c.face(c.A, PI);
    c.face(c.J, PI);
    c.act(c.J, 'point', 0.9);
    c.audio.pop();
    await R.tween(0.7, (k) => (P.door.rotation.y = -1.7 * k), R.ease.out);
    await c.goBoth([-0.2, 0.7], [0.2, 0.7]);
    await c.goBoth([-0.2, -0.6], [0.2, -0.6]);
    c.A.root.visible = c.J.root.visible = false;
    await R.tween(0.6, (k) => (P.door.rotation.y = -1.7 * (1 - k)), R.ease.inOut);
    c.audio.pop();
    R.popIn(P.dnd, 0.6);
    c.theme('sunset');
    P.lampTarget = 0.2;
    P.curtTarget = 1;
    P.inside = 6;
    P.state = 'in';
  }

  async function exitCabin(c) {
    const P = c.P;
    if (P.state !== 'in') return;
    P.state = 'busy';
    P.inside = 0;
    R.popIn(P.clock, 0.5);
    c.audio.chime();
    await c.wait(1600);
    P.clock.visible = false;
    c.theme('afternoon');
    P.lampTarget = 1;
    P.curtTarget = 0;
    await R.tween(0.4, (k) => P.dnd.scale.setScalar(Math.max(0.0001, 1 - k)));
    P.dnd.visible = false;
    await R.tween(0.7, (k) => (P.door.rotation.y = -1.7 * k), R.ease.out);
    c.A.root.visible = c.J.root.visible = true;
    await c.goBoth([-0.2, 0.9], [0.2, 0.9]);
    await c.goBoth([-0.3, 2.3], [0.3, 2.3]);
    R.tween(0.6, (k) => (P.door.rotation.y = -1.7 * (1 - k)));
    c.faceCam();
    c.fx.hearts(c.mid(2.1), 10);
    c.audio.hearts();
    P.state = 'out';
  }

  STOPS.push({
    id: 'previa', chip: 'Antes 😉', date: '09 DIC', emoji: '🙈', tier: 'flex',
    title: 'Un ratito solo para los dos', tag: 'Plan flexible · si te dan permiso de salir temprano 😉',
    desc: '',
    row: 0, x: 9, zOff: -6.5, fp: [12, 6, -0.4], zone: [7, 4.2, '#FDE6EE'], theme: 'afternoon', labelY: 5.6,
    cam: { t: [0, 2.0, 0.8], o: [0.8, 5.4, 12] },
    build(g, P) {
      // Cabañita acogedora
      at(g, box(4.2, 2.6, 3.4, '#FBE3D6', { r: 0.12 }), 0, 1.3, -0.6);
      at(g, prism(4.8, 1.7, 4.0, '#C98BA6'), 0, 2.6, -0.6);
      at(g, box(0.5, 1.0, 0.5, '#E8A68F', { r: 0.05 }), 1.3, 3.5, -1.2);
      P.chimney = new T.Vector3(1.3, 4.1, -1.2);
      // Marco de la puerta, interior cálido y puerta con bisagra
      at(g, box(1.1, 1.8, 0.1, '#B07A8C', { r: 0.03 }), 0, 0.9, 1.08);
      at(g, box(0.9, 1.6, 0.04, R.mat('#FFB98A', { emissive: '#FFB98A', ei: 0.9 })), 0, 0.8, 1.12);
      P.door = at(g, new T.Group(), -0.45, 0.8, 1.16);
      at(P.door, box(0.9, 1.6, 0.08, '#D98C9E', { r: 0.03 }), 0.45, 0, 0);
      at(P.door, sphere(0.05, C.gold), 0.78, 0, 0.06);
      at(P.door, heart(0.22, '#FFFFFF', 0.2), 0.45, 0.45, 0.06);
      // Cartel "No molestar" colgado de la puerta
      P.dnd = at(P.door, new T.Group(), 0.45, -0.05, 0.08);
      at(P.dnd, cyl(0.006, 0.006, 0.36, '#5B4A44', 4), -0.16, 0.3, 0, 0, 0, 0.7);
      at(P.dnd, cyl(0.006, 0.006, 0.36, '#5B4A44', 4), 0.16, 0.3, 0, 0, 0, -0.7);
      at(P.dnd, sign([{ t: 'No molestar 🔒', s: 30, w: 700, c: '#C9587A' }, { t: 'ocupados 💕', s: 26, w: 600 }], 1.1, 0.5, { bg: '#FFF6EA', border: '#E58CA4', borderW: 6, radius: 14, ppu: 240 }), 0, -0.03, 0.01);
      P.dnd.visible = false;
      // Ventanas con luz que se puede bajar y cortinas que se cierran
      P.lampMat = R.mat('#FFE2C4', { emissive: '#FFC08A', ei: 1, unique: true });
      P.curtains = [];
      for (const sx of [-1, 1]) {
        const wx = sx * 1.35;
        at(g, box(0.9, 0.8, 0.06, P.lampMat, { r: 0.03 }), wx, 1.5, 1.12);
        at(g, box(1.0, 0.1, 0.14, '#FFFFFF'), wx, 1.06, 1.16);
        for (const side of [-1, 1]) {
          const cg = at(g, new T.Group(), wx + side * 0.45, 1.5, 1.17);
          at(cg, box(0.45, 0.8, 0.04, '#F49CB2', { r: 0.02 }), -side * 0.225, 0, 0);
          cg.scale.x = 0.25;
          P.curtains.push(cg);
        }
      }
      // Guirnalda de lucecitas en el alero
      P.bulbs = [];
      for (let i = 0; i <= 12; i++) {
        const k = i / 12;
        const m = at(g, sphere(0.07, R.mat(R.PASTELS[i % 6], { glow: [0.5, 1.3] }), { seg: 8, shadow: false }), -2.3 + 4.6 * k, 2.55 - Math.sin(k * PI) * 0.25, 1.4);
        P.bulbs.push(m);
      }
      // Reloj de arena "un ratito después…"
      P.clock = at(g, sign([{ t: '⏳ un ratito después…', s: 44, w: 700, c: '#6A5A8E' }], 2.4, 0.5, { bg: '#FFF6EA', radius: 22, ppu: 200 }), 0, 4.9, 0.6);
      P.clock.visible = false;
      // Caminito de piedras, macetas y árboles
      for (let k = 0; k < 3; k++) at(g, cyl(0.3, 0.32, 0.05, '#E8DCD0', 14), k % 2 ? 0.12 : -0.12, 0.03, 2.2 + k * 0.95);
      for (const sx of [-1, 1]) {
        at(g, cyl(0.24, 0.2, 0.36, '#E8A68F', 12), sx * 0.95, 0.18, 1.55);
        at(g, ico(0.3, '#F9C6D6'), sx * 0.95, 0.5, 1.55);
      }
      puffTree(g, -4.4, -1.2, 1.1);
      puffTree(g, 4.4, -1.4, 1.0);
      lamp(g, 3.2, 1.8);
      const aframe = at(g, new T.Group(), -2.9, 0, 3.0, 0, 0.25);
      at(aframe, box(1.15, 1.25, 0.06, C.wood, { r: 0.03 }), 0, 0.62, 0.12, -0.2);
      at(aframe, box(1.15, 1.25, 0.06, C.wood, { r: 0.03 }), 0, 0.62, -0.12, 0.2);
      at(aframe, sign([{ t: 'Solo para', s: 40, w: 700 }, { t: 'los dos 😉', s: 40, w: 700, c: '#C9587A' }], 1.0, 0.9, { bg: '#FFF6EA', radius: 14, ppu: 200 }), 0, 0.68, 0.24, -0.2);
      P.state = 'out';
      P.lampK = 1;
      P.lampTarget = 1;
      P.curtK = 0;
      P.curtTarget = 0;
      P.inside = 0;
      P.update = (dt, t, env, st) => {
        P.lampK += (P.lampTarget - P.lampK) * Math.min(1, dt * 2);
        P.lampMat.emissiveIntensity = 0.15 + P.lampK * 0.9;
        P.curtK += (P.curtTarget - P.curtK) * Math.min(1, dt * 2.5);
        P.curtains.forEach((cg) => (cg.scale.x = 0.25 + 0.75 * P.curtK));
        P.bulbs.forEach((b, i) => b.scale.setScalar(0.85 + 0.3 * Math.max(0, Math.sin(t * 2.5 + i))));
        if (P.clock.visible) P.clock.rotation.z = Math.sin(t * 6) * 0.06;
        if (P.inside > 0) {
          P.inside -= dt;
          if (Math.random() < dt * 3) env.fx.hearts(st.W(P.chimney.x, P.chimney.y, P.chimney.z), 1, { size: 0.26 });
          if (Math.random() < dt * 2) env.fx.hearts(st.W(Math.random() < 0.5 ? -1.35 : 1.35, 1.8, 1.3), 1, { size: 0.18 });
        } else if (Math.random() < dt * 1.2) {
          env.fx.smoke(st.W(P.chimney.x, P.chimney.y, P.chimney.z), 1, { size: 0.12, rise: 0.6 });
        }
      };
      clickable(P.door, (c) => (P.state === 'in' ? exitCabin(c) : enterCabin(c)));
    },
    reset(P) {
      P.state = 'out';
      P.inside = 0;
      P.door.rotation.y = 0;
      P.dnd.visible = false;
      P.clock.visible = false;
      P.lampTarget = 1;
      P.curtTarget = 0;
    },
    async arrive(c) {
      await c.goBoth([-0.6, 2.6], [0.6, 2.6]);
      c.faceEach();
      c.say(c.J, 'Si te dan permiso… te tengo para mí solito un rato 😏', 2800);
      c.act(c.J, 'wave', 1.2);
      await c.wait(2600);
      c.say(c.A, 'Entonces apúrate, que el ballet no espera 🙈', 2600);
      c.act(c.A, 'laugh', 1.4);
      await c.wait(2300);
      await enterCabin(c);
      await c.wait(4500);
      await exitCabin(c);
      c.say(c.A, 'Ahora sí… ¡vamos al ballet! 🩰', 2400);
      c.act(c.A, 'jump', 1);
      await c.wait(2000);
      c.say(c.J, 'Mejor previa, imposible 😌', 2400);
      c.A.leanTo(c.J.root.position);
      c.act(c.A, 'lean', 2.4);
      await c.wait(2200);
    },
    actions: [
      { icon: '🔒', label: 'Entrar y cerrar la puerta', run: (c) => enterCabin(c) },
      {
        icon: '💡', label: 'Bajar / subir las luces', run: async (c) => {
          c.P.lampTarget = c.P.lampTarget > 0.5 ? 0.2 : 1;
          c.P.curtTarget = c.P.lampTarget < 0.5 ? 1 : 0;
          c.theme(c.P.lampTarget < 0.5 ? 'sunset' : 'afternoon');
          c.audio.chime();
        }
      },
      {
        icon: '💞', label: 'Un ratito más', run: async (c) => {
          const P = c.P;
          P.inside = Math.max(P.inside, 0) + 4;
          for (let i = 0; i < 3; i++) c.fx.hearts(c.W(P.chimney.x, P.chimney.y, P.chimney.z), 3, { size: 0.26, spread: 0.8 });
          c.audio.hearts();
        }
      },
      {
        icon: '🩰', label: 'Salir rumbo al ballet', run: async (c) => {
          await exitCabin(c);
          c.say(c.A, 'Ahora sí… ¡vamos al ballet! 🩰', 2000);
          await c.wait(1600);
          c.ui.goTo(2);
        }
      }
    ]
  });

  // ---------------------------------------------------------------- 2. 09/12 Ballet
  STOPS.push({
    id: 'ballet', chip: 'Cascanueces', date: '09 DIC', emoji: '🩰', tier: 'high',
    title: 'Ballet · El Cascanueces', tag: 'Fecha especial ★',
    desc: 'Nuestra noche de ballet: Uno de los eventos más importantes para nosotros, una tradicion que me da gusto compartir contigo esta navidad.',
    row: 1, x: 0, zOff: -9, fp: [17, 11, -1], zone: [9.5, 6.5, '#EEE6FB'], theme: 'evening', labelY: 11.4,
    cam: { t: [0, 2.9, 2.2], o: [2.6, 4.4, 14] },
    build(g, P) {
      at(g, box(14, 0.35, 10.2, '#F3E6D8', { r: 0.08 }), 0, 0.175, -1.0);
      at(g, box(13, 0.35, 9.4, '#F8EDE2', { r: 0.08 }), 0, 0.525, -1.2);
      at(g, box(2.6, 0.04, 2.2, '#E9879F'), 0, 0.02, 5.1);
      // Sala principal (detrás del escenario)
      at(g, box(12.4, 6, 3.7, '#E7DDF8', { r: 0.2 }), 0, 3.7, -4.05);
      at(g, R.mesh(R.geo('dome', () => new T.SphereGeometry(2.3, 28, 14, 0, PI * 2, 0, PI / 2)), R.mat('#F6B6C8')), 0, 6.7, -4.05);
      at(g, cone(0.16, 1.3, C.gold, 10), 0, 9.6, -4.05);
      P.star = at(g, star(0.45, '#FFE08A', { glow: [0.3, 1] }), 0, 10.6, -4.05);
      // Marco del escenario (laterales + techo que cierran la caja escénica)
      for (const sx of [-1, 1]) {
        at(g, box(1.6, 5.2, 3.7, '#FFF4E6', { r: 0.1 }), sx * 4.9, 3.3, -0.35);
        at(g, cyl(0.24, 0.26, 5.0, '#FFFFFF', 16), sx * 5.35, 3.2, 1.65);
        at(g, box(0.7, 0.2, 0.7, C.gold), sx * 5.35, 5.78, 1.65);
        at(g, box(0.7, 0.2, 0.7, C.gold), sx * 5.35, 0.8, 1.65);
      }
      at(g, box(11.4, 1.3, 3.7, '#FFF4E6', { r: 0.1 }), 0, 6.4, -0.35);
      at(g, box(11.6, 0.12, 1.36, C.gold), 0, 5.78, 0.9);
      at(g, sign([{ t: 'El Cascanueces', s: 112, w: 700, c: '#C9587A' }, { t: 'Ballet · 09 de diciembre', s: 52, c: '#56608F' }], 7.2, 1.15, { bg: '#FFF6EA', border: C.gold, borderW: 10, radius: 40, ppu: 200 }), 0, 6.4, 1.57);
      P.bulbs = [];
      const bulbMat = R.mat('#FFE9A8', { glow: [0.5, 1.4] });
      for (let i = 0; i < 15; i++) P.bulbs.push(at(g, sphere(0.1, bulbMat, { seg: 10 }), -5.3 + i * (10.6 / 14), 7.15, 1.2));
      // Escenario
      at(g, box(8.2, 0.6, 3.6, '#E8C39E', { r: 0.05 }), 0, 1.0, -0.4);
      for (let i = 0; i < 7; i++) at(g, sphere(0.08, bulbMat, { seg: 10 }), -3 + i, 1.37, 1.25);
      at(g, box(8.2, 4.4, 0.15, '#56608F'), 0, 3.5, -2.1);
      at(g, R.mesh(R.geo('moonDisc', () => new T.CircleGeometry(0.55, 28)), R.basic('#FFF3C4')), 2.6, 4.7, -2.0);
      const srnd = R.rng(3);
      for (let i = 0; i < 12; i++) at(g, sphere(0.04, R.basic('#FFFFFF'), { seg: 6 }), -3.8 + srnd() * 7.6, 2.6 + srnd() * 2.9, -2.0);
      for (const [x, s] of [[-3.2, 1], [-2.4, 0.75], [3.3, 0.9]]) at(g, cone(0.55, 1.5, '#DDE7F7', 8), x, 1.3 + 0.75 * s, -1.8, 0, 0, 0, s);
      at(g, box(8.4, 0.45, 0.35, '#D86A86'), 0, 5.5, 0.85);
      for (let i = 0; i < 9; i++) at(g, R.mesh(R.geo('scallop', () => new T.SphereGeometry(0.26, 12, 8, 0, PI * 2, PI / 2, PI / 2)), R.mat('#D86A86')), -3.6 + 0.9 * i, 5.29, 0.85);
      // Telón
      const curtainMat = R.mat('#E07A95');
      P.curtL = at(g, new T.Group(), -4.1, 1.3, 0.75);
      P.curtR = at(g, new T.Group(), 4.1, 1.3, 0.75);
      for (let i = 0; i < 5; i++) {
        at(P.curtL, cyl(0.45, 0.5, 4.2, curtainMat, 14), 0.41 + 0.82 * i, 2.1, 0);
        at(P.curtR, cyl(0.45, 0.5, 4.2, curtainMat, 14), -(0.41 + 0.82 * i), 2.1, 0);
      }
      P.curtTarget = 0;
      P.curtK = 0;
      // Bailarina y Cascanueces
      P.bal = at(g, ballerina(), -1.3, 1.3, -0.5, 0, 0, 0, 1.7);
      P.nut = at(g, nutcracker(), 1.9, 1.3, -0.6, 0, -0.3, 0, 1.7);
      P.tree = xmasTree(g, -8.4, 2.6, 1);
      // Afiche
      const poster = at(g, new T.Group(), 8.3, 0, 2.6, 0, -0.25);
      at(poster, box(1.5, 2.1, 0.12, C.gold, { r: 0.04 }), 0, 1.55, 0);
      for (const sx of [-0.55, 0.55]) at(poster, box(0.08, 0.6, 0.08, C.woodDark), sx, 0.3, 0);
      at(poster, sign([{ t: 'El', s: 40 }, { t: 'Cascanueces', s: 46, w: 700, c: '#D86A86' }, { t: '🩰', s: 70 }, { t: 'Ballet', s: 34 }, { t: '09 · DIC', s: 42, w: 700, c: '#56608F' }], 1.32, 1.92, { bg: '#FFF6EA', radius: 16, ppu: 240 }), 0, 1.55, 0.07);
      P.dance = 0;
      P.snow = 0;
      P.snowAcc = 0;
      P.update = (dt, t, env, st) => {
        P.curtK += (P.curtTarget - P.curtK) * Math.min(1, dt * 2.2);
        const sx = 1 - 0.78 * P.curtK;
        P.curtL.scale.x = P.curtR.scale.x = Math.max(0.05, sx);
        P.star.rotation.y += dt * 1.2;
        P.bulbs.forEach((b, i) => b.scale.setScalar((i + Math.floor(t * 5)) % 3 === 0 ? 1.35 : 0.9));
        P.tree.userData.star.rotation.y += dt;
        P.tree.userData.orns.forEach((o, i) => o.scale.setScalar(1 + 0.25 * Math.sin(t * 3 + i * 1.7)));
        const arms = P.bal.userData.arms;
        if (P.dance > 0) {
          P.dance -= dt;
          P.bal.rotation.y += dt * 6.5;
          P.bal.position.y = 1.3 + Math.abs(Math.sin(t * 4)) * 0.18;
          arms[0].rotation.z = -2.4 - Math.sin(t * 4) * 0.4;
          arms[1].rotation.z = 2.4 + Math.sin(t * 4) * 0.4;
          P.nut.position.y = 1.3 + Math.abs(Math.sin(t * 6)) * 0.06;
          P.nut.userData.arm.rotation.z = -2.7;
        } else {
          P.bal.rotation.y = R.lerpAngle(P.bal.rotation.y, 0, Math.min(1, dt * 3));
          P.bal.position.y = 1.3;
          P.nut.position.y = 1.3;
          P.nut.userData.arm.rotation.z *= 1 - Math.min(1, dt * 4);
        }
        if (P.snow > 0) {
          P.snow -= dt;
          P.snowAcc += dt;
          while (P.snowAcc > 0.04) {
            P.snowAcc -= 0.04;
            env.fx.snow(st.W(0, 1.3, -0.4), 7.6, 3.0, 4.2, 1);
          }
        }
      };
      clickable(P.bal, (c) => STOPS[2].actions[1].run(c));
      clickable(P.nut, (c) => STOPS[2].actions[1].run(c));
      clickable(P.curtL, (c) => STOPS[2].actions[0].run(c));
      clickable(P.curtR, (c) => STOPS[2].actions[0].run(c));
      clickable(P.tree, (c) => { c.fx.sparkles(c.W(-8.4, 3.2, 2.6), 24); c.audio.chime(); });
    },
    reset(P) {
      P.curtTarget = 0;
      P.dance = 0;
    },
    async arrive(c) {
      const P = c.P;
      await c.goBoth([-0.6, 5.6], [0.6, 5.6]);
      c.faceEach();
      await c.wait(300);
      c.say(c.A, '¡No puedo creer que estemos aquí! 🩰', 2400);
      c.act(c.A, 'jump', 1);
      await c.wait(2000);
      c.say(c.J, 'La función es linda, pero yo te miro a ti ✨', 2400);
      c.act(c.J, 'bow', 1.2);
      await c.wait(2200);
      c.face(c.A, PI);
      c.face(c.J, PI);
      await c.wait(400);
      P.curtTarget = 1;
      c.audio.ballet();
      c.fx.sparkles(c.W(0, 3.2, 1), 30, { speed: 3.5 });
      await c.wait(1400);
      P.dance = 6.5;
      P.snow = 6.5;
      c.act(c.A, 'clap', 2.6);
      c.act(c.J, 'clap', 2.6);
      await c.wait(3200);
      c.faceCam();
      await c.wait(300);
      c.act(c.A, 'spin', 1.8);
      c.fx.sparkles(c.head(c.A, -0.6), 20);
      c.say(c.A, '¡Mira, me salió la pirueta! 💫', 2400);
      await c.wait(1900);
      c.act(c.J, 'clap', 1.8);
      c.fx.hearts(c.mid(2.2), 6);
      c.audio.hearts();
      await c.wait(1600);
      c.say(c.J, 'Tan bonita como siempre, mi amor ♥', 2400);
      await c.wait(2000);
    },
    async auto(c) {
      await STOPS[2].actions[1].run(c);
      await c.wait(2500);
    },
    actions: [
      {
        icon: '🎭', label: 'Abrir / cerrar telón', run: async (c) => {
          c.P.curtTarget = c.P.curtTarget ? 0 : 1;
          if (c.P.curtTarget) { c.audio.ballet(); c.fx.sparkles(c.W(0, 3.2, 1), 24, { speed: 3.5 }); }
        }
      },
      {
        icon: '🩰', label: '¡Que empiece el baile!', key: 'baile', run: async (c) => {
          c.P.curtTarget = 1;
          c.P.dance = 6.5;
          c.P.snow = 6.5;
          c.audio.ballet();
          c.face(c.A, PI);
          c.face(c.J, PI);
          c.act(c.A, 'clap', 2.5);
          c.act(c.J, 'clap', 2.5);
        }
      },
      { icon: '❄️', label: 'Nieve mágica', run: async (c) => { c.P.snow = 5; c.fx.snow(c.mid(0), 5, 4, 3.6, 70); c.audio.chime(); } },
      {
        icon: '💫', label: 'Pirueta de Anita', run: async (c) => {
          c.faceCam();
          c.act(c.A, 'spin', 1.8);
          c.fx.sparkles(c.head(c.A, -0.6), 20);
          c.audio.ballet();
          await c.wait(600);
          c.act(c.J, 'clap', 1.8);
        }
      },
      { icon: '🙇', label: 'Reverencia', run: async (c) => { c.faceCam(); c.act(c.A, 'bow', 1.4); c.act(c.J, 'bow', 1.4); c.audio.chime(); } }
    ]
  });

  // ---------------------------------------------------------------- 3. 10/12 Seoul Garden
  STOPS.push({
    id: 'seoul', chip: 'Cumpleaños', date: '10 DIC', emoji: '🎂', tier: 'birthday',
    title: '¡Cumpleaños de Anita! · Seoul Garden El Original', tag: 'Su día ♥ Fecha principal',
    desc: 'El 10 de diciembre es tu cumpleaños, un dia muy especial para ti y me gustaria compartirlo contigo en un almuerzo en Seoul Garden El Original que es un lugar muy lindo que se que te gustaria comer ahi: parrilla coreana, banchan y muchos mimos para la cumpleañera. ',
    row: 2, x: -7, zOff: -8.5, fp: [12, 8, -0.4], zone: [8.5, 6, '#FFF0E0'], theme: 'noon', labelY: 6.6,
    cam: { t: [0, 1.4, 4.0], o: [-1.4, 4.2, 9.6] },
    build(g, P) {
      at(g, box(11, 0.4, 6.6, '#E6DED3', { r: 0.1 }), 0, 0.2, -1.6);
      at(g, box(8.6, 2.6, 4.2, '#FFF4E3', { r: 0.08 }), 0, 1.7, -2.0);
      at(g, prism(8.6, 1.5, 4.2, '#FFF4E3'), 0, 3.0, -2.0);
      for (const x of [-4.1, -2.05, 2.05, 4.1]) at(g, cyl(0.13, 0.13, 2.7, '#B7794F', 12), x, 1.75, 1.2);
      at(g, box(9, 0.22, 0.22, '#B7794F'), 0, 3.0, 1.2);
      const paper = R.mat('#FFE9C7', { emissive: '#FFD58A', glow: [0.12, 0.9] });
      const lat = '#9C6644';
      for (const sx of [-1, 1]) {
        at(g, box(1.5, 1.1, 0.05, paper), sx * 2.95, 1.95, 0.13);
        for (const ox of [-0.5, 0, 0.5]) at(g, box(0.05, 1.1, 0.08, lat), sx * 2.95 + ox, 1.95, 0.15);
        for (const oy of [-0.35, 0, 0.35]) at(g, box(1.5, 0.05, 0.08, lat), sx * 2.95, 1.95 + oy, 0.15);
      }
      at(g, box(1.5, 1.95, 0.05, paper), 0, 1.38, 0.13);
      for (const ox of [-0.37, 0, 0.37]) at(g, box(0.05, 1.95, 0.08, lat), ox, 1.38, 0.15);
      for (const oy of [-0.5, 0, 0.5]) at(g, box(1.5, 0.05, 0.08, lat), 0, 1.38 + oy, 0.15);
      at(g, sign([{ t: '서울가든', s: 62, w: 700, c: '#C64F4F' }, { t: 'SEOUL GARDEN · El Original', s: 42, w: 700 }], 3.8, 0.82, { bg: '#FFF6EA', border: '#B7794F', borderW: 10, radius: 18, ppu: 200 }), 0, 2.46, 1.34);
      // Techo coreano curvo (hanok)
      const s = new T.Shape();
      s.moveTo(-4.3, 0.55);
      s.quadraticCurveTo(-2.0, 0.25, 0, 2.0);
      s.quadraticCurveTo(2.0, 0.25, 4.3, 0.55);
      s.lineTo(4.1, 0.25);
      s.quadraticCurveTo(1.8, 0.0, 0, 1.6);
      s.quadraticCurveTo(-1.8, 0.0, -4.1, 0.25);
      s.lineTo(-4.3, 0.55);
      at(g, R.extrudeX('hanokRoof', s, 10.2, '#8EA3BF', { bevel: true }), 0, 2.95, -1.4);
      at(g, box(10.6, 0.28, 0.42, '#6F84A3', { r: 0.06 }), 0, 4.98, -1.4);
      for (const sx of [-1, 1]) at(g, cone(0.12, 0.5, '#6F84A3', 8), sx * 5.35, 5.1, -1.4, 0, 0, -sx * 0.9);
      // Faroles rojos
      P.lanterns = [-4.45, -3.1, 3.1, 4.45].map((x) => {
        const l = at(g, new T.Group(), x, 2.95, 1.45);
        at(l, cyl(0.01, 0.01, 0.35, '#5B4A44', 4), 0, -0.17, 0);
        const body = at(l, sphere(0.22, R.mat('#F07B72', { emissive: '#F07B72', glow: [0.3, 1.1] })), 0, -0.55, 0);
        body.scale.set(1, 1.2, 1);
        at(l, cyl(0.1, 0.1, 0.06, C.gold, 10), 0, -0.29, 0);
        at(l, cyl(0.1, 0.1, 0.06, C.gold, 10), 0, -0.81, 0);
        at(l, cyl(0.02, 0.035, 0.18, '#F07B72', 6), 0, -0.93, 0);
        return l;
      });
      for (const sx of [-1, 1]) {
        at(g, cyl(0.3, 0.24, 0.45, '#E8A68F', 12), sx * 5.0, 0.62, 1.1);
        at(g, ico(0.42, '#A8DDB5'), sx * 5.0, 1.08, 1.1);
      }
      // Mesa con parrilla coreana
      const tb = at(g, new T.Group(), 0, 0, 4.4);
      at(tb, box(2.3, 0.12, 1.25, '#C99567', { r: 0.04 }), 0, 0.82, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) at(tb, cyl(0.05, 0.05, 0.76, '#9C6644', 8), sx * 1.0, 0.38, sz * 0.5);
      P.grillBody = at(tb, cyl(0.34, 0.3, 0.12, '#5B5566', 20), 0, 0.94, 0);
      P.coal = R.mat('#FF9A6B', { emissive: '#FF7A4D', ei: 0.5, unique: true });
      at(tb, cyl(0.29, 0.29, 0.03, P.coal, 20), 0, 1.0, 0);
      for (let i = 0; i < 5; i++) at(tb, box(0.62, 0.015, 0.025, '#3E3A4F'), 0, 1.025, -0.24 + i * 0.12);
      P.meats = [[-0.12, -0.1], [0.12, -0.1], [-0.12, 0.1], [0.12, 0.1]].map(([x, z]) => at(tb, box(0.22, 0.03, 0.12, R.mat('#E39A8F', { unique: true }), { r: 0.01 }), x, 1.05, z));
      [['#F08A6E', -0.78, -0.35], ['#9CCB84', -0.78, 0.35], ['#F6D57A', 0.78, -0.35], ['#FBE3D0', 0.78, 0.35]].forEach(([col, x, z]) => {
        at(tb, cyl(0.11, 0.08, 0.08, '#FFFFFF', 14), x, 0.92, z);
        at(tb, cyl(0.095, 0.095, 0.02, col, 14), x, 0.96, z);
      });
      for (const sx of [-1, 1]) at(tb, cyl(0.06, 0.05, 0.16, '#D7EEF9', 12), sx * 0.45, 0.96, 0.45);
      for (const sx of [-1, 1]) at(g, cyl(0.24, 0.22, 0.46, '#E9A9B8', 16), sx * 1.55, 0.23, 4.4);
      clickable(tb, (c) => STOPS[3].actions[0].run(c));
      // Cartel de cumpleaños con globos
      const easel = at(g, new T.Group(), -4.3, 0, 4.7, 0, 0.25);
      for (const sx of [-0.6, 0.6]) at(easel, box(0.08, 2.0, 0.08, C.wood), sx, 1.0, 0, -0.1);
      at(easel, box(1.6, 1.7, 0.08, C.wood, { r: 0.04 }), 0, 1.35, 0.12, -0.1);
      at(easel, sign([{ t: '¡Feliz', s: 56, w: 700 }, { t: 'Cumple,', s: 56, w: 700 }, { t: 'Anita!', s: 66, w: 700, c: '#E0668A' }, { t: '🎂 10·12', s: 44 }], 1.5, 1.6, { bg: '#FFF6EA', border: C.gold, borderW: 10, radius: 26, ppu: 200 }), 0, 1.36, 0.17, -0.1);
      P.balloons = [['#F7A8C0', 2.5, -5.0, 4.4], ['#CDBDF2', 2.8, -4.6, 4.1], ['#FFE7A3', 2.3, -3.5, 4.4]].map(([col, len, x, z]) => at(g, balloon(col, len), x, 0, z));
      P.balloons.forEach((b) => clickable(b, (c) => STOPS[3].actions[4].run(c)));
      P.gift = at(g, gift('#CDBDF2', '#F7A8C0', 0.4), 0, 1.0, 4.4);
      P.gift.visible = false;
      P.grill = 0;
      P.update = (dt, t, env, st) => {
        P.lanterns.forEach((l, i) => (l.rotation.z = Math.sin(t * 1.4 + i) * 0.1));
        P.balloons.forEach((b, i) => {
          if (b.userData.flying) return;
          b.rotation.z = Math.sin(t * 1.2 + i) * 0.06;
          b.position.y = Math.sin(t * 1.5 + i * 2) * 0.06;
        });
        if (P.grill > 0) {
          P.grill -= dt;
          P.coal.emissiveIntensity = 1.1 + Math.sin(t * 12) * 0.25;
          if (Math.random() < dt * 9) env.fx.smoke(st.W(0, 1.1, 4.4), 1, { size: 0.06, rise: 0.9, grow: 1.6 });
          P.meats.forEach((m, i) => {
            m.rotation.z = Math.max(0, Math.sin(t * 3 + i * 1.3)) * PI;
            m.material.color.lerp(new T.Color('#B9705E'), dt * 0.15);
          });
        } else {
          P.coal.emissiveIntensity += (0.5 - P.coal.emissiveIntensity) * Math.min(1, dt * 2);
          P.meats.forEach((m) => (m.rotation.z *= 1 - Math.min(1, dt * 6)));
        }
      };
    },
    reset(P) {
      P.gift.visible = false;
      P.grill = 0;
      P.meats.forEach((m) => m.material.color.set('#E39A8F'));
    },
    async arrive(c) {
      await c.goBoth([-1.55, 4.4], [1.55, 4.4]);
      c.A.setBase('sit');
      c.J.setBase('sit');
      c.face(c.A, PI / 2);
      c.face(c.J, -PI / 2);
      await c.wait(600);
      c.say(c.J, '¡Feliz cumpleaños, Anita! Hoy todo es para ti 🎂', 2600);
      c.act(c.J, 'cheer', 1.4);
      c.fx.confetti(c.W(0, 2.0, 4.4), 60, { up: 5, spread: 2.2 });
      c.audio.chime();
      await c.wait(1600);
      await crownOn(c);
      c.say(c.A, '¿Coronita y todo? ¡Me consientes mucho! 👑', 2400);
      await c.wait(2400);
      STOPS[3].actions[0].run(c);
      c.say(c.J, 'El primer pedacito de la parrilla es de la cumpleañera 🥩', 2800);
      await c.wait(2000);
      c.act(c.J, 'give', 1.2);
      await c.wait(700);
      c.act(c.A, 'eat', 2.4);
      await c.wait(1900);
      c.say(c.A, '¡Qué rico! Mejor almuerzo de cumpleaños 😋', 2000);
      c.fx.hearts(c.head(c.A, 0.2), 5);
      c.audio.hearts();
      await c.wait(1600);
    },
    async auto(c) {
      await STOPS[3].actions[2].run(c);
      await c.wait(2200);
    },
    actions: [
      {
        icon: '🔥', label: 'Asar carne', run: async (c) => {
          c.P.grill = 6;
          c.audio.sizzle();
          c.fx.smoke(c.W(0, 1.1, 4.4), 5, { size: 0.06, rise: 1, grow: 1.6 });
        }
      },
      { icon: '👑', label: 'Coronita', run: (c) => crownOn(c) },
      {
        icon: '🎁', label: 'Su regalo', key: 'regalo', run: async (c) => {
          const P = c.P;
          if (P.giftBusy) return;
          P.giftBusy = true;
          const g = P.gift;
          const from = c.W(0, 1.0, 4.4);
          const to = c.W(-1.0, 1.0, 4.4);
          g.position.set(0, 1.0, 4.4);
          g.userData.lid.position.y = 0.32;
          g.userData.lid.rotation.z = 0;
          c.say(c.J, 'Cierra los ojos… tengo algo para ti 🎁', 2000);
          c.act(c.J, 'give', 1.6);
          await R.popIn(g, 0.6);
          await R.tween(0.9, (k) => {
            g.position.lerpVectors(from, to, k).sub(c.st.origin);
            g.position.y += Math.sin(k * PI) * 0.6;
          });
          await R.tween(0.5, (k) => {
            g.userData.lid.position.y = 0.32 + k * 0.6;
            g.userData.lid.rotation.z = k * 0.9;
          }, R.ease.out);
          c.fx.hearts(c.W(-1.0, 1.5, 4.4), 12, { spread: 0.8 });
          c.fx.sparkles(c.W(-1.0, 1.4, 4.4), 20);
          c.audio.hearts();
          c.act(c.A, 'cheer', 1.6);
          c.say(c.A, '¡Ay, no! ¡Me encantaaa! 🥹', 2200);
          await c.wait(2200);
          await R.tween(0.4, (k) => g.scale.setScalar(Math.max(0.0001, 1 - k)));
          g.visible = false;
          P.giftBusy = false;
        }
      },
      { icon: '💌', label: 'Cartita de cumpleaños', run: async (c) => { c.ui.letter(); c.audio.chime(); } },
      {
        icon: '🎈', label: 'Soltar un globo', run: async (c) => {
          const b = c.P.balloons.find((x) => !x.userData.flying);
          if (!b) return;
          b.userData.flying = true;
          const y0 = b.position.y;
          c.audio.pop();
          c.say(c.A, '¡Un deseo al cielo! 🎈', 2000);
          await R.tween(6, (k) => {
            b.position.y = y0 + k * 16;
            b.rotation.z = Math.sin(k * 20) * 0.15;
          }, R.ease.linear);
          b.visible = false;
          b.position.y = y0;
          await new Promise((r) => setTimeout(r, 1500));
          b.visible = true;
          R.popIn(b, 0.5);
          b.userData.flying = false;
        }
      }
    ]
  });

  // ---------------------------------------------------------------- 4. 10/12 después del almuerzo
  STOPS.push({
    id: 'paseo', chip: 'Después ✨', date: '10 DIC', emoji: '🌅', tier: 'flex',
    title: 'Un ratito más después del almuerzo', tag: 'Plan flexible ✨',
    desc: 'Después de almorzar, nos quedamos un rato más: heladito, paseo bajo el arco de flores, patitos y una foto para recordar su cumpleaños.',
    row: 2, x: 12, zOff: -7, fp: [10, 7, -0.5], zone: [6.5, 4.8, '#FFE9D6'], theme: 'sunset', labelY: 4.6,
    cam: { t: [-0.4, 1.3, 1.2], o: [1.4, 4.0, 10] },
    build(g, P) {
      const arch = at(g, new T.Group(), -1.6, 0, 0.25);
      for (const sx of [-1, 1]) at(arch, cyl(0.08, 0.09, 0.7, '#FFFFFF', 10), sx * 1.55, 0.35, 0);
      at(arch, torus(1.55, 0.1, '#FFFFFF', PI), 0, 0.7, 0);
      const fc = ['#F7A8C0', '#CDBDF2', '#FFE7A3', '#FFFFFF', '#FFB9A0'];
      for (let i = 0; i < 17; i++) {
        const a = 0.08 + (i / 16) * (PI - 0.16);
        at(arch, sphere(0.15, fc[i % fc.length], { seg: 10 }), Math.cos(a) * 1.55, 0.7 + Math.sin(a) * 1.55, 0.06);
        if (i % 2) at(arch, ico(0.09, '#9FD6B0', { detail: 0 }), Math.cos(a + 0.09) * 1.62, 0.7 + Math.sin(a + 0.09) * 1.62, -0.04);
      }
      P.heart = at(arch, heart(0.55, '#F49CB2'), 0, 2.65, 0);
      bench(g, -1.6, -0.2);
      // Carrito de helados
      const cart = at(g, new T.Group(), 2.6, 0, 1.4);
      at(cart, box(1.4, 0.9, 0.8, '#FAD2DF', { r: 0.08 }), 0, 0.75, 0);
      for (const sx of [-0.5, 0.5]) at(cart, cyl(0.26, 0.26, 0.08, '#BFE6CF', 14), sx, 0.27, 0.42, PI / 2);
      at(cart, cyl(0.03, 0.03, 1.5, '#FFFFFF', 8), 0, 1.95, -0.2);
      at(cart, cone(1.0, 0.45, '#BFE6CF', 12), 0, 2.85, -0.2);
      at(cart, sphere(0.08, '#F7A8C0'), 0, 3.1, -0.2);
      at(cart, sign([{ t: 'Helados 🍦', s: 48, w: 700, c: '#C9587A' }], 1.2, 0.42, { bg: '#FFF6EA', radius: 16, ppu: 200 }), 0, 0.82, 0.41);
      for (const [x, col] of [[-0.4, '#F7A8C0'], [0, '#BFE6CF'], [0.4, '#FFE7A3']]) {
        at(cart, cone(0.08, 0.24, '#E8B57A', 10), x, 1.32, 0, PI);
        at(cart, sphere(0.11, col), x, 1.5, 0);
      }
      clickable(cart, (c) => STOPS[4].actions[0].run(c));
      // Estanque con patitos
      const pond = at(g, cyl(2.0, 2.0, 0.06, '#BFE0F5', 32), 2.4, 0.03, -2.4);
      pond.scale.z = 0.65;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * PI * 2;
        at(g, ico(0.2, i % 2 ? '#DCD3E8' : '#E8DCD0', { detail: 0 }), 2.4 + Math.cos(a) * 2.05, 0.08, -2.4 + Math.sin(a) * 1.35);
      }
      P.ducks = [duck(), duck()].map((d) => at(g, d, 0, 0.05, 0));
      P.ducks.forEach((d) => clickable(d, (c) => STOPS[4].actions[2].run(c)));
      lamp(g, -4.2, 0.9);
      puffTree(g, -4.4, -2.0, 0.9);
      P.hop = 0;
      P.update = (dt, t) => {
        P.heart.rotation.y = Math.sin(t * 1.2) * 0.5;
        P.heart.scale.setScalar(1 + Math.sin(t * 3) * 0.05);
        P.hop = Math.max(0, P.hop - dt);
        P.ducks.forEach((d, i) => {
          const a = t * 0.35 + i * PI;
          d.position.set(2.4 + Math.cos(a) * 1.2, 0.05 + (P.hop > 0 ? Math.abs(Math.sin(t * 9 + i)) * 0.25 : Math.sin(t * 2 + i) * 0.02), -2.4 + Math.sin(a) * 0.7);
          d.rotation.y = -a - PI;
        });
      };
    },
    async arrive(c) {
      await c.goBoth([2.15, 2.5], [3.05, 2.5]);
      c.face(c.A, PI);
      c.face(c.J, PI);
      c.say(c.A, '¿Y si cerramos con un heladito? 🍦', 2200);
      await c.wait(1500);
      c.A.hold(iceCreamItem('#F7A8C0'));
      c.J.hold(iceCreamItem('#BFE6CF'));
      c.fx.sparkles(c.W(2.6, 1.6, 1.4), 12);
      c.audio.chime();
      await c.wait(900);
      await c.goBoth([-2.15, -0.12], [-1.05, -0.12]);
      c.A.setBase('sit');
      c.J.setBase('sit');
      c.face(c.A, 0);
      c.face(c.J, 0);
      await c.wait(500);
      c.act(c.A, 'eat', 2);
      c.act(c.J, 'eat', 2);
      c.say(c.J, 'Todavía no quiero que termine tu día 🌅', 2800);
      await c.wait(2600);
      c.A.leanTo(c.J.root.position);
      c.act(c.A, 'lean', 3);
      c.fx.hearts(c.mid(2), 7);
      c.audio.hearts();
      await c.wait(2000);
    },
    async auto(c) {
      await STOPS[4].actions[1].run(c);
      await c.wait(1500);
    },
    actions: [
      {
        icon: '🍦', label: 'Heladito', run: async (c) => {
          if (!c.A.heldR) { c.A.hold(iceCreamItem('#F7A8C0')); c.J.hold(iceCreamItem('#BFE6CF')); }
          c.act(c.A, 'eat', 2);
          c.act(c.J, 'eat', 2);
          c.fx.sparkles(c.mid(2), 10);
          c.audio.chime();
        }
      },
      {
        icon: '📸', label: 'Foto del recuerdo', key: 'foto', run: async (c) => {
          c.faceCam();
          c.act(c.A, 'peace', 2.4);
          c.act(c.J, 'peace', 2.4);
          await c.ui.photo('10 · 12 · ¡Feliz cumple, Anita! ♥');
        }
      },
      {
        icon: '🦆', label: 'Saludar a los patitos', run: async (c) => {
          c.P.hop = 2;
          c.act(c.J, 'point', 1.4);
          c.act(c.A, 'laugh', 1.6);
          c.audio.pop();
          c.say(c.A, '¡Cuac cuac! 🦆', 1800);
        }
      },
      {
        icon: '💞', label: 'Apapacho', run: async (c) => {
          c.A.leanTo(c.J.root.position);
          c.act(c.A, 'lean', 3);
          c.fx.hearts(c.mid(2), 8);
          c.audio.hearts();
        }
      }
    ]
  });

  // ---------------------------------------------------------------- 5. 13/12 Celebración
  STOPS.push({
    id: 'fiesta', chip: 'Celebración', date: '13 DIC', emoji: '🎉', tier: 'party',
    title: '¡Celebración del cumpleaños de Anita!', tag: 'Fiesta especial 🎉',
    desc: 'Se que tu cumpleaños fue hace unos dias pero eso no impide que no podamos festejar juntos y con tu familia. Feliz dia amorcito',
    row: 3, x: 0, zOff: -9, fp: [12, 11, -0.5], zone: [8.5, 6.6, '#FBE3EE'], theme: 'party', labelY: 7.4,
    cam: { t: [0, 1.9, 1.0], o: [0, 4.8, 12.5] },
    build(g, P) {
      at(g, cyl(5.4, 5.6, 0.3, '#FBE1EA', 40), 0, 0.15, -0.5);
      at(g, cyl(4.6, 4.6, 0.02, '#FFF1F5', 40), 0, 0.31, -0.5);
      // Carpa
      for (const sx of [-1, 1]) for (const z of [-3.6, -0.4]) at(g, cyl(0.1, 0.1, 3.6, '#FFFFFF', 10), sx * 3.3, 2.1, z);
      at(g, cone(4.9, 1.6, '#F6B6C8', 4), 0, 4.7, -2.0, 0, PI / 4);
      at(g, sphere(0.25, C.gold), 0, 5.6, -2.0);
      for (let i = 0; i < 8; i++) at(g, R.mesh(R.geo('scallop2', () => new T.SphereGeometry(0.3, 12, 8, 0, PI * 2, PI / 2, PI / 2)), R.mat(i % 2 ? '#FFFFFF' : '#CDBDF2')), -3.05 + i * 0.87, 3.92, 1.42);
      P.disco = at(g, ico(0.35, '#E9E4F7', { detail: 1 }), 0, 4.4, -2.2);
      at(g, cyl(0.01, 0.01, 0.7, '#9C8C96', 4), 0, 4.95, -2.2);
      // Mesa y pastel
      at(g, box(4.7, 0.82, 1.5, '#FDE3EC', { r: 0.04 }), 0, 0.71, 0.2);
      at(g, box(4.6, 0.1, 1.4, '#FFFFFF', { r: 0.03 }), 0, 1.15, 0.2);
      const cake = at(g, new T.Group(), 0, 1.2, 0.2);
      at(cake, cyl(0.95, 0.95, 0.04, '#FFFFFF', 32), 0, 0.02, 0);
      [[0.75, 0.5, 0.25, '#FFF4F7'], [0.55, 0.42, 0.71, '#F9C6D6'], [0.38, 0.36, 1.1, '#E4DBFB']].forEach(([r, h, y, col], ti) => {
        at(cake, cyl(r, r, h, col, 32), 0, y, 0);
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * PI * 2;
          at(cake, sphere(0.065, ti % 2 ? '#FFF4F7' : '#F7A8C0', { seg: 8 }), Math.sin(a) * r, y + h / 2 - 0.04, Math.cos(a) * r);
        }
      });
      P.flames = [];
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * PI * 2;
        const x = Math.sin(a) * 0.22, z = Math.cos(a) * 0.22;
        at(cake, cyl(0.035, 0.035, 0.26, R.PASTELS[i], 8), x, 1.41, z);
        const f = at(cake, new T.Group(), x, 1.6, z);
        at(f, cone(0.045, 0.13, R.mat('#FFC861', { emissive: '#FFB347', ei: 1.2 }), 8), 0, 0, 0);
        at(f, sphere(0.1, R.basic('#FFE9A8', { opacity: 0.4 }), { seg: 10, shadow: false }), 0, 0, 0);
        P.flames.push(f);
      }
      at(cake, heart(0.16, '#F49CB2'), 0, 1.45, 0);
      P.cake = cake;
      clickable(cake, (c) => STOPS[5].actions[0].run(c));
      P.gifts = [
        at(g, gift('#CDBDF2', '#F7A8C0', 0.42), -1.6, 1.2, 0.25, 0, 0.3),
        at(g, gift('#BFE6CF', '#FFE7A3', 0.36), -1.05, 1.2, 0.4, 0, -0.2),
        at(g, gift('#FFD2B3', '#CDBDF2', 0.4), 1.55, 1.2, 0.25, 0, 0.2)
      ];
      P.gifts.forEach((x) => clickable(x, (c) => STOPS[5].actions[4].run(c)));
      for (const x of [0.95, 1.15]) {
        at(g, cyl(0.1, 0.08, 0.1, '#F7A8C0', 12), x, 1.26, 0.6 - (x - 1) * 2);
        at(g, sphere(0.1, '#FFF4F7', { seg: 10 }), x, 1.34, 0.6 - (x - 1) * 2);
      }
      // Arco de globos
      P.arch = [];
      const brnd = R.rng(21);
      for (let i = 0; i < 27; i++) {
        const a = (i / 26) * PI;
        const b = at(g, sphere(0.36, R.PASTELS[i % 6], { seg: 16 }), Math.cos(a) * 3.9, 0.3 + Math.sin(a) * 3.9, -0.6 + (brnd() - 0.5) * 0.5);
        b.visible = false;
        P.arch.push(b);
      }
      P.banner = at(g, sign([{ t: '¡Feliz Cumpleaños, Anita!', s: 86, w: 700, c: '#D9577D', stroke: 14, sc: '#FFFFFF' }, { t: 'Celebración · 13 de diciembre', s: 46, w: 600, c: '#6A5A8E', stroke: 10, sc: '#FFFFFF' }], 7, 1.2, { ppu: 180 }), 0, 4.75, 1.6);
      P.banner.visible = false;
      // Luces colgantes
      P.bulbs = [];
      const strand = (a, b, n, sag) => {
        for (let i = 0; i <= n; i++) {
          const k = i / n;
          const p = new T.Vector3().lerpVectors(a, b, k);
          p.y -= Math.sin(k * PI) * sag;
          const col = R.PASTELS[i % R.PASTELS.length];
          const m = at(g, sphere(0.09, R.mat(col, { glow: [0.4, 1.3] }), { seg: 8, shadow: false }), p.x, p.y, p.z);
          P.bulbs.push(m);
        }
      };
      strand(new T.Vector3(-3.4, 3.85, 1.45), new T.Vector3(3.4, 3.85, 1.45), 16, 0.4);
      for (const sx of [-1, 1]) {
        at(g, cyl(0.06, 0.08, 3.2, '#FFFFFF', 8), sx * 5.0, 1.9, 3.3);
        strand(new T.Vector3(sx * 5.0, 3.45, 3.3), new T.Vector3(sx * 3.45, 3.85, 1.45), 6, 0.25);
      }
      // Cañones de confeti
      P.cannons = [-1, 1].map((sx) => at(g, cyl(0.15, 0.22, 0.6, sx < 0 ? '#CDBDF2' : '#BFE6CF', 14), sx * 4.2, 0.55, 3.0, 0.3, 0, sx * 0.5));
      // Focos de colores sobre la pista
      P.spots = ['#F7A8C0', '#CDBDF2', '#BFE6CF', '#FFE7A3'].map((col) => {
        const m = at(g, R.mesh(R.geo('spotDisc', () => new T.CircleGeometry(0.9, 28)), R.basic(col, { opacity: 0.4 }), false), 0, 0.335, 0, -PI / 2);
        m.raycast = () => { };
        return m;
      });
      P.discoSpeed = 0.6;
      P.update = (dt, t) => {
        P.disco.rotation.y += dt * P.discoSpeed;
        P.discoSpeed += (0.6 - P.discoSpeed) * Math.min(1, dt * 0.5);
        P.flames.forEach((f, i) => {
          if (f.visible) f.scale.set(1, 0.85 + Math.sin(t * 14 + i * 2) * 0.15, 1);
        });
        P.spots.forEach((s, i) => s.position.set(Math.sin(t * 0.7 + i * 1.6) * 3.2, 0.335 + i * 0.002, -0.8 + Math.cos(t * 0.9 + i * 2.1) * 2.6));
        P.bulbs.forEach((b, i) => {
          if (b.visible && b.userData.lit) b.scale.setScalar(0.85 + 0.3 * Math.max(0, Math.sin(t * 3 + i * 0.8)));
        });
        P.arch.forEach((b, i) => {
          if (b.userData.shown) b.position.y = 0.3 + Math.sin((i / 26) * PI) * 3.9 + Math.sin(t * 2 + i) * 0.04;
        });
      };
    },
    async arrive(c) {
      const P = c.P;
      const first = !P.revealed;
      await c.goBoth([-1.5, 2.3], [1.5, 2.3], 0.3);
      c.faceCam();
      if (!c.A.crown.visible) crownOn(c);
      if (first) {
        c.say(c.J, 'No mires todavía… 🤫', 1800);
        await c.wait(1500);
      }
      P.revealed = true;
      P.bulbs.forEach((b, i) => {
        b.userData.lit = true;
        R.popIn(b, 0.3, 1, i * 0.03);
      });
      c.audio.chime();
      await c.wait(700);
      P.arch.forEach((b, i) => {
        b.userData.shown = true;
        R.popIn(b, 0.45, 1, i * 0.045);
        if (i % 5 === 0) setTimeout(() => c.audio.pop(), i * 45);
      });
      await c.wait(1300);
      P.banner.visible = true;
      R.tween(0.9, (k) => P.banner.scale.set(1, Math.max(0.001, k), 1), R.ease.back);
      c.state.hat = true;
      R.popIn(c.J.hat, 0.6);
      c.fx.sparkles(c.head(c.J, 0.5), 14);
      STOPS[5].actions[2].run(c);
      c.act(c.A, 'cheer', 2);
      c.act(c.J, 'cheer', 2);
      c.ui.banner('¡Feliz Cumpleaños, Amor!', 'Aunque ya paso unos dias, hay que celebrarlo hoy amor', 4200);
      c.audio.hearts();
      await c.wait(2400);
      c.act(c.A, 'dance', 4);
      c.act(c.J, 'dance', 4);
      P.discoSpeed = 6;
      for (let i = 0; i < 3; i++) setTimeout(() => !c.token.cancelled && c.fx.firework(c.W(-4 + i * 4, 0.5, -4), 8 + i), i * 700);
      await c.wait(4000);
      c.say(c.J, 'Pide tu deseo, que yo me encargo de ayudar a cumplirlo 🕯️', 3200);
      c.highlight('velas');
    },
    async auto(c) {
      await STOPS[5].actions[0].run(c);
      await c.wait(1500);
    },
    actions: [
      {
        icon: '🕯️', label: 'Soplar las velas', key: 'velas', hero: true, run: async (c) => {
          const P = c.P;
          if (P.blowing) return;
          if (P.candlesOut) relight(P);
          P.blowing = true;
          c.ui.unhighlight();
          try {
            const cakeAt = c.W(0, 0, 0.2);
            await c.go(c.A, -0.6, 1.35, 0.3);
            c.face(c.A, cakeAt);
            c.go(c.J, 1.3, 1.6, 0.3).then(() => c.J.face(cakeAt)).catch(() => { });
            c.say(c.A, 'Ya sé qué voy a pedir… ✨', 1800);
            await c.wait(1500);
            c.act(c.A, 'blow', 1.2);
            c.audio.blowCandles();
            await c.wait(450);
            P.flames.forEach((f) => R.tween(0.35, (k) => f.scale.setScalar(Math.max(0.0001, 1 - k))).then(() => (f.visible = false)));
            c.fx.smoke(c.W(0, 2.85, 0.2), 8, { size: 0.07, rise: 0.8, spread: 0.4 });
            P.candlesOut = true;
            await c.wait(700);
            for (let i = 0; i < 7; i++) {
              setTimeout(() => {
                if (c.token.cancelled) return;
                const a = (i / 7) * PI * 2;
                c.fx.firework(c.W(Math.cos(a) * 6, 0.5, -1 + Math.sin(a) * 4), 8 + (i % 3) * 1.5);
              }, i * 380);
            }
            c.fx.confetti(c.W(0, 2.6, 0.6), 90, { up: 6, spread: 3.2 });
            c.faceCam();
            c.act(c.A, 'cheer', 2.2);
            c.act(c.J, 'cheer', 2.2);
            c.ui.banner('🎂 ¡Feliz Cumpleaños, Anita! 🎂', 'Que este año te sonría tanto como tú me sonríes ♥', 4200);
            await c.wait(2400);
            await c.goBoth([-0.45, 2.3], [0.45, 2.3], 0.3);
            await hug(c, 2400);
          } finally {
            P.blowing = false;
          }
        }
      },
      {
        icon: '🎆', label: 'Fuegos artificiales', run: async (c) => {
          for (let i = 0; i < 5; i++) setTimeout(() => c.fx.firework(c.W((Math.random() - 0.5) * 12, 0.5, -3 - Math.random() * 3), 8 + Math.random() * 3), i * 300);
          c.act(c.A, 'cheer', 1.6);
          c.act(c.J, 'point', 1.6);
        }
      },
      {
        icon: '🎉', label: 'Confeti', run: async (c) => {
          c.P.cannons.forEach((cn, i) => {
            const sx = i ? 1 : -1;
            c.fx.confetti(c.W(sx * 4.2, 0.9, 3.0), 70, { up: 7.5, spread: 1.6, dir: new T.Vector3(-sx * 2.2, 0, -0.8) });
            R.tween(0.3, (k) => cn.scale.set(1, 1 - Math.sin(k * PI) * 0.3, 1));
          });
          c.audio.pop();
          setTimeout(() => c.audio.pop(), 120);
        }
      },
      {
        icon: '💃', label: '¡A bailar!', run: async (c) => {
          c.faceEach();
          c.act(c.A, 'dance', 4);
          c.act(c.J, 'dance', 4);
          c.P.discoSpeed = 6;
          c.fx.sparkles(c.W(0, 4.2, -2.2), 30, { speed: 4 });
          c.audio.ballet();
        }
      },
      {
        icon: '🎁', label: 'Abrir regalos', run: async (c) => {
          c.P.gifts.forEach((gf, i) => {
            const lid = gf.userData.lid;
            const y0 = lid.userData.y0 ?? (lid.userData.y0 = lid.position.y);
            setTimeout(() => {
              R.tween(0.5, (k) => { lid.position.y = y0 + Math.sin(k * PI) * 0.5; lid.rotation.z = Math.sin(k * PI) * 0.6; });
              c.fx.hearts(gf.getWorldPosition(new T.Vector3()).add(new T.Vector3(0, 0.4, 0)), 5);
              c.audio.pop();
            }, i * 300);
          });
          c.act(c.A, 'cheer', 1.4);
        }
      },
      { icon: '🔁', label: 'Prender las velas', run: async (c) => { relight(c.P); c.fx.sparkles(c.W(0, 2.8, 0.2), 14); c.audio.chime(); } }
    ]
  });

  function relight(P) {
    P.candlesOut = false;
    P.flames.forEach((f) => {
      f.visible = true;
      R.popIn(f, 0.4);
    });
  }

  // ---------------------------------------------------------------- 6. 17/12 Cine (función 1)
  STOPS.push({
    id: 'cine17', chip: 'Doomsday', date: '17 DIC', emoji: '🍫', tier: 'movie',
    title: 'Cine · Doomsday (función 1)', tag: 'Peli juntos 🎬',
    desc: 'Primera función de Doomsday: luces de estreno, entradas, chocolates y nervios de película.',
    row: 4, x: -9, zOff: -8.5, fp: [10, 7, -0.6], zone: [6.5, 4.8, '#E6E8FA'], theme: 'night', labelY: 8.2,
    cam: { t: [0, 2.4, 2.4], o: [-2.2, 4.4, 12.5] },
    build(g, P) {
      at(g, box(9, 4.6, 4.6, '#A9AEE3', { r: 0.15 }), 0, 2.3, -1.2);
      at(g, box(5, 1.3, 4, '#C5C8F2', { r: 0.12 }), 0, 5.25, -1.2);
      at(g, box(2.6, 0.9, 3.4, '#DADCF8', { r: 0.1 }), 0, 6.35, -1.2);
      P.star = at(g, star(0.45, '#FFE08A', { glow: [0.3, 1.1] }), 0, 7.35, -1.2);
      at(g, box(7.4, 1.25, 1.3, '#FFF4E6', { r: 0.1 }), 0, 3.75, 1.65);
      at(g, sign([{ t: 'DOOMSDAY', s: 110, w: 700, c: '#5B4BA0' }, { t: '★ Estreno · 17 DIC ★', s: 44, w: 600, c: '#D86A86' }], 6.6, 1.0, { bg: '#FFFDF6', radius: 22, ppu: 200 }), 0, 3.75, 2.32);
      P.bulbs = [];
      const bm = R.mat('#FFE9A8', { glow: [0.4, 1.5] });
      for (let i = 0; i < 15; i++) {
        const x = -3.5 + i * 0.5;
        P.bulbs.push(at(g, sphere(0.08, bm, { seg: 8, shadow: false }), x, 4.43, 2.25));
        P.bulbs.push(at(g, sphere(0.08, bm, { seg: 8, shadow: false }), x, 3.07, 2.25));
      }
      const door = R.mat('#FFE9C7', { emissive: '#FFD58A', glow: [0.2, 1.0] });
      for (const sx of [-1, 1]) at(g, box(0.95, 2.1, 0.06, door, { r: 0.03 }), sx * 0.55, 1.05, 1.13);
      // Boletería
      at(g, box(1.4, 2.3, 1.2, '#F6B6C8', { r: 0.12 }), -3.2, 1.15, 1.9);
      at(g, box(0.9, 0.6, 0.05, R.mat('#DDEFFF', { emissive: '#FFE9B0', glow: [0.1, 0.8] })), -3.2, 1.45, 2.51);
      at(g, box(1.6, 0.15, 1.4, '#D86A86', { r: 0.05 }), -3.2, 2.38, 1.9);
      at(g, sign([{ t: 'Boletería 🎟️', s: 36, w: 700, c: '#5B4BA0' }], 1.2, 0.32, { bg: '#FFF6EA', radius: 12, ppu: 200 }), -3.2, 2.0, 2.52);
      const posterDraw = (g2, w, h) => {
        const gr = g2.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, '#3F4B7A');
        gr.addColorStop(1, '#9A8CC9');
        g2.fillStyle = gr;
        g2.beginPath();
        g2.roundRect(6, 6, w - 12, h - 12, 14);
        g2.fill();
        g2.fillStyle = '#FFF3C4';
        g2.beginPath();
        g2.arc(w / 2, h * 0.36, w * 0.2, 0, PI * 2);
        g2.fill();
        g2.strokeStyle = '#F7A8C0';
        g2.lineWidth = 6;
        g2.beginPath();
        g2.moveTo(w * 0.62, h * 0.1);
        g2.lineTo(w * 0.48, h * 0.3);
        g2.lineTo(w * 0.58, h * 0.32);
        g2.lineTo(w * 0.44, h * 0.55);
        g2.stroke();
      };
      for (const x of [2.55, 3.75]) {
        at(g, box(1.0, 1.4, 0.06, C.gold, { r: 0.03 }), x, 1.6, 1.12);
        at(g, sign([{ t: '', s: 10 }, { t: 'DOOMSDAY', s: 30, w: 700, c: '#FFFFFF' }, { t: '17 · 12', s: 26, c: '#FFE7A3' }], 0.9, 1.3, { ppu: 200, draw: posterDraw, dy: 70 }), x, 1.6, 1.16);
      }
      // Caja gigante de bombones en el techo
      const pb = at(g, new T.Group(), 3.0, 4.6, -1.2);
      at(pb, cyl(0.85, 0.65, 1.4, stripeMat(), 24), 0, 0.7, 0);
      const prnd = R.rng(8);
      for (let i = 0; i < 16; i++) at(pb, sphere(0.22, ['#7A4A3A', '#9C5F45', '#5E3A2E', '#F7A8C0'][i % 4], { seg: 10 }), (prnd() - 0.5) * 1.2, 1.45 + prnd() * 0.35, (prnd() - 0.5) * 1.2);
      clickable(pb, (c) => STOPS[6].actions[1].run(c));
      // Alfombra roja y cordones
      at(g, box(2.2, 0.03, 4.6, '#E9879F'), 0, 0.02, 3.6);
      for (const sx of [-1, 1]) {
        for (const z of [2.4, 4.0, 5.6]) {
          at(g, cyl(0.05, 0.07, 0.7, C.gold, 8), sx * 1.35, 0.35, z);
          at(g, sphere(0.08, C.gold, { seg: 8 }), sx * 1.35, 0.74, z);
        }
        for (const z of [3.2, 4.8]) at(g, box(0.05, 0.05, 1.6, '#C64F6F'), sx * 1.35, 0.6, z);
      }
      // Reflectores de estreno
      P.beams = [-1, 1].map((sx) => {
        const pv = at(g, new T.Group(), sx * 4.0, 4.6, -2.6);
        at(pv, cyl(0.3, 0.35, 0.4, '#8C7A8F', 12), 0, 0.2, 0);
        const geo = R.geo('beam', () => {
          const cg = new T.ConeGeometry(1.4, 14, 20, 1, true);
          cg.translate(0, -7, 0);
          cg.rotateX(PI);
          return cg;
        });
        const beam = at(pv, new T.Mesh(geo, R.basic('#FFF3C4', { opacity: 0.12, side: T.DoubleSide })), 0, 0.3, 0);
        beam.raycast = () => { };
        return pv;
      });
      P.show = 0;
      P.update = (dt, t) => {
        P.star.rotation.y += dt;
        const speed = P.show > 0 ? 14 : 5;
        P.show = Math.max(0, P.show - dt);
        P.bulbs.forEach((b, i) => b.scale.setScalar(((i >> 1) + Math.floor(t * speed)) % 3 === 0 ? 1.4 : 0.85));
        P.beams.forEach((b, i) => {
          const sp = P.show > 0 ? 1.6 : 0.6;
          b.rotation.z = Math.sin(t * sp + i * 2) * 0.45;
          b.rotation.x = -0.25 + Math.cos(t * sp * 0.8 + i) * 0.2;
        });
      };
    },
    async arrive(c) {
      const P = c.P;
      await c.goBoth([-0.5, 4.3], [0.5, 4.3]);
      c.face(c.A, PI);
      c.face(c.J, PI);
      P.show = 4;
      c.say(c.A, '¡Por fin llegó el estreno! 🤩', 2200);
      c.act(c.A, 'jump', 1);
      await c.wait(1700);
      await STOPS[6].actions[0].run(c);
      await c.wait(400);
      await STOPS[6].actions[1].run(c);
      await c.wait(1500);
    },
    actions: [
      {
        icon: '🎟️', label: 'Comprar entradas', run: async (c) => {
          await c.go(c.J, -2.6, 3.1);
          c.face(c.J, PI);
          c.act(c.J, 'give', 0.9);
          c.audio.pop();
          await c.wait(900);
          c.J.hold(ticketsItem());
          c.fx.sparkles(c.head(c.J, -0.8), 10);
          await c.go(c.J, 0.5, 4.3);
          c.faceEach();
          c.say(c.J, 'Dos entradas: tú y yo, como siempre 🎟️', 2200);
          c.act(c.J, 'give', 1.2);
          await c.wait(1200);
          c.J.drop('R');
          c.A.hold(ticketsItem(), 'L');
          c.act(c.A, 'laugh', 1.2);
          c.audio.chime();
        }
      },
      {
        icon: '🍫', label: 'Chocolates', run: async (c) => {
          c.say(c.A, 'Yo quiero unos chocolates amorr!', 1600);
          c.act(c.A, 'cheer', 1.4);
          c.fx.chocolates(c.W(3.0, 6.4, -1.2), 30, 0);
          c.audio.pop();
          setTimeout(() => c.audio.pop(), 150);
          await c.wait(1200);
          c.act(c.J, 'give', 1.2);
          if (!c.A.heldR) c.A.hold(chocolateItem());
          c.act(c.A, 'eat', 1.8);
        }
      },
      {
        icon: '🔦', label: 'Luces de estreno', run: async (c) => {
          c.P.show = 5;
          c.fx.sparkles(c.W(0, 4.5, 2.2), 30, { speed: 4 });
          c.audio.chime();
          c.faceCam();
          c.act(c.A, 'peace', 1.8);
          c.act(c.J, 'wave', 1.8);
        }
      }
    ]
  });

  // ---------------------------------------------------------------- 7. 20/12 Cine (función 2)
  function drawScreen(g, w, h, mode, t) {
    const gr = g.createLinearGradient(0, 0, w, h);
    if (mode === 'play') {
      const k = (Math.sin(t * 0.8) + 1) / 2;
      gr.addColorStop(0, `hsl(${250 + k * 40}, 45%, ${30 + k * 10}%)`);
      gr.addColorStop(1, `hsl(${320 + k * 20}, 55%, ${45 + k * 8}%)`);
    } else {
      gr.addColorStop(0, '#2E3460');
      gr.addColorStop(1, '#4B4F8A');
    }
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    const srnd = R.rng(4);
    for (let i = 0; i < 40; i++) {
      const x = (srnd() * w + (mode === 'play' ? t * 60 * (0.3 + srnd()) : 0)) % w;
      const y = srnd() * h;
      g.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * Math.abs(Math.sin(t * 2 + i))})`;
      g.fillRect(x, y, 2.5, 2.5);
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (mode === 'play') {
      g.fillStyle = 'rgba(255,240,200,0.18)';
      g.beginPath();
      const bx = (Math.sin(t * 1.3) * 0.5 + 0.5) * w;
      g.moveTo(bx - 40, 0);
      g.lineTo(bx + 40, 0);
      g.lineTo(w / 2 + 120, h);
      g.lineTo(w / 2 - 120, h);
      g.fill();
      for (let i = 0; i < 3; i++) {
        const r = ((t * 70 + i * 60) % 180);
        g.strokeStyle = `rgba(255,190,210,${1 - r / 180})`;
        g.lineWidth = 4;
        g.beginPath();
        g.arc(w * 0.5, h * 0.55, r, 0, PI * 2);
        g.stroke();
      }
      const s = 1 + Math.sin(t * 3) * 0.06;
      g.save();
      g.translate(w / 2, h * 0.45);
      g.scale(s, s);
      g.font = '700 62px Fredoka, sans-serif';
      g.lineWidth = 8;
      g.strokeStyle = '#3B2E5A';
      g.strokeText('DOOMSDAY', 0, 0);
      g.fillStyle = '#FFF3C4';
      g.fillText('DOOMSDAY', 0, 0);
      g.restore();
      if (Math.sin(t * 7) > 0.97) {
        g.fillStyle = 'rgba(255,255,255,0.5)';
        g.fillRect(0, 0, w, h);
      }
    } else if (mode === 'end') {
      g.fillStyle = '#FFF3C4';
      g.font = '700 46px Fredoka, sans-serif';
      g.fillText('Fin… ¿o continuará? 👀', w / 2, h / 2);
    } else {
      g.fillStyle = '#FFF3C4';
      g.font = '700 44px Fredoka, sans-serif';
      g.fillText('Doomsday', w / 2, h * 0.42);
      g.font = '500 28px Fredoka, sans-serif';
      g.fillStyle = '#F7C6DA';
      g.fillText('Función 2 · 20 de diciembre', w / 2, h * 0.6);
      g.font = '500 24px Fredoka, sans-serif';
      g.fillText('●  ●  ●'.slice(0, 1 + (Math.floor(t * 2) % 3) * 3), w / 2, h * 0.75);
    }
  }

  // Tráiler de Doomsday en la pantalla del cine. El iframe de YouTube vive en una capa
  // CSS3D detrás del lienzo; la pantalla se vuelve un "agujero" transparente para que
  // se vea a través y la pareja y las butacas lo tapen como en una sala de verdad.
  const TRAILER_ID = 'ygcH16d4v2w';
  const CINE_VIEW = { t: [0, 2.9, -1.8], o: [0, 1.7, 12.5] };
  const holeMat = new T.MeshBasicMaterial({ color: 0x000000, opacity: 0, blending: T.NoBlending, fog: false });
  holeMat.userData.outlineParameters = { visible: false };

  function startTrailer(P) {
    stopTrailer(P);
    const el = document.createElement('div');
    el.className = 'cine-video';
    const host = document.createElement('div');
    el.appendChild(host);
    const obj = new THREEX.CSS3DObject(el);
    obj.position.copy(P.screen.position);
    obj.scale.setScalar(7.2 / 1280);
    P.screen.parent.add(obj);
    P.screen.material = holeMat;
    const v = { obj, player: null, ended: false, failed: false, paused: false };
    v.send = (func) => v.player && v.player[func] && v.player[func]();
    P.video = v;
    R.loadYouTube()
      .then((YT) => {
        if (P.video !== v) return;
        v.player = new YT.Player(host, {
          videoId: TRAILER_ID,
          width: '100%',
          height: '100%',
          playerVars: { autoplay: 1, controls: 0, rel: 0, playsinline: 1 },
          events: {
            onReady: (e) => e.target.playVideo(),
            onStateChange: (e) => {
              v.state = e.data;
              if (e.data === YT.PlayerState.ENDED) v.ended = true;
            },
            onError: () => (v.failed = true)
          }
        });
      })
      .catch(() => (v.failed = true));
  }

  function stopTrailer(P) {
    const v = P.video;
    if (!v) return;
    if (v.player && v.player.destroy) v.player.destroy();
    v.obj.removeFromParent();
    v.obj.element.remove();
    P.screen.material = P.screenMat;
    P.video = null;
  }

  // Reacciones de la pareja mientras corre el tráiler
  const movieReactions = [
    (c) => STOPS[7].actions[2].run(c),
    (c) => {
      c.say(c.J, 'Esa parte estuvo épica 🔥', 2000);
      c.act(c.J, 'cheer', 1.2);
    },
    (c) => STOPS[7].actions[3].run(c),
    (c) => {
      c.say(c.A, 'Pásame otro chocolate 🍫', 2000);
      if (!c.A.heldR) c.A.hold(chocolateItem());
      c.act(c.A, 'eat', 1.8);
    }
  ];

  STOPS.push({
    id: 'cine20', chip: 'Doomsday', date: '20 DIC', emoji: '🎬', tier: 'movie',
    title: 'Cine · Doomsday (función 2)', tag: 'Peli juntos 🎬',
    desc: '¡Otra vez Doomsday! Segunda función con más chocolates, butacas cómodas y una pantalla gigante para los dos.',
    row: 4, x: 10, zOff: -8.5, fp: [12, 7.5, -0.6], zone: [7, 5, '#E3E6FA'], theme: 'night', labelY: 7.4,
    cam: { t: [0, 2.3, -0.4], o: [2.8, 4.0, 10.5] },
    build(g, P) {
      at(g, box(7.8, 4.5, 0.4, '#6F72A8', { r: 0.15 }), 0, 3.6, -3.0);
      for (const sx of [-1, 1]) at(g, box(0.4, 1.4, 0.4, '#6F72A8'), sx * 3.0, 0.7, -3.0);
      at(g, box(8.2, 0.4, 0.6, '#D86A86', { r: 0.1 }), 0, 6.0, -2.9);
      const cv = document.createElement('canvas');
      cv.width = 560;
      cv.height = 300;
      P.screenCtx = cv.getContext('2d');
      P.screenTex = new T.CanvasTexture(cv);
      P.screenTex.colorSpace = T.SRGBColorSpace;
      const sm = new T.MeshBasicMaterial({ map: P.screenTex });
      sm.userData.outlineParameters = { visible: false };
      P.screenMat = sm;
      P.screen = at(g, new T.Mesh(new T.PlaneGeometry(7.2, 3.86), sm), 0, 3.6, -2.79);
      clickable(P.screen, (c) => STOPS[7].actions[0].run(c));
      P.mode = 'idle';
      P.drawT = 0;
      for (const z of [0, 1.5]) for (const x of [-1.65, -0.55, 0.55, 1.65]) seat(g, x, z);
      // Puesto de chocolates
      const stand = at(g, new T.Group(), -4.6, 0, 0.8);
      at(stand, box(1.2, 1.0, 0.8, '#FFE7A3', { r: 0.08 }), 0, 0.7, 0);
      at(stand, box(0.95, 0.7, 0.6, R.mat('#FFFFFF', { opacity: 0.35, noOutline: true })), 0, 1.55, 0);
      const srnd = R.rng(12);
      for (let i = 0; i < 14; i++) at(stand, sphere(0.08, i % 3 ? '#7A4A3A' : '#F7A8C0', { seg: 8 }), (srnd() - 0.5) * 0.8, 1.25 + srnd() * 0.25, (srnd() - 0.5) * 0.5);
      at(stand, sign([{ t: 'Chocolates 🍫', s: 34, w: 700, c: '#C9587A' }], 1.16, 0.4, { bg: '#FFF6EA', radius: 14, ppu: 200 }), 0, 0.75, 0.41);
      clickable(stand, (c) => STOPS[7].actions[1].run(c));
      // Proyector con haz de luz
      at(g, cyl(0.06, 0.08, 2.6, '#8C7A8F', 8), 4.6, 1.3, 2.6);
      const proj = at(g, box(0.6, 0.4, 0.8, '#8C7A8F', { r: 0.06 }), 4.6, 2.8, 2.6);
      proj.lookAt(new T.Vector3(10, 2.8, 16.5));
      P.beam = new T.Group();
      at(g, P.beam, 4.6, 2.85, 2.6);
      const len = Math.hypot(4.6, 0.75, 5.39);
      const bg = new T.ConeGeometry(1.9, len, 24, 1, true);
      bg.translate(0, -len / 2, 0);
      bg.rotateX(-PI / 2);
      const beam = new T.Mesh(bg, R.basic('#FFF3C4', { opacity: 0.1, side: T.DoubleSide, unique: true }));
      beam.raycast = () => { };
      P.beam.add(beam);
      P.beam.visible = false;
      P.beamAim = new T.Vector3(0, 3.6, -2.79);
      // Lucecitas sobre la pantalla
      P.bulbs = [];
      for (let i = 0; i < 13; i++) P.bulbs.push(at(g, sphere(0.08, R.mat('#FFE9A8', { glow: [0.4, 1.4] }), { seg: 8, shadow: false }), -3.6 + i * 0.6, 6.25, -2.6));
      P.update = (dt, t, env, st) => {
        P.drawT -= dt;
        if (P.drawT <= 0) {
          P.drawT = P.mode === 'play' ? 1 / 24 : 0.4;
          drawScreen(P.screenCtx, cv.width, cv.height, P.mode, t);
          P.screenTex.needsUpdate = true;
        }
        if (!P.aimed) {
          P.beam.lookAt(st.W(P.beamAim.x, P.beamAim.y, P.beamAim.z));
          P.aimed = true;
        }
        P.bulbs.forEach((b, i) => b.scale.setScalar(0.85 + 0.3 * Math.max(0, Math.sin(t * 2.5 + i))));
      };
    },
    reset(P) {
      stopTrailer(P);
      P.mode = 'idle';
      P.beam.visible = false;
    },
    async arrive(c) {
      await c.goBoth([-2.7, 2.6], [2.7, 2.6]);
      await c.goBoth([-2.7, 0.78], [2.7, 0.78]);
      await c.goBoth([-0.55, 0.78], [0.55, 0.78]);
      c.A.setBase('sit');
      c.J.setBase('sit');
      c.face(c.A, PI);
      c.face(c.J, PI);
      await Promise.all([c.slide(c.A, -0.55, 1.5), c.slide(c.J, 0.55, 1.5)]);
      c.A.hold(chocolateItem());
      c.say(c.J, '¡Segunda función! 🎬', 2000);
      await c.wait(1700);
      c.say(c.A, '¡Con más chocolates! 🍫', 2000);
      await c.wait(1200);
      await STOPS[7].actions[0].run(c);
    },
    actions: [
      {
        icon: '▶️', label: 'Ver / pausar la película', run: async (c) => {
          const P = c.P;
          if (P.mode === 'play') {
            const v = P.video;
            if (!v) return;
            v.paused = !v.paused;
            v.send(v.paused ? 'pauseVideo' : 'playVideo');
            c.ui.toast(v.paused ? '⏸ Película en pausa' : '▶️ ¡Seguimos viendo!');
            return;
          }
          P.mode = 'play';
          P.beam.visible = true;
          c.audio.chime();
          // Por file:// YouTube no deja reproducir: ahí queda la pantalla animada de siempre
          const trailer = location.protocol !== 'file:';
          try {
            if (trailer) {
              startTrailer(P);
              P.beam.visible = false;
              c.audio.stopBgm();
              c.view(CINE_VIEW);
            }
            c.say(c.J, 'Shhh… ¡ya empieza! 🤫', 2200);
            c.act(c.A, 'eat', 3);
            await c.wait(3200);
            c.act(c.J, 'eat', 2);
            await c.wait(1800);
            if (trailer) {
              // Hasta que termine el tráiler (o lo terminen), con reacciones de vez en cuando
              let sec = 0;
              while (P.video && !P.video.ended && !P.video.failed && sec < 300) {
                await c.wait(1000);
                if (P.video && !P.video.paused && ++sec % 16 === 0) movieReactions[(sec / 16 - 1) % movieReactions.length](c);
              }
            } else {
              await STOPS[7].actions[2].run(c);
              await c.wait(2600);
            }
          } finally {
            stopTrailer(P);
            c.view(null);
            if (c.audio.enabled) c.audio.startBgm();
          }
          P.mode = 'end';
          P.beam.visible = false;
          c.say(c.J, '¿La próxima peli también conmigo? 😉', 2600);
          c.act(c.A, 'laugh', 1.6);
          c.fx.hearts(c.mid(2), 6);
          c.audio.hearts();
          await c.wait(2400);
        }
      },
      {
        icon: '🍫', label: 'Más chocolates', run: async (c) => {
          c.fx.chocolates(c.W(-4.6, 1.9, 0.8), 18, 0);
          c.fx.chocolates(c.mid(1.6), 10, 0);
          if (!c.A.heldR) c.A.hold(chocolateItem());
          c.act(c.A, 'eat', 1.8);
          c.act(c.J, 'eat', 1.8);
          c.audio.pop();
        }
      },
      {
        icon: '😱', label: '¡Escena épica!', run: async (c) => {
          c.fx.sparkles(c.W(0, 3.6, -2.5), 40, { speed: 5 });
          c.fx.chocolates(c.mid(1.6), 14, 0);
          c.act(c.A, 'cheer', 1.4);
          c.act(c.J, 'cheer', 1.4);
          c.say(c.A, '¡¡Wooow!! 😱', 1600);
          c.audio.pop();
        }
      },
      {
        icon: '🤗', label: 'Abrazo de cine', run: async (c) => {
          c.A.leanTo(c.J.root.position);
          c.J.leanTo(c.A.root.position);
          c.act(c.A, 'lean', 3);
          c.act(c.J, 'lean', 3);
          c.fx.hearts(c.mid(2), 7);
          c.audio.hearts();
        }
      },
      {
        icon: '⏹', label: 'Terminar la función', run: async (c) => {
          if (c.P.video) c.P.video.ended = true;
        }
      }
    ]
  });

  // ---------------------------------------------------------------- 8. Continuará
  STOPS.push({
    id: 'final', chip: 'Continuará…', date: '♥', emoji: '💞', tier: 'end',
    title: 'Continuará…', tag: 'Lo mejor está por venir',
    desc: 'Este diciembre es solo un pedacito de nuestra ruta. Lo que sigue lo seguimos escribiendo juntos.',
    row: 5, x: -2, zOff: -7, fp: [8, 6, -0.4], zone: [6, 4.2, '#FDE6EE'], theme: 'dawn', labelY: 5.8,
    cam: { t: [0, 1.8, 3.0], o: [0, 3.8, 10] },
    build(g, P) {
      at(g, cyl(1.2, 1.4, 0.6, '#FFF1E0', 24), 0, 0.3, 0);
      P.heart = at(g, heart(2.0, '#F49CB2', 0.35), 0, 1.85, 0);
      for (const sx of [-1, 1]) at(g, cyl(0.06, 0.06, 2.4, C.woodDark, 8), sx * 2.1, 3.0, -0.8);
      at(g, sign([{ t: 'Continuará…', s: 92, w: 700, c: '#D9577D' }, { t: 'y lo mejor está por venir ♥', s: 44, c: '#6A5A8E' }], 4.6, 1.1, { bg: '#FFF6EA', border: C.gold, borderW: 8, radius: 30, ppu: 180 }), 0, 4.2, -0.75);
      const rnd = R.rng(31);
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * PI * 2;
        const r = 1.8 + rnd() * 0.5;
        at(g, sphere(0.11, R.PASTELS[i % 6], { seg: 8 }), Math.cos(a) * r, 0.12, Math.sin(a) * r * 0.8);
      }
      puffTree(g, -3.4, -1.0, 1);
      puffTree(g, 3.4, -1.2, 0.9, ['#A8DDB5', '#B9E4C5', '#9FD6B0']);
      clickable(P.heart, (c) => STOPS[8].actions[0].run(c));
      P.update = (dt, t, env, st) => {
        P.heart.rotation.y = Math.sin(t * 0.8) * 0.4;
        P.heart.scale.setScalar(1 + Math.max(0, Math.sin(t * 4)) * 0.06);
        if (Math.random() < dt * 2) env.fx.sparkles(st.W((Math.random() - 0.5) * 6, 0.5 + Math.random() * 3, (Math.random() - 0.5) * 3), 1, { speed: 0.4 });
      };
    },
    async arrive(c) {
      await c.goBoth([-0.42, 3.3], [0.42, 3.3]);
      await hug(c, 2600);
      c.fx.hearts(c.W(0, 3, 0), 16, { spread: 2, size: 0.3 });
      c.ui.banner('Continuará… ♥', 'Gracias por caminar conmigo, Anita. Lo que sigue lo escribimos juntos ♥', 4600);
      c.faceCam();
      c.act(c.A, 'wave', 1.8);
      c.act(c.J, 'wave', 1.8);
      await c.wait(2000);
    },
    actions: [
      { icon: '💞', label: 'Abrazo', run: async (c) => { await hug(c, 2400); c.fx.hearts(c.W(0, 3, 0), 12, { spread: 2, size: 0.3 }); } },
      { icon: '💌', label: 'Leer la cartita', run: async (c) => { c.ui.letter(); c.audio.chime(); } },
      { icon: '🔁', label: 'Volver a empezar', run: async (c) => c.ui.goTo(0) }
    ]
  });

  R.STOPS = STOPS;
})();
