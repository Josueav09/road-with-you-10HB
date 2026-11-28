/* ==========================================================================
   Nuestra Ruta 3D — aplicación
   Render (toon + contornos), cámara que sigue a la pareja, ambientación por
   parada, controlador de recorrido, clics en objetos e interfaz.
   ========================================================================== */
(function () {
  const T = THREE;
  const X = window.THREEX;
  const R = window.Ruta;
  const CANCEL = { cancelled: true };
  const $ = (s) => document.querySelector(s);
  const V = (a) => new T.Vector3(a[0], a[1], a[2]);
  const audio = window.pastelAudio || new Proxy({}, { get: () => () => {} });

  const THEMES = {
    morning: { top: '#BFE3F7', bottom: '#FFF3E6', sun: '#FFF1DC', si: 2.6, sky: '#EAF4FF', ground: '#F3E2D3', hi: 1.6, night: 0 },
    afternoon: { top: '#F9D3E1', bottom: '#FFF4E0', sun: '#FFE6CC', si: 2.5, sky: '#FFF0F4', ground: '#F3E0D3', hi: 1.6, night: 0 },
    evening: { top: '#A99BD9', bottom: '#F7CFE0', sun: '#F6C9DE', si: 1.7, sky: '#D9CCF5', ground: '#E8D3DE', hi: 1.4, night: 0.55 },
    noon: { top: '#AEDCF5', bottom: '#FFF8EC', sun: '#FFFFFF', si: 2.8, sky: '#F2F8FF', ground: '#F5E6D6', hi: 1.7, night: 0 },
    sunset: { top: '#F4A9A8', bottom: '#FFE1B5', sun: '#FFC9A0', si: 2.2, sky: '#FFE0D2', ground: '#F0D0C0', hi: 1.45, night: 0.2 },
    party: { top: '#3E3F78', bottom: '#B69AD8', sun: '#FFD9EC', si: 1.5, sky: '#C9C0F2', ground: '#9A88BE', hi: 1.75, night: 1 },
    night: { top: '#2C3260', bottom: '#7D78B8', sun: '#C9D0FA', si: 1.25, sky: '#A9AEE0', ground: '#7A7299', hi: 1.55, night: 1 },
    dawn: { top: '#F7C6DA', bottom: '#FFF0D8', sun: '#FFE2D0', si: 2.3, sky: '#FFEFF3', ground: '#F2E0D6', hi: 1.6, night: 0.1 }
  };

  R.start = async function () {
    // ------------------------------------------------------------ render
    const stageEl = $('#stage');
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);
    stageEl.appendChild(renderer.domElement);
    const effect = new X.OutlineEffect(renderer, { defaultThickness: 0.0032, defaultColor: [0.3, 0.23, 0.2], defaultAlpha: 0.85 });
    const labels = new X.CSS2DRenderer();
    labels.setSize(innerWidth, innerHeight);
    labels.domElement.className = 'labels-layer';
    stageEl.appendChild(labels.domElement);
    const css3d = new X.CSS3DRenderer();
    css3d.setSize(innerWidth, innerHeight);
    css3d.domElement.className = 'css3d-layer';
    stageEl.insertBefore(css3d.domElement, renderer.domElement);

    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 400);
    const controls = new X.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 5;
    controls.maxDistance = 70;
    controls.maxPolarAngle = 1.32;
    controls.minPolarAngle = 0.2;

    const hemi = new T.HemisphereLight('#EAF4FF', '#F3E2D3', 1.6);
    const sun = new T.DirectionalLight('#FFF1DC', 2.6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90 });
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.04;
    scene.add(hemi, sun, sun.target);

    const world = R.buildWorld(scene);
    const fx = new R.FX(scene);
    let clock = 0;

    // ------------------------------------------------------------ personajes
    const A = new R.Character('Anita', R.LOOKS.anita);
    const J = new R.Character('Josué', R.LOOKS.josue);
    scene.add(A.root, J.root);
    A.root.userData.char = A;
    J.root.userData.char = J;
    J.onStep = () => audio.step();
    for (const [ch, cls] of [[A, 'anita'], [J, 'josue']]) {
      const outer = document.createElement('div');
      outer.className = 'bubble-anchor';
      outer.innerHTML = `<div class="bubble ${cls}"><b>${ch.name}</b><span></span></div>`;
      ch.bubbleAnchor.add(new X.CSS2DObject(outer));
      ch.bubbleEl = outer.firstChild;
    }
    function say(ch, text, ms = 2200) {
      const el = ch.bubbleEl;
      el.lastChild.textContent = text;
      el.classList.add('show');
      ch.talkUntil = clock + Math.min(1.8, (ms / 1000) * 0.6);
      clearTimeout(el._t);
      el._t = setTimeout(() => el.classList.remove('show'), ms);
    }

    // ------------------------------------------------------------ paradas
    const stops = R.STOPS;
    const N = 6000;
    const samples = [];
    for (let i = 0; i <= N; i++) samples.push(world.curve.getPointAt(i / N));
    const env = { fx, audio };
    const fadeables = [];

    stops.forEach((st, i) => {
      const rowZ = world.ROWS[st.row];
      let best = 0, bd = Infinity;
      samples.forEach((p, k) => {
        if (Math.abs(p.z - rowZ) > 2.5) return;
        const d = Math.abs(p.x - st.x);
        if (d < bd) { bd = d; best = k; }
      });
      st.index = i;
      st.s = (best / N) * world.L;
      st.origin = new T.Vector3(st.x, 0, rowZ + st.zOff);
      st.W = (x, y, z) => new T.Vector3(x, y, z).add(st.origin);
      st.group = new T.Group();
      st.group.position.copy(st.origin);
      st.group.userData.stopIndex = i;
      scene.add(st.group);
      st.P = {};
      st.build(st.group, st.P);

      const [rx, rz, col] = st.zone;
      const zone = new T.Mesh(new T.CircleGeometry(1, 56), R.mat(col, { noOutline: true }));
      zone.rotation.x = -Math.PI / 2;
      zone.scale.set(rx, rz, 1);
      zone.position.set(st.origin.x, 0.008, st.origin.z + st.fp[2]);
      zone.receiveShadow = true;
      scene.add(zone);

      const el = document.createElement('div');
      el.className = 'stop-label-anchor';
      el.innerHTML = `<button class="stop-label tier-${st.tier}"><span class="sl-emoji">${st.emoji}</span><span class="sl-date">${st.date}</span><span class="sl-name">${st.chip}</span></button>`;
      el.firstChild.addEventListener('click', () => ui.goTo(i));
      const lab = new X.CSS2DObject(el);
      lab.position.set(0, st.labelY, 0);
      st.group.add(lab);
      st.labelEl = el.firstChild;

      setupFade(st);
      fadeables.push(st);
    });
    world.buildDecor(stops.map((st) => ({ x: st.origin.x, z: st.origin.z + st.fp[2], w: st.fp[0], d: st.fp[1] })));

    // Edificios que tapan a la pareja se vuelven translúcidos
    function setupFade(st) {
      const clones = new Map();
      st.fade = { list: [], cur: 1, target: 1 };
      st.group.traverse((o) => {
        if (!o.isMesh) return;
        const swap = (m) => {
          if (!m.userData.shared) return m;
          if (!clones.has(m)) {
            const cl = m.clone();
            delete cl.userData.shared;
            const glow = R.glowMats.find((e) => e.mat === m);
            if (glow) R.glowMats.push({ mat: cl, day: glow.day, night: glow.night });
            clones.set(m, cl);
          }
          return clones.get(m);
        };
        o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material);
      });
      const seen = new Set();
      st.group.traverse((o) => {
        if (!o.isMesh) return;
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          if (seen.has(m)) continue;
          seen.add(m);
          st.fade.list.push({ mat: m, base: m.opacity, transparent: m.transparent, outline: m.userData.outlineParameters });
        }
      });
      // Caja del edificio sin haces de luz ni halos (transparentes)
      st.group.updateMatrixWorld(true);
      st.box = new T.Box3();
      st.group.traverse((o) => {
        if (o.isMesh && !(o.material.transparent && o.material.opacity < 0.5)) st.box.expandByObject(o, false);
      });
      st.box.expandByScalar(-0.3);
    }
    const fadeRay = new T.Ray();
    const hitPt = new T.Vector3();
    function updateFade(dt) {
      const focus = A.root.position.clone().add(J.root.position).multiplyScalar(0.5);
      focus.y += 1.2;
      const camPos = camera.position;
      const dist = camPos.distanceTo(focus);
      fadeRay.origin.copy(camPos);
      fadeRay.direction.copy(focus).sub(camPos).normalize();
      for (const st of fadeables) {
        let target = 1;
        if (!(ctl.at === st.index && ctl.offRoad) && fadeRay.intersectBox(st.box, hitPt) && camPos.distanceTo(hitPt) < dist - 0.6) target = 0.16;
        const f = st.fade;
        f.cur += (target - f.cur) * Math.min(1, dt * 6);
        const faded = f.cur < 0.985;
        if (!faded && !f.wasFaded) continue;
        for (const e of f.list) {
          e.mat.opacity = e.base * f.cur;
          const tr = e.transparent || faded;
          if (e.mat.transparent !== tr) {
            e.mat.transparent = tr;
            e.mat.needsUpdate = true;
          }
          if (!e.transparent) e.mat.depthWrite = !faded || f.cur > 0.6;
          if (faded) e.mat.userData.outlineParameters = { visible: false };
          else if (e.outline) e.mat.userData.outlineParameters = e.outline;
          else delete e.mat.userData.outlineParameters;
        }
        f.wasFaded = faded;
      }
    }

    // Etiquetas: se ocultan si están lejos o detrás de otro edificio
    const labelRay = new T.Ray();
    const labelPos = new T.Vector3();
    function updateLabels() {
      for (const st of stops) {
        labelPos.set(0, st.labelY, 0).add(st.origin);
        const d = camera.position.distanceTo(labelPos);
        let hidden = d > 48 && !rig.overview;
        if (!hidden && !rig.overview) {
          labelRay.origin.copy(camera.position);
          labelRay.direction.copy(labelPos).sub(camera.position).normalize();
          hidden = stops.some((o) => o !== st && o.fade.cur > 0.5 && labelRay.intersectBox(o.box, hitPt) && camera.position.distanceTo(hitPt) < d);
        }
        st.labelEl.classList.toggle('far', hidden);
      }
    }

    // ------------------------------------------------------------ ambientación
    const theme = { night: 0, si: 2.6, hi: 1.6, sun: new T.Color(), sky: new T.Color(), ground: new T.Color(), target: THEMES.morning, name: 'morning' };
    function applyTheme(name, instant) {
      const th = THEMES[name] || THEMES.morning;
      theme.target = th;
      theme.name = name;
      document.documentElement.style.setProperty('--sky-top', th.top);
      document.documentElement.style.setProperty('--sky-bottom', th.bottom);
      document.body.dataset.theme = name;
      if (instant) {
        theme.night = th.night;
        theme.si = th.si;
        theme.hi = th.hi;
        theme.sun.set(th.sun);
        theme.sky.set(th.sky);
        theme.ground.set(th.ground);
      }
    }
    const tmpC = new T.Color();
    function updateTheme(dt) {
      const th = theme.target;
      const k = Math.min(1, dt * 1.2);
      theme.night += (th.night - theme.night) * k;
      theme.si += (th.si - theme.si) * k;
      theme.hi += (th.hi - theme.hi) * k;
      theme.sun.lerp(tmpC.set(th.sun), k);
      theme.sky.lerp(tmpC.set(th.sky), k);
      theme.ground.lerp(tmpC.set(th.ground), k);
      sun.color.copy(theme.sun);
      sun.intensity = theme.si;
      hemi.color.copy(theme.sky);
      hemi.groundColor.copy(theme.ground);
      hemi.intensity = theme.hi;
      world.stars.material.opacity = theme.night * 0.95;
      for (const g of R.glowMats) g.mat.emissiveIntensity = g.day + (g.night - g.day) * theme.night;
    }

    // ------------------------------------------------------------ cámara
    const rig = { mode: 'follow', stop: null, user: 0, overview: false, focus: null, view: null };
    controls.addEventListener('start', () => {
      rig.user = Infinity;
      rig.overview = false;
      ui.syncMapBtn();
    });
    controls.addEventListener('end', () => (rig.user = clock + 5));
    // Cámara alta tipo mapa ilustrado: así los edificios de la fila siguiente no tapan a la pareja
    const DEFAULT_OFF = new T.Vector3(0, 11.5, 8.5);
    const aspectScale = () => {
      const a = innerWidth / innerHeight;
      return a < 1 ? 1 + (1 - a) * 1.25 : 1;
    };
    function mid(y = 0) {
      const m = A.root.position.clone().add(J.root.position).multiplyScalar(0.5);
      m.y += y;
      return m;
    }
    function updateRig(dt) {
      let tgt, off, speed = 2;
      if (rig.focus) {
        tgt = mid(1.2);
        off = rig.focus.clone();
        speed = 3.5;
      } else if (rig.overview) {
        tgt = new T.Vector3(0, 0, -2);
        off = new T.Vector3(0, 72, 58).multiplyScalar(innerWidth < innerHeight ? 1.5 : 1);
      } else if (rig.mode === 'stop' && rig.stop) {
        const cam = rig.view || rig.stop.cam;
        tgt = rig.stop.origin.clone().add(V(cam.t));
        off = V(cam.o).multiplyScalar(aspectScale());
      } else {
        tgt = mid(1.1);
        off = DEFAULT_OFF.clone().multiplyScalar(aspectScale());
        speed = 4;
      }
      const prev = controls.target.clone();
      controls.target.lerp(tgt, 1 - Math.exp(-dt * speed));
      camera.position.add(controls.target.clone().sub(prev));
      if (clock > rig.user || rig.focus) camera.position.lerp(tgt.clone().add(off), 1 - Math.exp(-dt * (rig.focus ? 3 : 1.5)));
      controls.update();
      sun.target.position.copy(controls.target);
      sun.position.copy(controls.target).add(new T.Vector3(12, 24, 10));
    }

    // ------------------------------------------------------------ recorrido
    const ctl = { s: stops[0].s, at: -1, target: 0, walking: null, token: { cancelled: false }, offRoad: false, dir: 1, ctx: null, maxS: stops[0].s };
    const state = { crown: false, hat: false };

    function roadPose(s, dir) {
      const u = T.MathUtils.clamp(s / world.L, 0, 1);
      const p = world.curve.getPointAt(u);
      const t = world.curve.getTangentAt(u);
      if (dir < 0) t.negate();
      const left = new T.Vector3(t.z, 0, -t.x).normalize();
      return { p, left, heading: Math.atan2(t.x, t.z) };
    }
    function roadSpot(ch, r) {
      return r.p.clone().addScaledVector(r.left, ch === A ? 0.45 : -0.45).setY(0);
    }
    function placeOnRoad() {
      const r = roadPose(ctl.s, ctl.dir);
      A.follow.copy(roadSpot(A, r));
      J.follow.copy(roadSpot(J, r));
      if (ctl.walking) A.targetHeading = J.targetHeading = r.heading;
    }
    function walkTo(target, token) {
      return new Promise((res) => {
        const from = ctl.s;
        const d = Math.abs(target - from);
        if (d < 0.05) return res();
        ctl.dir = target > from ? 1 : -1;
        ctl.walking = { from, to: target, t: 0, dur: T.MathUtils.clamp(d / 4.6, 1.2, 9), res, token };
        A.following = J.following = true;
        A.holdSide = 'R';
        J.holdSide = 'L';
      });
    }
    function stepWalk(dt) {
      const w = ctl.walking;
      if (w.token.cancelled) {
        ctl.walking = null;
        w.res();
        return;
      }
      w.t += dt;
      const k = Math.min(1, w.t / w.dur);
      ctl.s = w.from + (w.to - w.from) * R.ease.inOut(k);
      ctl.maxS = Math.max(ctl.maxS, ctl.s);
      if (k >= 1) {
        ctl.walking = null;
        A.holdSide = J.holdSide = null;
        w.res();
      }
    }

    function outfits(i) {
      const seoul = stops.findIndex((s) => s.id === 'seoul');
      const party = stops.findIndex((s) => s.id === 'fiesta');
      A.crown.visible = state.crown && i >= seoul;
      J.hat.visible = state.hat && i === party;
    }

    function makeCtx(st, token) {
      const guard = (p) =>
        Promise.resolve(p).then((v) => {
          if (token.cancelled) throw CANCEL;
          return v;
        });
      const W = st.W;
      const go = (ch, x, z, y = 0, speed = 2.6) => {
        ctl.offRoad = true;
        return guard(ch.moveTo(W(x, y, z), speed));
      };
      return {
        A, J, fx, audio, state, token, st, P: st.P, W, ui,
        wait: (ms) => guard(new Promise((r) => setTimeout(r, ms))),
        go,
        goBoth: (a, j, y = 0) => guard(Promise.all([go(A, a[0], a[1], y), go(J, j[0], j[1], y)])),
        slide: (ch, x, z, y = 0, dur = 0.45) => {
          const from = ch.root.position.clone();
          const to = W(x, y, z);
          return guard(R.tween(dur, (k) => ch.root.position.lerpVectors(from, to, k)));
        },
        face: (ch, a) => ch.face(a),
        faceEach: () => {
          A.face(J.root.position);
          J.face(A.root.position);
        },
        faceCam: () => {
          const m = mid();
          const a = Math.atan2(camera.position.x - m.x, camera.position.z - m.z);
          A.face(a);
          J.face(a);
        },
        say,
        theme: (name) => applyTheme(name),
        // Cámara temporal dentro de la parada (null vuelve a la de siempre)
        view: (cam) => {
          rig.view = cam;
          rig.user = 0;
        },
        act: (ch, name, dur) => ch.act(name, dur),
        mid,
        head: (ch, dy = 0) => ch.root.position.clone().add(new T.Vector3(0, 2.2 + dy, 0)),
        highlight: (key) => ui.highlight(key)
      };
    }

    function resetChars() {
      for (const ch of [A, J]) {
        ch.cancelMove();
        ch.setBase('idle');
        ch.act('idle', 0);
        ch.dropAll();
      }
    }

    async function goToStop(i, opts = {}) {
      i = T.MathUtils.clamp(i, 0, stops.length - 1);
      if (i === ctl.at && !ctl.walking) {
        rig.user = 0;
        rig.overview = false;
        ui.syncMapBtn();
        return;
      }
      ctl.token.cancelled = true;
      const token = { cancelled: false };
      ctl.token = token;
      const st = stops[i];
      const prev = stops[ctl.at];
      ctl.target = i;
      ctl.at = -1;
      ctl.ctx = null;
      rig.user = 0;
      rig.overview = false;
      rig.focus = null;
      rig.view = null;
      ui.syncMapBtn();
      ui.select(i, 'walking');
      applyTheme(st.theme);
      A.root.visible = J.root.visible = true;
      try {
        A.setBase('idle');
        J.setBase('idle');
        if (ctl.offRoad) {
          const r = roadPose(ctl.s, Math.sign(st.s - ctl.s) || 1);
          rig.mode = 'follow';
          await Promise.all([A.moveTo(roadSpot(A, r), 3), J.moveTo(roadSpot(J, r), 3)]);
          if (token.cancelled) throw CANCEL;
          ctl.offRoad = false;
          A.following = J.following = true;
        }
        resetChars();
        if (prev && prev.reset) prev.reset(prev.P);
        outfits(i);
        rig.mode = 'follow';
        await walkTo(st.s, token);
        if (token.cancelled) throw CANCEL;
        ctl.at = i;
        rig.mode = 'stop';
        rig.stop = st;
        const c = makeCtx(st, token);
        ctl.ctx = c;
        ui.select(i, 'arrived');
        await st.arrive(c);
        if (opts.auto && st.auto) await st.auto(c);
      } catch (e) {
        if (e !== CANCEL) console.error(e);
      }
    }

    // ------------------------------------------------------------ interfaz
    const ui = {
      goTo(i) {
        tour.stop();
        goToStop(i);
      },
      select(i, phase) {
        const st = stops[i];
        document.querySelectorAll('.chip').forEach((ch, k) => {
          ch.classList.toggle('active', k === i);
          ch.classList.toggle('visited', stops[k].s <= ctl.maxS + 0.5);
        });
        const chip = document.querySelectorAll('.chip')[i];
        if (chip) chip.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        stops.forEach((s, k) => s.labelEl.classList.toggle('current', k === i));
        $('#card').dataset.tier = st.tier;
        $('#card-date').textContent = st.date;
        $('#card-emoji').textContent = st.emoji;
        $('#card-tag').textContent = st.tag;
        $('#card-title').textContent = st.title;
        $('#card-desc').textContent = st.desc;
        $('#btn-prev').disabled = i === 0;
        $('#btn-next').disabled = i === stops.length - 1;
        const box = $('#card-actions');
        box.innerHTML = '';
        if (phase === 'walking') {
          box.innerHTML = `<p class="walking-note"><span class="feet">👣</span> Caminando juntos hacia esta parada…</p>`;
          return;
        }
        for (const a of st.actions || []) {
          const b = document.createElement('button');
          b.className = 'act-btn' + (a.hero ? ' hero' : '');
          b.dataset.key = a.key || '';
          b.innerHTML = `<span>${a.icon}</span>${a.label}`;
          b.addEventListener('click', () => {
            tour.stop();
            b.classList.remove('pulse');
            if (ctl.ctx) Promise.resolve(a.run(ctl.ctx)).catch((e) => e !== CANCEL && console.error(e));
          });
          box.appendChild(b);
        }
      },
      highlight(key) {
        const b = document.querySelector(`.act-btn[data-key="${key}"]`);
        if (b) b.classList.add('pulse');
      },
      unhighlight() {
        document.querySelectorAll('.act-btn.pulse').forEach((b) => b.classList.remove('pulse'));
      },
      banner(title, sub, ms = 4000) {
        const el = $('#celebration');
        el.querySelector('h2').textContent = title;
        el.querySelector('p').textContent = sub;
        el.classList.remove('show');
        void el.offsetWidth;
        el.classList.add('show');
        clearTimeout(el._t);
        el._t = setTimeout(() => el.classList.remove('show'), ms);
      },
      letter() {
        $('#letter').classList.add('open');
      },
      toast(msg) {
        const el = $('#toast');
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(el._t);
        el._t = setTimeout(() => el.classList.remove('show'), 2400);
      },
      async photo(caption) {
        rig.focus = new T.Vector3(0.4, 1.2, 5.2).multiplyScalar(aspectScale());
        await new Promise((r) => setTimeout(r, 800));
        // Que miren a la cámara para la foto
        for (const ch of [A, J]) {
          ch.cancelMove();
          ch.face(Math.atan2(camera.position.x - ch.root.position.x, camera.position.z - ch.root.position.z));
        }
        await new Promise((r) => setTimeout(r, 800));
        effect.render(scene, camera);
        const src = renderer.domElement;
        const side = Math.min(src.width, src.height);
        const out = document.createElement('canvas');
        out.width = out.height = 720;
        const g = out.getContext('2d');
        const gr = g.createLinearGradient(0, 0, 0, 720);
        gr.addColorStop(0, theme.target.top);
        gr.addColorStop(1, theme.target.bottom);
        g.fillStyle = gr;
        g.fillRect(0, 0, 720, 720);
        // Recorte cuadrado centrado en la pareja
        const p = mid(1.2).project(camera);
        const cx = T.MathUtils.clamp(((p.x + 1) / 2) * src.width, side / 2, src.width - side / 2);
        const cy = T.MathUtils.clamp(((1 - p.y) / 2) * src.height, side / 2, src.height - side / 2);
        g.drawImage(src, cx - side / 2, cy - side / 2, side, side, 0, 0, 720, 720);
        const url = out.toDataURL('image/jpeg', 0.92);
        rig.focus = null;
        const flash = $('#flash');
        flash.classList.remove('go');
        void flash.offsetWidth;
        flash.classList.add('go');
        audio.chime();
        $('#photo-img').src = url;
        $('#photo-caption').textContent = caption;
        $('#photo-save').href = url;
        $('#photo').classList.add('open');
      },
      syncMapBtn() {
        $('#btn-map').classList.toggle('on', rig.overview);
      }
    };

    // Línea de tiempo
    const tl = $('#timeline');
    stops.forEach((st, i) => {
      const b = document.createElement('button');
      b.className = `chip tier-${st.tier}`;
      b.innerHTML = `<span class="chip-dot"></span><span class="chip-date">${st.date}</span><span class="chip-name">${st.emoji} ${st.chip}</span>`;
      b.addEventListener('click', () => ui.goTo(i));
      tl.appendChild(b);
    });

    // Recorrido automático
    const tour = {
      on: false,
      async start() {
        this.on = true;
        $('#btn-tour').classList.add('on');
        $('#tour-label').textContent = 'Pausar';
        $('#tour-icon').textContent = '❚❚';
        let i = ctl.at >= stops.length - 1 || ctl.at < 0 ? (ctl.at < 0 ? ctl.target : 0) : ctl.at + 1;
        if (ctl.at === stops.length - 1) i = 0;
        while (this.on && i < stops.length) {
          await goToStop(i, { auto: true });
          if (!this.on || ctl.at !== i) break;
          await new Promise((r) => setTimeout(r, 1800));
          i++;
        }
        this.stop();
      },
      stop() {
        this.on = false;
        $('#btn-tour').classList.remove('on');
        $('#tour-label').textContent = 'Recorrido';
        $('#tour-icon').textContent = '▶';
      }
    };

    $('#btn-tour').addEventListener('click', () => (tour.on ? tour.stop() : tour.start()));
    $('#btn-prev').addEventListener('click', () => ui.goTo(ctl.target - 1));
    $('#btn-next').addEventListener('click', () => ui.goTo(ctl.target + 1));
    $('#btn-map').addEventListener('click', () => {
      rig.overview = !rig.overview;
      rig.user = 0;
      ui.syncMapBtn();
    });
    $('#btn-cam').addEventListener('click', () => {
      rig.overview = false;
      rig.user = 0;
      ui.syncMapBtn();
    });
    // Música de fondo: "This Side of Paradise" (Coyote Theory) desde un reproductor de
    // YouTube invisible. Las subidas oficiales no dejan reproducirse fuera de YouTube
    // (error 150), así que se usan copias que sí lo permiten, en orden. Si ninguna
    // funciona (file://, sin internet) suena la cajita musical de audio.js.
    const SONG_IDS = ['QyebHNmKSCw', 'Ob4DDjHr3kg'];
    let songIdx = 0;
    const song = { player: null, loading: false, failed: location.protocol === 'file:', want: false, announced: false };
    if (window.pastelAudio) {
      const synthStart = audio.startBgm.bind(audio);
      const synthStop = audio.stopBgm.bind(audio);
      const fallback = () => {
        song.failed = true;
        if (song.want) synthStart();
      };
      const loadSong = () => {
        if (song.loading || song.failed) return;
        song.loading = true;
        const host = document.createElement('div');
        document.getElementById('bgm').appendChild(host);
        R.loadYouTube()
          .then((YT) => {
            song.player = new YT.Player(host, {
              videoId: SONG_IDS[0],
              width: 200,
              height: 120,
              playerVars: { controls: 0, playsinline: 1, rel: 0 },
              events: {
                onReady: (e) => {
                  e.target.setVolume(55);
                  if (song.want) e.target.playVideo();
                },
                onStateChange: (e) => {
                  // Al terminar vuelve a empezar
                  if (e.data === YT.PlayerState.ENDED) {
                    e.target.seekTo(0);
                    e.target.playVideo();
                  }
                  if (e.data === YT.PlayerState.PLAYING && !song.announced) {
                    song.announced = true;
                    ui.toast('🎵 This Side of Paradise · Coyote Theory');
                  }
                },
                onError: (e) => {
                  if (++songIdx >= SONG_IDS.length) return fallback();
                  if (song.want) e.target.loadVideoById(SONG_IDS[songIdx]);
                  else e.target.cueVideoById(SONG_IDS[songIdx]);
                }
              }
            });
          })
          .catch(fallback);
      };
      audio.startBgm = () => {
        if (song.failed) synthStart();
        else if (song.player && song.player.playVideo) song.player.playVideo();
        else loadSong();
        song.want = true;
      };
      audio.stopBgm = () => {
        song.want = false;
        synthStop();
        if (song.player && song.player.pauseVideo) song.player.pauseVideo();
      };
      // Se prepara desde el inicio para que arranque apenas se active el sonido
      loadSong();
    }

    $('#btn-audio').addEventListener('click', () => {
      const on = audio.toggle();
      $('#btn-audio').textContent = on ? '🔊' : '🔇';
    });
    $('#card-toggle').addEventListener('click', () => $('#card').classList.toggle('collapsed'));
    document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => b.closest('.modal').classList.remove('open')));
    document.querySelectorAll('.modal').forEach((m) => m.addEventListener('click', (e) => e.target === m && m.classList.remove('open')));
    window.addEventListener('keydown', (e) => {
      if (e.target.closest('input,textarea')) return;
      if (e.key === 'ArrowRight') ui.goTo(ctl.target + 1);
      if (e.key === 'ArrowLeft') ui.goTo(ctl.target - 1);
      if (e.key === 'Escape') document.querySelectorAll('.modal.open').forEach((m) => m.classList.remove('open'));
    });

    // ------------------------------------------------------------ clics en el mundo
    const ray = new T.Raycaster();
    const ptr = new T.Vector2();
    const pickables = [...stops.map((s) => s.group), A.root, J.root];
    function pick(e) {
      ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      ray.setFromCamera(ptr, camera);
      for (const h of ray.intersectObjects(pickables, true)) {
        let o = h.object;
        let click = null;
        while (o) {
          if (!click && o.userData.click) click = o.userData.click;
          if (o.userData.char) return { char: o.userData.char };
          if (o.userData.stopIndex != null) return { stop: o.userData.stopIndex, click };
          o = o.parent;
        }
      }
      return null;
    }
    const cheeky = {
      Anita: ['¡Hola! 💕', '¡Te quiero! ♥', '¡Esta ruta me encanta! ✨', '¿Ya es diciembre? 🎄'],
      'Josué': ['¡Hola, mi amor! 💕', 'Feliz de caminar contigo ✨', '¡Vamos por más planes! 🗺️', 'Eres mi persona favorita ♥']
    };
    let down = null;
    const cv = renderer.domElement;
    cv.addEventListener('pointerdown', (e) => (down = { x: e.clientX, y: e.clientY }));
    cv.addEventListener('pointerup', (e) => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      down = null;
      if (moved > 8) return;
      const hit = pick(e);
      if (!hit) return;
      if (hit.char) {
        const ch = hit.char;
        const lines = cheeky[ch.name];
        say(ch, lines[(Math.random() * lines.length) | 0], 2000);
        if (ch.base !== 'sit' && !ctl.walking) ch.act('jump', 0.9);
        else ch.act('laugh', 1);
        fx.hearts(ch.root.position.clone().add(new T.Vector3(0, 2.2, 0)), 4);
        audio.hearts();
        return;
      }
      if (hit.stop === ctl.at && ctl.ctx) {
        tour.stop();
        if (hit.click) Promise.resolve(hit.click(ctl.ctx)).catch((er) => er !== CANCEL && console.error(er));
      } else if (hit.stop !== ctl.target || ctl.at !== hit.stop) {
        if (hit.stop !== ctl.target) ui.goTo(hit.stop);
      }
    });
    let hoverT = 0;
    cv.addEventListener('pointermove', (e) => {
      if (down || performance.now() - hoverT < 90) return;
      hoverT = performance.now();
      const hit = pick(e);
      cv.style.cursor = hit && (hit.char || hit.click || hit.stop !== ctl.at) ? 'pointer' : '';
    });

    // Corre el centro de la vista para que la tarjeta no tape la escena
    function fitView() {
      camera.aspect = innerWidth / innerHeight;
      const wide = innerWidth > 720;
      const dx = wide ? Math.min(200, innerWidth * 0.16) : 0;
      const dy = wide ? 0 : Math.min(130, innerHeight * 0.15);
      camera.setViewOffset(innerWidth, innerHeight, -dx, dy, innerWidth, innerHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(innerWidth, innerHeight);
      labels.setSize(innerWidth, innerHeight);
      css3d.setSize(innerWidth, innerHeight);
    }
    fitView();
    window.addEventListener('resize', fitView);

    // ------------------------------------------------------------ bucle
    applyTheme(stops[0].theme, true);
    placeOnRoad();
    A.root.position.copy(A.follow);
    J.root.position.copy(J.follow);
    A.heading = A.targetHeading = J.heading = J.targetHeading = 0;
    rig.mode = 'stop';
    rig.stop = stops[0];
    controls.target.copy(stops[0].origin).add(V(stops[0].cam.t));
    camera.position.copy(controls.target).add(new T.Vector3(-10, 16, 22));
    ui.select(0, 'walking');

    // Gancho de depuración (consola): Ruta.debug.goTo(3), Ruta.debug.act(0)
    R.debug = {
      timeScale: 1, frames: 0, ctl, stops,
      goTo: (i) => ui.goTo(i),
      act: (i) => ctl.ctx && Promise.resolve(stops[ctl.at].actions[i].run(ctl.ctx)).catch((e) => e !== CANCEL && console.error(e)),
      jump(i) {
        ctl.token.cancelled = true;
        resetChars();
        ctl.offRoad = false;
        A.following = J.following = true;
        ctl.s = ctl.maxS = stops[i].s - 0.2;
        ctl.at = -1;
        placeOnRoad();
        A.root.position.copy(A.follow);
        J.root.position.copy(J.follow);
        ui.goTo(i);
      }
    };
    const clk = new T.Clock();
    let heartT = 0;
    function frame() {
      requestAnimationFrame(frame);
      R.debug.frames++;
      const dt = Math.min(clk.getDelta(), 0.05) * R.debug.timeScale;
      clock += dt;
      if (ctl.walking) stepWalk(dt);
      if (!ctl.offRoad) placeOnRoad();
      A.update(dt, clock);
      J.update(dt, clock);
      world.markProgress(ctl.maxS);
      for (const st of stops) if (st.P.update) st.P.update(dt, clock, env, st);
      fx.update(dt);
      R.updateTweens(dt);
      world.update(dt);
      updateTheme(dt);
      updateRig(dt);
      updateFade(dt);
      if (ctl.walking) {
        heartT -= dt;
        if (heartT < 0) {
          heartT = 2.2 + Math.random() * 1.5;
          fx.hearts(mid(1.9), 1, { size: 0.18 });
        }
      }
      updateLabels();
      effect.render(scene, camera);
      labels.render(scene, camera);
      css3d.render(scene, camera);
    }
    frame();

    // ------------------------------------------------------------ intro
    const begin = (music) => {
      $('#intro').classList.add('hide');
      document.body.classList.add('started');
      if (music) {
        const on = audio.toggle();
        $('#btn-audio').textContent = on ? '🔊' : '🔇';
      }
      ctl.at = -1;
      goToStop(0);
    };
    $('#start-music').addEventListener('click', () => begin(true));
    $('#start-quiet').addEventListener('click', () => begin(false));
    $('#intro').classList.add('ready');
  };
})();
