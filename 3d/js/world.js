/* ==========================================================================
   Nuestra Ruta 3D — el mundo
   Isla-diorama, camino serpenteante (filas en zigzag como un mapa ilustrado),
   decoración procedural (árboles, flores, faroles), nubes y estrellas.
   ========================================================================== */
(function () {
  const T = THREE;
  const R = window.Ruta;

  const ROWS = [-44, -26, -8, 10, 28, 46];
  const HALF_W = 20;
  const TURN_R = 9;
  const ROAD_HW = 1.3;
  const DASH_GAP = 1.6;

  function wav(x, i) {
    const f = 1 - Math.pow(x / HALF_W, 2);
    return 0.9 * Math.sin(x * 0.3 + i * 1.7) * Math.max(0, f);
  }

  function buildCurve() {
    const pts = [];
    ROWS.forEach((z, i) => {
      const dir = i % 2 === 0 ? 1 : -1;
      const x0 = -HALF_W * dir;
      const last = i === ROWS.length - 1;
      const x1 = last ? -2 : HALF_W * dir;
      const n = Math.round(Math.abs(x1 - x0) / 2.5);
      for (let k = 0; k <= n; k++) {
        const x = x0 + ((x1 - x0) * k) / n;
        pts.push(new T.Vector3(x, 0, z + wav(x, i)));
      }
      if (!last) {
        const cz = z + TURN_R;
        for (let a = 1; a < 12; a++) {
          const ang = -Math.PI / 2 + (Math.PI * a) / 12;
          pts.push(new T.Vector3(x1 + dir * TURN_R * Math.cos(ang), 0, cz + TURN_R * Math.sin(ang)));
        }
      }
    });
    const curve = new T.CatmullRomCurve3(pts, false, 'centripetal');
    curve.arcLengthDivisions = 4000;
    return curve;
  }

  function ribbon(curve, hw, y, mat, n = 1400) {
    const pos = new Float32Array((n + 1) * 2 * 3);
    const nor = new Float32Array((n + 1) * 2 * 3);
    const idx = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const p = curve.getPointAt(u);
      const t = curve.getTangentAt(u);
      const lx = t.z, lz = -t.x;
      const l = Math.hypot(lx, lz) || 1;
      pos.set([p.x + (lx / l) * hw, y, p.z + (lz / l) * hw, p.x - (lx / l) * hw, y, p.z - (lz / l) * hw], i * 6);
      nor.set([0, 1, 0, 0, 1, 0], i * 6);
      if (i < n) {
        const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
        idx.push(a, b, c, b, d, c);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.BufferAttribute(nor, 3));
    g.setIndex(idx);
    const m = new T.Mesh(g, mat);
    m.receiveShadow = true;
    return m;
  }

  /** InstancedMesh + "casco invertido" para contorno estilo dibujo */
  function instanced(scene, geo, mat, list, o = {}) {
    if (!list.length) return null;
    const mesh = new T.InstancedMesh(geo, mat, list.length);
    const hull = o.hull ? new T.InstancedMesh(geo, R.basic('#5A4840', { side: T.BackSide }), list.length) : null;
    const m4 = new T.Matrix4();
    const q = new T.Quaternion();
    const e = new T.Euler();
    const s = new T.Vector3();
    const col = new T.Color();
    list.forEach((it, i) => {
      e.set(it.rx || 0, it.ry || 0, it.rz || 0);
      q.setFromEuler(e);
      if (typeof it.s === 'number') s.setScalar(it.s);
      else s.set(it.s[0], it.s[1], it.s[2]);
      m4.compose(it.p, q, s);
      mesh.setMatrixAt(i, m4);
      if (it.c) mesh.setColorAt(i, col.set(it.c));
      if (hull) {
        s.multiplyScalar(1 + o.hull);
        m4.compose(it.p, q, s);
        hull.setMatrixAt(i, m4);
      }
    });
    mesh.castShadow = o.shadow !== false;
    mesh.receiveShadow = true;
    scene.add(mesh);
    if (hull) scene.add(hull);
    return mesh;
  }

  R.buildWorld = function (scene) {
    const curve = buildCurve();
    const L = curve.getLength();
    const samples = [];
    for (let i = 0; i <= 1500; i++) samples.push(curve.getPointAt(i / 1500));
    const distToRoad = (x, z) => {
      let best = Infinity;
      for (const p of samples) {
        const d = (p.x - x) ** 2 + (p.z - z) ** 2;
        if (d < best) best = d;
      }
      return Math.sqrt(best);
    };

    const bounds = { x0: -(HALF_W + TURN_R + 7), x1: HALF_W + TURN_R + 7, z0: ROWS[0] - 13, z1: ROWS[ROWS.length - 1] + 7 };

    // --- Isla (losa redondeada tipo diorama)
    const shape = new T.Shape();
    const { x0, x1, z0, z1 } = bounds;
    const rr = 9;
    shape.moveTo(x0 + rr, -z1);
    shape.lineTo(x1 - rr, -z1);
    shape.quadraticCurveTo(x1, -z1, x1, -z1 + rr);
    shape.lineTo(x1, -z0 - rr);
    shape.quadraticCurveTo(x1, -z0, x1 - rr, -z0);
    shape.lineTo(x0 + rr, -z0);
    shape.quadraticCurveTo(x0, -z0, x0, -z0 - rr);
    shape.lineTo(x0, -z1 + rr);
    shape.quadraticCurveTo(x0, -z1, x0 + rr, -z1);
    const depth = 2.4;
    const gg = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.7, bevelSegments: 4, curveSegments: 16 });
    gg.rotateX(-Math.PI / 2);
    gg.translate(0, -(depth + 0.5), 0);
    const ground = new T.Mesh(gg, [R.mat('#D6EFCB', { noOutline: true }), R.mat('#EBD5BD', { noOutline: true })]);
    ground.receiveShadow = true;
    scene.add(ground);
    // Capa inferior (efecto maqueta de papel)
    const under = new T.Mesh(gg, R.mat('#D9BFA6', { noOutline: true }));
    under.scale.set(1.012, 1, 1.008);
    under.position.y = -1.2;
    scene.add(under);

    // --- Camino
    scene.add(ribbon(curve, ROAD_HW + 0.28, 0.012, R.mat('#C8B3A3', { noOutline: true })));
    scene.add(ribbon(curve, ROAD_HW, 0.03, R.mat('#F1E8DE', { noOutline: true })));

    // Líneas centrales: se pintan de rosa por donde ya pasamos
    const nDash = Math.floor(L / DASH_GAP);
    const dashes = new T.InstancedMesh(new T.BoxGeometry(0.14, 0.03, 0.7), R.mat('#FFFFFF', { noOutline: true }), nDash);
    const m4 = new T.Matrix4();
    const q = new T.Quaternion();
    const up = new T.Vector3(0, 1, 0);
    const white = new T.Color('#FFFFFF');
    for (let i = 0; i < nDash; i++) {
      const u = (i * DASH_GAP + DASH_GAP / 2) / L;
      const p = curve.getPointAt(u);
      const t = curve.getTangentAt(u);
      q.setFromAxisAngle(up, Math.atan2(t.x, t.z));
      m4.compose(new T.Vector3(p.x, 0.05, p.z), q, new T.Vector3(1, 1, 1));
      dashes.setMatrixAt(i, m4);
      dashes.setColorAt(i, white);
    }
    scene.add(dashes);
    let painted = 0;
    const pink = new T.Color('#F49CB2');
    function markProgress(s) {
      const upto = Math.min(nDash, Math.floor(s / DASH_GAP));
      if (upto <= painted) return;
      for (let i = painted; i < upto; i++) dashes.setColorAt(i, pink);
      painted = upto;
      dashes.instanceColor.needsUpdate = true;
    }

    // --- Estrellas (visibles de noche)
    const starGeo = new T.BufferGeometry();
    const sp = [];
    const rnd = R.rng(99);
    for (let i = 0; i < 420; i++) sp.push((rnd() - 0.5) * 160, 22 + rnd() * 30, (rnd() - 0.5) * 170);
    starGeo.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
    const stars = new T.Points(starGeo, new T.PointsMaterial({ color: '#FFF6D8', size: 0.45, transparent: true, opacity: 0, depthWrite: false }));
    scene.add(stars);

    // --- Nubes
    const clouds = [];
    const crnd = R.rng(5);
    for (let i = 0; i < 10; i++) {
      const g = new T.Group();
      const n = 3 + ((crnd() * 3) | 0);
      for (let k = 0; k < n; k++) {
        const s = R.ico(1, '#FFFFFF', { detail: 1, shadow: false });
        s.castShadow = false;
        const r = 0.9 + crnd() * 0.8;
        R.at(g, s, (k - n / 2) * 1.3, crnd() * 0.6, (crnd() - 0.5) * 0.8, 0, 0, 0, r);
      }
      g.position.set(x0 + crnd() * (x1 - x0), 13 + crnd() * 5, z0 + crnd() * (z1 - z0));
      g.userData.speed = 0.4 + crnd() * 0.5;
      scene.add(g);
      clouds.push(g);
    }

    function buildDecor(footprints) {
      const rnd = R.rng(7);
      const blocked = (x, z, pad) =>
        footprints.some((f) => Math.abs(x - f.x) < f.w / 2 + pad && Math.abs(z - f.z) < f.d / 2 + pad);
      const inside = (x, z, m) => x > x0 + m && x < x1 - m && z > z0 + m && z < z1 - m;
      const trees = [];
      const tryPlace = (minRoad, pad, minGap, list) => {
        for (let tries = 0; tries < 40; tries++) {
          const x = x0 + rnd() * (x1 - x0);
          const z = z0 + rnd() * (z1 - z0);
          if (!inside(x, z, 2)) continue;
          if (distToRoad(x, z) < minRoad) continue;
          if (blocked(x, z, pad)) continue;
          if (list.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < minGap * minGap)) continue;
          const pt = { x, z };
          list.push(pt);
          return pt;
        }
        return null;
      };

      for (let i = 0; i < 150; i++) tryPlace(3.4, 1.6, 2.6, trees);

      const trunks = [], foliage = [], pines = [], pineTrunks = [], bushes = [], flowers = [], rocks = [];
      const greens = ['#A8DDB5', '#B9E4C5', '#9FD6B0', '#C7EBCF', '#B3E0BE'];
      const pinks = ['#F9C6D6', '#F6B3C8', '#FBD5E1'];
      trees.forEach((t) => {
        const kind = rnd();
        const sc = 0.8 + rnd() * 0.5;
        if (kind < 0.32) {
          pineTrunks.push({ p: new T.Vector3(t.x, 0.4 * sc, t.z), s: [sc, sc, sc] });
          const c = rnd() < 0.5 ? '#8FCBA9' : '#A3D6B8';
          pines.push({ p: new T.Vector3(t.x, 1.3 * sc, t.z), s: [0.95 * sc, 1.3 * sc, 0.95 * sc], c });
          pines.push({ p: new T.Vector3(t.x, 2.05 * sc, t.z), s: [0.7 * sc, 1.05 * sc, 0.7 * sc], c });
        } else {
          trunks.push({ p: new T.Vector3(t.x, 0.5 * sc, t.z), s: [sc, sc, sc] });
          const blossom = kind > 0.86;
          const pal = blossom ? pinks : greens;
          foliage.push({ p: new T.Vector3(t.x, 1.65 * sc, t.z), s: 0.95 * sc, c: pal[(rnd() * pal.length) | 0], ry: rnd() * 6 });
          foliage.push({ p: new T.Vector3(t.x + 0.5 * sc, 1.3 * sc, t.z + 0.2 * sc), s: 0.6 * sc, c: pal[(rnd() * pal.length) | 0], ry: rnd() * 6 });
          foliage.push({ p: new T.Vector3(t.x - 0.45 * sc, 1.32 * sc, t.z - 0.15 * sc), s: 0.62 * sc, c: pal[(rnd() * pal.length) | 0], ry: rnd() * 6 });
        }
      });
      const bushSpots = [];
      for (let i = 0; i < 90; i++) {
        const b = tryPlace(2.4, 1, 1.4, bushSpots);
        if (b) bushes.push({ p: new T.Vector3(b.x, 0.25, b.z), s: [0.55 + rnd() * 0.3, 0.45 + rnd() * 0.2, 0.55 + rnd() * 0.3], c: greens[(rnd() * greens.length) | 0], ry: rnd() * 6 });
      }
      const flowerCols = ['#F7A8C0', '#CDBDF2', '#FFE7A3', '#FFFFFF', '#FFB9A0', '#A8D8FF'];
      const flowerSpots = [];
      for (let i = 0; i < 120; i++) {
        const f = tryPlace(1.9, 0.6, 0.9, flowerSpots);
        if (!f) continue;
        const c = flowerCols[(rnd() * flowerCols.length) | 0];
        const n = 3 + ((rnd() * 4) | 0);
        for (let k = 0; k < n; k++) {
          flowers.push({ p: new T.Vector3(f.x + (rnd() - 0.5) * 0.9, 0.14, f.z + (rnd() - 0.5) * 0.9), s: 0.09 + rnd() * 0.04, c });
        }
      }
      const rockSpots = [];
      for (let i = 0; i < 26; i++) {
        const r = tryPlace(2.6, 1, 2, rockSpots);
        if (r) rocks.push({ p: new T.Vector3(r.x, 0.12, r.z), s: [0.35 + rnd() * 0.25, 0.25 + rnd() * 0.15, 0.3 + rnd() * 0.2], c: rnd() < 0.5 ? '#DCD3E8' : '#E8DCD0', ry: rnd() * 6 });
      }

      const toon = (c) => R.mat(c, { noOutline: true });
      instanced(scene, new T.CylinderGeometry(0.13, 0.18, 1, 8), toon('#B48A6E'), trunks, { hull: 0.18 });
      instanced(scene, new T.IcosahedronGeometry(1, 1), toon('#FFFFFF'), foliage, { hull: 0.05 });
      instanced(scene, new T.CylinderGeometry(0.12, 0.16, 0.8, 8), toon('#B48A6E'), pineTrunks, { hull: 0.18 });
      instanced(scene, new T.ConeGeometry(1, 1, 9), toon('#FFFFFF'), pines, { hull: 0.06 });
      instanced(scene, new T.IcosahedronGeometry(1, 1), toon('#FFFFFF'), bushes, { hull: 0.07 });
      instanced(scene, new T.IcosahedronGeometry(1, 0), toon('#FFFFFF'), flowers, { shadow: false });
      instanced(scene, new T.DodecahedronGeometry(1, 0), toon('#FFFFFF'), rocks, { hull: 0.08 });

      // Faroles a lo largo del camino
      const posts = [], heads = [];
      for (let s = 7; s < L - 4; s += 13) {
        const u = s / L;
        const p = curve.getPointAt(u);
        const t = curve.getTangentAt(u);
        const side = Math.round(s / 13) % 2 ? 1 : -1;
        const x = p.x + t.z * side * 2.3;
        const z = p.z - t.x * side * 2.3;
        if (blocked(x, z, 0.6) || distToRoad(x, z) < 2) continue;
        posts.push({ p: new T.Vector3(x, 1.1, z), s: 1 });
        heads.push({ p: new T.Vector3(x, 2.3, z), s: 1 });
      }
      instanced(scene, new T.CylinderGeometry(0.06, 0.09, 2.2, 8), toon('#8C7A8F'), posts, { hull: 0.25 });
      instanced(scene, new T.SphereGeometry(0.2, 14, 10), R.mat('#FFF1C9', { noOutline: true, glow: [0.15, 1.1] }), heads, { hull: 0.15, shadow: false });
    }

    return {
      curve, L, ROWS, HALF_W, bounds, distToRoad, markProgress, buildDecor, stars, clouds,
      update(dt) {
        for (const c of clouds) {
          c.position.x += c.userData.speed * dt;
          if (c.position.x > x1 + 10) c.position.x = x0 - 10;
        }
      }
    };
  };
})();
