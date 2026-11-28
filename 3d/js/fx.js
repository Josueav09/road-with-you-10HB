/* ==========================================================================
   Nuestra Ruta 3D — partículas
   Confeti, corazones, destellos, nieve, humo, chocolates y fuegos artificiales.
   Un solo pool de mallas reutilizables: nada se crea ni destruye en cada frame.
   ========================================================================== */
(function () {
  const T = THREE;
  const R = window.Ruta;
  const MAX = 900;
  const FIREWORK_COLORS = ['#FF9DBB', '#C9B6FF', '#9FE3D0', '#FFE08A', '#FFB9A0', '#A8D8FF'];
  const CHOCO_COLORS = ['#7A4A3A', '#9C5F45', '#5E3A2E', '#F7A8C0', '#FFE7A3'];

  class FX {
    constructor(scene) {
      this.group = new T.Group();
      scene.add(this.group);
      this.live = [];
      this.free = [];
      this.mats = new Map();
      this.time = 0;
      this.geos = {
        confetti: new T.PlaneGeometry(0.16, 0.1),
        dot: new T.SphereGeometry(1, 8, 6),
        ico: new T.IcosahedronGeometry(1, 0),
        spark: new T.OctahedronGeometry(1, 0),
        heart: R.heartGeo(1, 0.35)
      };
    }

    mat(color) {
      if (!this.mats.has(color)) {
        const m = new T.MeshBasicMaterial({ color, side: T.DoubleSide });
        m.userData.outlineParameters = { visible: false };
        this.mats.set(color, m);
      }
      return this.mats.get(color);
    }

    spawn(geoName, color, pos, o = {}) {
      let p = this.free.pop();
      if (!p) {
        if (this.live.length >= MAX) return null;
        const mesh = new T.Mesh(this.geos[geoName], this.mat(color));
        mesh.frustumCulled = false;
        this.group.add(mesh);
        p = { mesh, vel: new T.Vector3(), spin: new T.Vector3() };
      }
      p.mesh.geometry = this.geos[geoName];
      p.mesh.material = this.mat(color);
      p.mesh.visible = true;
      p.mesh.position.copy(pos);
      p.mesh.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      p.vel.set(0, 0, 0);
      p.spin.set(0, 0, 0);
      p.size = o.size ?? 0.1;
      p.life = p.max = o.life ?? 2;
      p.g = o.g ?? 0;
      p.drag = o.drag ?? 0;
      p.floor = o.floor ?? null;
      p.bounce = o.bounce ?? 0;
      p.grow = o.grow ?? 0;
      p.twinkle = o.twinkle ?? 0;
      p.wobble = o.wobble ?? 0;
      p.seed = Math.random() * 100;
      p.onDie = o.onDie || null;
      p.landed = false;
      this.live.push(p);
      return p;
    }

    update(dt) {
      this.time += dt;
      for (let i = this.live.length - 1; i >= 0; i--) {
        const p = this.live[i];
        p.life -= dt;
        if (p.life <= 0) {
          p.mesh.visible = false;
          this.live.splice(i, 1);
          this.free.push(p);
          if (p.onDie) p.onDie(p.mesh.position.clone());
          continue;
        }
        if (!p.landed) {
          p.vel.y += p.g * dt;
          if (p.drag) p.vel.multiplyScalar(Math.max(0, 1 - p.drag * dt));
          if (p.wobble) p.vel.x += Math.sin(this.time * 4 + p.seed) * p.wobble * dt;
          p.mesh.position.addScaledVector(p.vel, dt);
          p.mesh.rotation.x += p.spin.x * dt;
          p.mesh.rotation.y += p.spin.y * dt;
          p.mesh.rotation.z += p.spin.z * dt;
          if (p.floor != null && p.mesh.position.y < p.floor) {
            p.mesh.position.y = p.floor;
            if (p.bounce && Math.abs(p.vel.y) > 1) {
              p.vel.y = -p.vel.y * p.bounce;
              p.vel.x *= 0.6;
              p.vel.z *= 0.6;
            } else {
              p.landed = true;
              p.mesh.rotation.set(-Math.PI / 2, 0, p.seed);
              p.life = Math.min(p.life, 1.2);
            }
          }
        }
        const age = p.max - p.life;
        let s = p.size * Math.min(1, age / 0.12) * Math.min(1, p.life / (p.max * 0.25));
        if (p.grow) s *= 1 + (age / p.max) * p.grow;
        if (p.twinkle) s *= 0.65 + 0.35 * Math.sin(this.time * p.twinkle + p.seed);
        p.mesh.scale.setScalar(Math.max(0.0001, s));
      }
    }

    confetti(pos, n = 60, o = {}) {
      for (let i = 0; i < n; i++) {
        const c = R.PASTELS[(Math.random() * R.PASTELS.length) | 0];
        const p = this.spawn('confetti', c, pos, { size: 1, life: 3 + Math.random() * 1.5, g: -5.5, drag: 1.6, floor: (o.floor ?? 0) + 0.03, wobble: 6 });
        if (!p) return;
        const a = Math.random() * Math.PI * 2;
        const sp = (o.spread ?? 3) * (0.4 + Math.random() * 0.6);
        p.vel.set(Math.cos(a) * sp + (o.dir?.x || 0), (o.up ?? 7) * (0.6 + Math.random() * 0.5), Math.sin(a) * sp + (o.dir?.z || 0));
        p.spin.set(Math.random() * 10, Math.random() * 10, Math.random() * 10);
      }
    }

    hearts(pos, n = 6, o = {}) {
      const cols = o.colors || ['#F497AE', '#F7A8C0', '#EE8AA6', '#FFB8C9'];
      for (let i = 0; i < n; i++) {
        const q = pos.clone().add(new T.Vector3((Math.random() - 0.5) * (o.spread ?? 0.6), Math.random() * 0.3, (Math.random() - 0.5) * (o.spread ?? 0.6)));
        const p = this.spawn('heart', cols[i % cols.length], q, { size: (o.size ?? 0.22) * (0.7 + Math.random() * 0.5), life: 1.6 + Math.random() * 0.8, g: 0.4, wobble: 1.5 });
        if (!p) return;
        p.vel.set((Math.random() - 0.5) * 0.5, 0.9 + Math.random() * 0.8, (Math.random() - 0.5) * 0.5);
        p.mesh.rotation.set(0, 0, (Math.random() - 0.5) * 0.5);
        p.spin.set(0, (Math.random() - 0.5) * 2, 0);
      }
    }

    sparkles(pos, n = 14, o = {}) {
      const cols = o.colors || ['#FFE08A', '#FFFFFF', '#FFD1DF', '#E4DBFB'];
      for (let i = 0; i < n; i++) {
        const p = this.spawn('spark', cols[i % cols.length], pos, { size: o.size ?? 0.09, life: 0.7 + Math.random() * 0.7, drag: 2.5, twinkle: 18 });
        if (!p) return;
        const v = new T.Vector3(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize().multiplyScalar((o.speed ?? 2.5) * (0.4 + Math.random()));
        p.vel.copy(v);
        p.spin.set(3, 4, 0);
      }
    }

    snow(center, w, d, h, n = 20) {
      for (let i = 0; i < n; i++) {
        const q = new T.Vector3(center.x + (Math.random() - 0.5) * w, center.y + h * (0.6 + Math.random() * 0.4), center.z + (Math.random() - 0.5) * d);
        const p = this.spawn('dot', '#FFFFFF', q, { size: 0.045 + Math.random() * 0.03, life: 3.5, wobble: 1.2, floor: center.y });
        if (!p) return;
        p.vel.set(0, -0.6 - Math.random() * 0.4, 0);
      }
    }

    petals(center, w, d, h, n = 10) {
      for (let i = 0; i < n; i++) {
        const q = new T.Vector3(center.x + (Math.random() - 0.5) * w, center.y + h * (0.5 + Math.random() * 0.5), center.z + (Math.random() - 0.5) * d);
        const p = this.spawn('confetti', Math.random() < 0.5 ? '#F9C6D6' : '#FFE1EA', q, { size: 0.9, life: 4, wobble: 3, floor: 0.03 });
        if (!p) return;
        p.vel.set(0.3, -0.5 - Math.random() * 0.3, 0.1);
        p.spin.set(2, 3, 1);
      }
    }

    smoke(pos, n = 4, o = {}) {
      for (let i = 0; i < n; i++) {
        const q = pos.clone().add(new T.Vector3((Math.random() - 0.5) * (o.spread ?? 0.3), 0, (Math.random() - 0.5) * (o.spread ?? 0.3)));
        const p = this.spawn('dot', o.color || (Math.random() < 0.5 ? '#FFFFFF' : '#F1ECF4'), q, { size: o.size ?? 0.1, life: 1.4 + Math.random() * 0.8, grow: o.grow ?? 1.8, wobble: 0.6 });
        if (!p) return;
        p.vel.set((Math.random() - 0.5) * 0.2, o.rise ?? 0.8, (Math.random() - 0.5) * 0.2);
      }
    }

    chocolates(pos, n = 10, floor = 0) {
      for (let i = 0; i < n; i++) {
        const p = this.spawn('ico', CHOCO_COLORS[(Math.random() * CHOCO_COLORS.length) | 0], pos, { size: 0.07 + Math.random() * 0.03, life: 2.4, g: -9, floor: floor + 0.06, bounce: 0.45 });
        if (!p) return;
        const a = Math.random() * Math.PI * 2;
        p.vel.set(Math.cos(a) * (0.5 + Math.random()), 3 + Math.random() * 2, Math.sin(a) * (0.5 + Math.random()));
        p.spin.set(6, 5, 4);
      }
    }

    firework(from, height = 9, color) {
      const c = color || FIREWORK_COLORS[(Math.random() * FIREWORK_COLORS.length) | 0];
      const rocket = this.spawn('dot', '#FFF4D6', from, {
        size: 0.09, life: 0.9, g: -4,
        onDie: (at) => this.burst(at, c)
      });
      if (rocket) rocket.vel.set((Math.random() - 0.5) * 1.2, height / 0.9 + 2, (Math.random() - 0.5) * 1.2);
    }

    burst(at, color, n = 70) {
      for (let i = 0; i < n; i++) {
        const p = this.spawn(i % 3 === 0 ? 'spark' : 'dot', i % 5 === 0 ? '#FFFFFF' : color, at, { size: 0.1, life: 1.3 + Math.random() * 0.6, g: -2.2, drag: 1.3, twinkle: i % 2 ? 14 : 0 });
        if (!p) return;
        const v = new T.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(5 + Math.random() * 2);
        p.vel.copy(v);
      }
      if (window.pastelAudio) window.pastelAudio.pop();
    }
  }

  R.FX = FX;
})();
