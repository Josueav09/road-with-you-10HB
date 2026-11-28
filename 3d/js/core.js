/* ==========================================================================
   Nuestra Ruta 3D — utilidades compartidas
   Materiales toon pastel, geometrías cacheadas, carteles con texto, tweens.
   ========================================================================== */
(function () {
  const T = THREE;
  const X = window.THREEX;
  const R = (window.Ruta = window.Ruta || {});

  R.C = {
    ink: '#4D3D35', cream: '#FFF6EA', white: '#FFFDF9', pink: '#F7A8C0', rose: '#EE8AA6',
    blush: '#FAD2DF', lavender: '#CDBDF2', lilac: '#E4DBFB', mint: '#BFE6CF', sage: '#A7D3B8',
    sky: '#BFE0F5', peach: '#FFD2B3', butter: '#FFE7A3', coral: '#F29B86', wood: '#D9B38C',
    woodDark: '#A97C5B', gold: '#F4C96B', navy: '#5D6597'
  };
  R.PASTELS = ['#F7A8C0', '#CDBDF2', '#BFE6CF', '#BFE0F5', '#FFD2B3', '#FFE7A3', '#F29B86', '#B8E3E0'];

  // Sombreado toon de 3 tonos: da el acabado "ilustración" en lugar de plástico
  const gradientMap = new T.DataTexture(new Uint8Array([150, 205, 255]), 3, 1, T.RedFormat);
  gradientMap.minFilter = gradientMap.magFilter = T.NearestFilter;
  gradientMap.needsUpdate = true;

  // Materiales que brillan de noche (ventanas, faroles, focos)
  R.glowMats = [];

  const matCache = new Map();
  R.mat = function (color, o = {}) {
    const key = [color, o.emissive, o.ei, o.noOutline, o.side, o.opacity, o.glow].join('|');
    if (!o.unique && matCache.has(key)) return matCache.get(key);
    const m = new T.MeshToonMaterial({ color, gradientMap });
    if (o.emissive) {
      m.emissive.set(o.emissive);
      m.emissiveIntensity = o.ei ?? 1;
    }
    if (o.glow) {
      // o.glow = [intensidad de día, intensidad de noche]
      m.emissive.set(o.emissive || color);
      R.glowMats.push({ mat: m, day: o.glow[0], night: o.glow[1] });
    }
    if (o.side) m.side = o.side;
    if (o.opacity != null) {
      m.transparent = true;
      m.opacity = o.opacity;
    }
    if (o.noOutline) m.userData.outlineParameters = { visible: false };
    if (!o.unique) {
      m.userData.shared = true;
      matCache.set(key, m);
    }
    return m;
  };

  R.basic = function (color, o = {}) {
    const key = 'basic|' + [color, o.opacity, o.side, o.additive].join('|');
    if (!o.unique && matCache.has(key)) return matCache.get(key);
    const m = new T.MeshBasicMaterial({ color });
    if (o.opacity != null) {
      m.transparent = true;
      m.opacity = o.opacity;
      m.depthWrite = false;
    }
    if (o.side) m.side = o.side;
    if (o.additive) m.blending = T.AdditiveBlending;
    m.userData.outlineParameters = { visible: false };
    if (!o.unique) {
      m.userData.shared = true;
      matCache.set(key, m);
    }
    return m;
  };

  const M = (c, o) => (typeof c === 'string' ? R.mat(c, o) : c);

  const geoCache = new Map();
  R.geo = function (key, make) {
    if (!geoCache.has(key)) geoCache.set(key, make());
    return geoCache.get(key);
  };

  R.mesh = function (g, m, shadow = true) {
    const x = new T.Mesh(g, m);
    x.castShadow = shadow;
    x.receiveShadow = true;
    return x;
  };

  R.box = (w, h, d, c, o = {}) =>
    R.mesh(
      R.geo(`box${w},${h},${d},${o.r || 0}`, () =>
        o.r ? new X.RoundedBoxGeometry(w, h, d, 3, o.r) : new T.BoxGeometry(w, h, d)
      ),
      M(c, o),
      o.shadow !== false
    );
  R.cyl = (rt, rb, h, c, seg = 20, o = {}) =>
    R.mesh(R.geo(`cyl${rt},${rb},${h},${seg}`, () => new T.CylinderGeometry(rt, rb, h, seg)), M(c, o), o.shadow !== false);
  R.sphere = (r, c, o = {}) =>
    R.mesh(R.geo(`sph${r},${o.seg || 18}`, () => new T.SphereGeometry(r, o.seg || 18, Math.round((o.seg || 18) * 0.7))), M(c, o), o.shadow !== false);
  R.ico = (r, c, o = {}) =>
    R.mesh(R.geo(`ico${r},${o.detail ?? 1}`, () => new T.IcosahedronGeometry(r, o.detail ?? 1)), M(c, o), o.shadow !== false);
  R.cone = (r, h, c, seg = 16, o = {}) =>
    R.mesh(R.geo(`cone${r},${h},${seg}`, () => new T.ConeGeometry(r, h, seg)), M(c, o), o.shadow !== false);
  R.capsule = (r, len, c, o = {}) =>
    R.mesh(R.geo(`cap${r},${len}`, () => new T.CapsuleGeometry(r, len, 4, 12)), M(c, o), o.shadow !== false);
  R.torus = (r, tube, c, arc = Math.PI * 2, o = {}) =>
    R.mesh(R.geo(`tor${r},${tube},${arc}`, () => new T.TorusGeometry(r, tube, 8, 24, arc)), M(c, o), o.shadow !== false);

  /** Coloca un objeto dentro de un padre: R.at(padre, obj, x, y, z, rx, ry, rz, escala) */
  R.at = function (parent, obj, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s) {
    obj.position.set(x, y, z);
    obj.rotation.set(rx, ry, rz);
    if (s != null) {
      if (typeof s === 'number') obj.scale.setScalar(s);
      else obj.scale.set(s[0], s[1], s[2]);
    }
    parent.add(obj);
    return obj;
  };

  /** Prisma triangular (techos): ancho w en X, alto h, fondo d; base en y=0 */
  R.prism = function (w, h, d, c, o = {}) {
    const g = R.geo(`prism${w},${h},${d}`, () => {
      const s = new T.Shape();
      s.moveTo(-d / 2, 0);
      s.lineTo(d / 2, 0);
      s.lineTo(0, h);
      s.lineTo(-d / 2, 0);
      const eg = new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
      eg.rotateY(Math.PI / 2);
      eg.translate(-w / 2, 0, 0);
      return eg;
    });
    return R.mesh(g, M(c, o));
  };

  /** Extruye un perfil (en el plano Z/Y) a lo largo del eje X */
  R.extrudeX = function (key, shape, length, c, o = {}) {
    const g = R.geo(key, () => {
      const eg = new T.ExtrudeGeometry(shape, {
        depth: length, bevelEnabled: !!o.bevel, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2, curveSegments: 18
      });
      eg.rotateY(Math.PI / 2);
      eg.translate(-length / 2, 0, 0);
      return eg;
    });
    return R.mesh(g, M(c, o));
  };

  R.heartShape = function () {
    const s = new T.Shape();
    s.moveTo(0, -0.5);
    s.bezierCurveTo(-0.15, -0.34, -0.62, -0.08, -0.56, 0.22);
    s.bezierCurveTo(-0.5, 0.52, -0.12, 0.56, 0, 0.3);
    s.bezierCurveTo(0.12, 0.56, 0.5, 0.52, 0.56, 0.22);
    s.bezierCurveTo(0.62, -0.08, 0.15, -0.34, 0, -0.5);
    return s;
  };
  R.heartGeo = (size, depth) =>
    R.geo(`heart${size},${depth}`, () => {
      const g = new T.ExtrudeGeometry(R.heartShape(), {
        depth, bevelEnabled: true, bevelThickness: depth * 0.45, bevelSize: depth * 0.45, bevelSegments: 3, curveSegments: 18
      });
      g.center();
      g.scale(size, size, size);
      return g;
    });
  R.heart = (size, c, depth = 0.3) => R.mesh(R.heartGeo(size, depth), M(c));

  /**
   * Cartel plano con texto dibujado en canvas.
   * lines: [{ t: 'texto', s: tamaño px, f: fuente, c: color, w: peso }]
   */
  R.sign = function (lines, w, h, o = {}) {
    const ppu = o.ppu || 120;
    const cw = Math.round(w * ppu);
    const ch = Math.round(h * ppu);
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const g = c.getContext('2d');
    const pad = o.pad ?? 8;
    if (o.bg) {
      g.beginPath();
      g.roundRect(pad, pad, cw - 2 * pad, ch - 2 * pad, o.radius ?? 30);
      g.fillStyle = o.bg;
      g.fill();
      if (o.border) {
        g.lineWidth = o.borderW || 8;
        g.strokeStyle = o.border;
        g.stroke();
      }
    }
    if (o.draw) o.draw(g, cw, ch);
    const total = lines.reduce((a, l) => a + l.s * 1.18, 0);
    let y = ch / 2 - total / 2 + (o.dy || 0);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const l of lines) {
      g.font = `${l.w || 600} ${l.s}px ${l.f || 'Fredoka'}, 'Segoe UI Emoji', 'Malgun Gothic', sans-serif`;
      y += (l.s * 1.18) / 2;
      if (l.stroke) {
        g.lineWidth = l.stroke;
        g.strokeStyle = l.sc || '#fff';
        g.lineJoin = 'round';
        g.strokeText(l.t, cw / 2, y);
      }
      g.fillStyle = l.c || R.C.ink;
      g.fillText(l.t, cw / 2, y);
      y += (l.s * 1.18) / 2;
    }
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    const mat = new T.MeshBasicMaterial({ map: tex, transparent: true, side: o.double ? T.DoubleSide : T.FrontSide });
    mat.userData.outlineParameters = { visible: false };
    const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    m.userData.canvas = c;
    m.userData.tex = tex;
    return m;
  };

  // Generador pseudoaleatorio con semilla (el mapa siempre sale igual)
  R.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  R.ease = {
    linear: (k) => k,
    inOut: (k) => 0.5 - Math.cos(Math.PI * k) / 2,
    out: (k) => 1 - Math.pow(1 - k, 3),
    back: (k) => {
      const c1 = 1.70158, c3 = c1 + 1;
      return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
    },
    elastic: (k) => (k === 0 || k === 1 ? k : Math.pow(2, -10 * k) * Math.sin((k * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1)
  };

  R.lerpAngle = function (a, b, k) {
    let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (d < -Math.PI) d += Math.PI * 2;
    return a + d * k;
  };

  // Tweens mínimos: R.tween(duración, k => {...}, easing) devuelve una promesa
  const tweens = [];
  R.tween = (dur, onUpdate, ease = R.ease.inOut) =>
    new Promise((res) => tweens.push({ t: 0, dur, onUpdate, ease, res }));
  R.updateTweens = function (dt) {
    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      tw.t += dt;
      const k = Math.min(1, tw.t / tw.dur);
      tw.onUpdate(tw.ease(k));
      if (k >= 1) {
        tweens.splice(i, 1);
        tw.res();
      }
    }
  };

  /** API oficial de YouTube (tráiler del cine y música de fondo): se carga una sola vez */
  let ytApi = null;
  R.loadYouTube = function () {
    if (!ytApi) {
      ytApi = new Promise((res, rej) => {
        if (window.YT && YT.Player) return res(YT);
        window.onYouTubeIframeAPIReady = () => res(YT);
        const s = document.createElement('script');
        s.src = 'https://www.youtube.com/iframe_api';
        s.onerror = () => {
          ytApi = null;
          rej(new Error('No se pudo cargar YouTube'));
        };
        document.head.appendChild(s);
      });
    }
    return ytApi;
  };

  /** Aparece un objeto con rebote desde escala 0 */
  R.popIn = function (obj, dur = 0.6, to = 1, delay = 0) {
    obj.visible = true;
    obj.scale.setScalar(0.0001);
    const go = () => R.tween(dur, (k) => obj.scale.setScalar(Math.max(0.0001, k * to)), R.ease.back);
    return delay ? new Promise((r) => setTimeout(r, delay * 1000)).then(go) : go();
  };
})();
