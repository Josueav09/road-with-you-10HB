/* ==========================================================================
   Nuestra Ruta 3D — personajes chibi (Anita y Josué)
   Hechos con primitivas, con esqueleto simple (piernas, brazos, torso, cabeza)
   y un sistema de poses que mezcla suavemente entre animaciones.
   ========================================================================== */
(function () {
  const T = THREE;
  const R = window.Ruta;
  const INK = '#3B2E2A';

  // Personalización rápida de apariencia
  R.LOOKS = {
    anita: { skin: '#F8DCC8', hair: '#7A4A35', outfit: '#F7A8C0', outfit2: '#FFF1F5', legs: '#F8DCC8', shoes: '#E57C97', dress: true, accent: '#FFFFFF' },
    josue: { skin: '#EFCDB4', hair: '#3A3340', outfit: '#A9C8EC', outfit2: '#FFFFFF', legs: '#6F7FA8', shoes: '#FFFDF9', dress: false, accent: '#6F7FA8' }
  };

  function buildFace(head, o) {
    const eyeMat = R.basic(INK);
    const eg = R.geo('eye', () => new T.SphereGeometry(1, 12, 10));
    const open = new T.Group();
    const happy = new T.Group();
    head.add(open, happy);
    for (const sx of [1, -1]) {
      const e = new T.Mesh(eg, eyeMat);
      e.scale.set(0.05, 0.068, 0.03);
      e.position.set(0.145 * sx, -0.02, 0.395);
      open.add(e);
      const hl = new T.Mesh(eg, R.basic('#FFFFFF'));
      hl.scale.set(0.017, 0.017, 0.01);
      hl.position.set(0.145 * sx + 0.016, 0.006, 0.426);
      open.add(hl);
      if (o.lashes) {
        const l = new T.Mesh(R.geo('lash', () => new T.BoxGeometry(0.055, 0.014, 0.01)), eyeMat);
        l.position.set(0.2 * sx, 0.035, 0.37);
        l.rotation.set(0, 0.45 * sx, 0.5 * sx);
        open.add(l);
      }
      const h = new T.Mesh(R.geo('happyEye', () => new T.TorusGeometry(0.045, 0.013, 6, 12, Math.PI)), eyeMat);
      h.position.set(0.145 * sx, -0.035, 0.392);
      happy.add(h);
      const b = new T.Mesh(R.geo('blush', () => new T.CircleGeometry(0.065, 18)), R.basic('#F6A3B6', { opacity: 0.75 }));
      b.position.set(0.25 * sx, -0.11, 0.322);
      b.rotation.y = 0.66 * sx;
      head.add(b);
    }
    happy.visible = false;
    const smile = new T.Mesh(R.geo('smile', () => new T.TorusGeometry(0.055, 0.013, 6, 12, Math.PI)), R.basic('#B4566A'));
    smile.position.set(0, -0.13, 0.4);
    smile.rotation.z = Math.PI;
    head.add(smile);
    const mouthO = new T.Mesh(eg, R.basic('#C25B70'));
    mouthO.scale.set(0.055, 0.045, 0.02);
    mouthO.position.set(0, -0.15, 0.392);
    mouthO.visible = false;
    head.add(mouthO);
    return { open, happy, smile, mouthO };
  }

  class Character {
    constructor(name, look) {
      this.name = name;
      this.look = look;
      this.root = new T.Group();
      this.root.name = name;
      this.body = new T.Group();
      this.root.add(this.body);

      // --- Piernas
      this.legL = new T.Group();
      this.legR = new T.Group();
      R.at(this.body, this.legL, 0.12, 0.5, 0);
      R.at(this.body, this.legR, -0.12, 0.5, 0);
      for (const leg of [this.legL, this.legR]) {
        R.at(leg, R.capsule(0.085, 0.3, look.legs), 0, -0.22, 0);
        const shoe = R.at(leg, R.sphere(0.11, look.shoes), 0, -0.44, 0.04);
        shoe.scale.set(1, 0.6, 1.4);
      }

      // --- Torso (pivota en la cadera para inclinarse)
      this.upper = R.at(this.body, new T.Group(), 0, 0.5, 0);
      if (look.dress) {
        R.at(this.upper, R.cyl(0.2, 0.46, 0.62, look.outfit, 24), 0, 0.13, 0);
        R.at(this.upper, R.cyl(0.18, 0.21, 0.26, look.outfit, 20), 0, 0.5, 0);
        R.at(this.upper, R.torus(0.205, 0.035, look.accent), 0, 0.37, 0, Math.PI / 2);
        // Falda con volantes
        R.at(this.upper, R.torus(0.44, 0.035, look.outfit2), 0, -0.17, 0, Math.PI / 2);
        // Lacito al frente
        const bow = R.at(this.upper, new T.Group(), 0, 0.37, 0.21);
        R.at(bow, R.cone(0.06, 0.12, look.accent, 10), -0.06, 0, 0, 0, 0, Math.PI / 2);
        R.at(bow, R.cone(0.06, 0.12, look.accent, 10), 0.06, 0, 0, 0, 0, -Math.PI / 2);
      } else {
        R.at(this.upper, R.cyl(0.235, 0.27, 0.52, look.outfit, 20), 0, 0.33, 0);
        R.at(this.upper, R.cyl(0.27, 0.25, 0.22, look.legs, 20), 0, 0.0, 0);
        // Cuello de camisa
        R.at(this.upper, R.cone(0.07, 0.13, look.outfit2, 3), -0.07, 0.56, 0.17, 0.4, 0, 0.5);
        R.at(this.upper, R.cone(0.07, 0.13, look.outfit2, 3), 0.07, 0.56, 0.17, 0.4, 0, -0.5);
        // Botones
        for (let i = 0; i < 3; i++) R.at(this.upper, R.sphere(0.022, look.outfit2, { seg: 8 }), 0, 0.45 - i * 0.12, 0.245 + i * 0.006);
      }
      R.at(this.upper, R.cyl(0.08, 0.08, 0.14, look.skin, 12), 0, 0.64, 0);

      // --- Brazos
      this.armL = R.at(this.upper, new T.Group(), 0.25, 0.55, 0);
      this.armR = R.at(this.upper, new T.Group(), -0.25, 0.55, 0);
      this.handL = new T.Group();
      this.handR = new T.Group();
      for (const [arm, hand] of [[this.armL, this.handL], [this.armR, this.handR]]) {
        R.at(arm, R.capsule(0.065, 0.26, look.skin), 0, -0.19, 0);
        if (look.dress) R.at(arm, R.sphere(0.1, look.outfit), 0, -0.03, 0);
        else R.at(arm, R.cyl(0.088, 0.082, 0.17, look.outfit, 12), 0, -0.07, 0);
        R.at(arm, R.sphere(0.075, look.skin), 0, -0.38, 0);
        R.at(arm, hand, 0, -0.42, 0.02);
      }

      // --- Cabeza
      this.head = R.at(this.upper, new T.Group(), 0, 0.7, 0);
      const headMesh = R.at(this.head, R.sphere(0.42, look.skin, { seg: 28 }), 0, 0.38, 0);
      this.faceParts = buildFace(headMesh, { lashes: look.dress });
      for (const sx of [1, -1]) {
        const ear = R.at(headMesh, R.sphere(0.08, look.skin), 0.41 * sx, -0.03, 0);
        ear.scale.set(0.5, 0.8, 0.6);
      }
      const hairMat = R.mat(look.hair);
      if (look.dress) {
        const cap = R.at(headMesh, R.mesh(R.geo('hairCapA', () => new T.SphereGeometry(0.455, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.56)), hairMat), 0, 0.01, -0.02, -0.38);
        cap.scale.set(1, 1, 1.02);
        const back = R.at(headMesh, R.mesh(R.geo('hairBackA', () => new T.SphereGeometry(0.44, 24, 16)), hairMat), 0, -0.22, -0.13);
        back.scale.set(1.06, 1.25, 0.78);
        for (const sx of [1, -1]) {
          R.at(headMesh, R.mesh(R.geo('lockA', () => new T.CapsuleGeometry(0.1, 0.38, 4, 10)), hairMat), 0.34 * sx, -0.26, 0.06, 0, 0, -0.08 * sx);
        }
        for (const [x, y, z] of [[-0.17, 0.25, 0.31], [0, 0.29, 0.31], [0.17, 0.25, 0.31]]) {
          const b = R.at(headMesh, R.mesh(R.geo('bangA', () => new T.SphereGeometry(0.14, 14, 10)), hairMat), x, y, z);
          b.scale.set(1.3, 0.75, 0.7);
        }
        const bow = R.at(headMesh, new T.Group(), 0.3, 0.3, 0.12, 0, 0, -0.5);
        R.at(bow, R.cone(0.08, 0.17, '#F48FAD', 12), -0.09, 0, 0, 0, 0, Math.PI / 2);
        R.at(bow, R.cone(0.08, 0.17, '#F48FAD', 12), 0.09, 0, 0, 0, 0, -Math.PI / 2);
        R.at(bow, R.sphere(0.045, '#F48FAD'), 0, 0, 0);
      } else {
        R.at(headMesh, R.mesh(R.geo('hairCapJ', () => new T.SphereGeometry(0.455, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.5)), hairMat), 0, 0.02, -0.03, -0.3);
        const back = R.at(headMesh, R.mesh(R.geo('hairBackJ', () => new T.SphereGeometry(0.43, 20, 14)), hairMat), 0, 0.02, -0.08);
        back.scale.set(1.04, 0.95, 0.95);
        for (const [x, y, z, s] of [[-0.18, 0.33, 0.2, 1], [0.02, 0.38, 0.22, 1.15], [0.2, 0.32, 0.18, 0.95], [-0.05, 0.42, 0.02, 1]]) {
          const tuft = R.at(headMesh, R.mesh(R.geo('tuftJ', () => new T.SphereGeometry(0.15, 12, 10)), hairMat), x, y, z);
          tuft.scale.set(1.1 * s, 0.6 * s, 0.9 * s);
        }
      }

      // --- Accesorios (ocultos hasta su momento)
      this.crown = R.at(headMesh, new T.Group(), 0, 0.44, -0.04, -0.18);
      R.at(this.crown, R.cyl(0.2, 0.2, 0.1, R.C.gold, 18), 0, 0, 0);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        R.at(this.crown, R.cone(0.05, 0.14, R.C.gold, 8), Math.sin(a) * 0.17, 0.11, Math.cos(a) * 0.17);
        R.at(this.crown, R.sphere(0.025, i % 2 ? '#F7A8C0' : '#CDBDF2', { seg: 8 }), Math.sin(a) * 0.17, 0.2, Math.cos(a) * 0.17);
      }
      R.at(this.crown, R.sphere(0.04, '#EE8AA6', { seg: 10 }), 0, 0, 0.2);
      this.crown.visible = false;

      this.hat = R.at(headMesh, new T.Group(), look.dress ? -0.12 : 0.1, 0.43, 0, 0, 0, look.dress ? 0.3 : -0.3);
      R.at(this.hat, R.cone(0.17, 0.42, look.dress ? '#CDBDF2' : '#BFE6CF', 18), 0, 0.2, 0);
      R.at(this.hat, R.torus(0.15, 0.03, '#FFE7A3'), 0, 0.07, 0, Math.PI / 2);
      R.at(this.hat, R.sphere(0.07, '#F7A8C0'), 0, 0.43, 0);
      this.hat.visible = false;

      this.bubbleAnchor = R.at(this.root, new T.Group(), 0, 2.55, 0);

      // --- Estado de animación
      this.pose = { lx: 0, lz: 0.12, rx: 0, rz: -0.12, llx: 0, lrx: 0, y: 0, lean: 0, tilt: 0, hx: 0, hz: 0 };
      this.base = 'idle';
      this.action = 'idle';
      this.actionT = 0;
      this.actionDur = 0;
      this.spin = 0;
      this.heading = 0;
      this.targetHeading = 0;
      this.walkPhase = 0;
      this.speed = 0;
      this.follow = new T.Vector3();
      this.following = true;
      this.moveTarget = null;
      this.holdSide = null;
      this.leanDir = 1;
      this.blinkT = 2 + Math.random() * 2;
      this.happy = 0;
      this.onStep = null;
    }

    /** Animación temporal (vuelve a la base al terminar) */
    act(name, dur = 1.5) {
      this.action = name;
      this.actionT = 0;
      this.actionDur = dur;
      if (name === 'spin') this.spin = 0;
    }
    setBase(name) {
      this.base = name;
      if (this.action === 'idle' || this.action === 'sit') this.action = name;
    }

    face(target) {
      if (typeof target === 'number') this.targetHeading = target;
      else this.targetHeading = Math.atan2(target.x - this.root.position.x, target.z - this.root.position.z);
    }

    /** Elige el lado de la pose 'lean' para inclinarse hacia `pos`, mire hacia donde mire */
    leanTo(pos) {
      const h = this.targetHeading;
      const dx = pos.x - this.root.position.x;
      const dz = pos.z - this.root.position.z;
      this.leanDir = dx * Math.cos(h) - dz * Math.sin(h) > 0 ? -1 : 1;
    }

    moveTo(p, speed = 2.4) {
      this.cancelMove();
      this.following = false;
      return new Promise((res) => {
        this.moveTarget = p.clone();
        this.moveSpeed = speed;
        this.moveRes = res;
      });
    }
    cancelMove() {
      if (this.moveRes) this.moveRes();
      this.moveTarget = null;
      this.moveRes = null;
    }

    hold(obj, side = 'R') {
      this.drop(side);
      (side === 'R' ? this.handR : this.handL).add(obj);
      this[side === 'R' ? 'heldR' : 'heldL'] = obj;
      return obj;
    }
    drop(side) {
      const key = side === 'R' ? 'heldR' : 'heldL';
      if (this[key]) {
        this[key].parent.remove(this[key]);
        this[key] = null;
      }
    }
    dropAll() {
      this.drop('R');
      this.drop('L');
    }

    update(dt, t) {
      const pos = this.root.position;
      let moved = 0;
      if (this.moveTarget) {
        const dx = this.moveTarget.x - pos.x;
        const dz = this.moveTarget.z - pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.03) {
          pos.x = this.moveTarget.x;
          pos.z = this.moveTarget.z;
          pos.y = this.moveTarget.y;
          const r = this.moveRes;
          this.moveTarget = null;
          this.moveRes = null;
          if (r) r();
        } else {
          const step = Math.min(dist, this.moveSpeed * dt);
          pos.x += (dx / dist) * step;
          pos.z += (dz / dist) * step;
          pos.y += (this.moveTarget.y - pos.y) * Math.min(1, dt * 8);
          this.targetHeading = Math.atan2(dx, dz);
          moved = step;
        }
      } else if (this.following) {
        const before = pos.clone();
        pos.lerp(this.follow, 1 - Math.exp(-dt * 12));
        moved = before.distanceTo(pos);
      }
      const inst = dt > 0 ? moved / dt : 0;
      this.speed += (inst - this.speed) * Math.min(1, dt * 10);
      const walking = this.speed > 0.35;
      if (walking) {
        const prev = Math.sin(this.walkPhase);
        this.walkPhase += moved * 5.2;
        if (this.onStep && Math.sign(prev) !== Math.sign(Math.sin(this.walkPhase))) this.onStep();
      }

      this.heading = R.lerpAngle(this.heading, this.targetHeading, 1 - Math.exp(-dt * 9));
      this.root.rotation.y = this.heading;

      // Acción temporal
      if (this.action !== this.base) {
        this.actionT += dt;
        if (this.actionDur && this.actionT >= this.actionDur) {
          this.action = this.base;
          this.actionT = 0;
        }
      } else this.actionT += dt;

      const P = this.targetPose(walking, t);
      const k = 1 - Math.exp(-dt * 14);
      for (const key in P) this.pose[key] += (P[key] - this.pose[key]) * k;
      const p = this.pose;
      this.armL.rotation.set(p.lx, 0, p.lz);
      this.armR.rotation.set(p.rx, 0, p.rz);
      this.legL.rotation.x = p.llx;
      this.legR.rotation.x = p.lrx;
      this.body.position.y = p.y;
      this.upper.rotation.set(p.lean, 0, p.tilt);
      this.head.rotation.set(p.hx, 0, p.hz);

      if (this.action === 'spin') this.spin = R.ease.inOut(Math.min(1, this.actionT / (this.actionDur || 1))) * Math.PI * 4;
      else this.spin = R.lerpAngle(this.spin, 0, 1 - Math.exp(-dt * 8));
      this.body.rotation.y = this.spin;

      // Parpadeo y expresión
      const wantHappy = ['cheer', 'dance', 'spin', 'hug', 'jump', 'laugh'].includes(this.action) || this.happy > 0;
      this.happy = Math.max(0, this.happy - dt);
      this.blinkT -= dt;
      let eyeY = 1;
      if (this.blinkT < 0) {
        eyeY = 0.1;
        if (this.blinkT < -0.12) this.blinkT = 2.5 + Math.random() * 3;
      }
      this.faceParts.open.visible = !wantHappy;
      this.faceParts.happy.visible = wantHappy;
      this.faceParts.open.scale.y = eyeY;
      const talking = this.talkUntil && t < this.talkUntil;
      this.faceParts.mouthO.visible = (talking && Math.sin(t * 18) > 0) || this.action === 'cheer' || this.action === 'blow';
      this.faceParts.smile.visible = !this.faceParts.mouthO.visible;
    }

    targetPose(walking, t) {
      const P = { lx: 0, lz: 0.12, rx: 0, rz: -0.12, llx: 0, lrx: 0, y: Math.sin(t * 2.2) * 0.012, lean: 0, tilt: 0, hx: 0, hz: Math.sin(t * 0.9) * 0.04 };
      const a = this.action;
      const at = this.actionT;
      const sitting = this.base === 'sit' && !walking;

      if (walking) {
        const s = Math.sin(this.walkPhase);
        const amp = Math.min(1, this.speed / 2.2);
        P.llx = s * 0.75 * amp;
        P.lrx = -s * 0.75 * amp;
        P.lx = -s * 0.55 * amp;
        P.rx = s * 0.55 * amp;
        P.y = Math.abs(Math.cos(this.walkPhase)) * 0.06 * amp;
        P.tilt = s * 0.04;
        P.hz = -s * 0.03;
        if (this.holdSide === 'R') { P.rz = -0.45; P.rx = s * 0.15; }
        if (this.holdSide === 'L') { P.lz = 0.45; P.lx = s * 0.15; }
        return P;
      }

      if (sitting) {
        P.llx = -1.45;
        P.lrx = -1.45;
        P.y = 0;
      }

      switch (a) {
        case 'wave':
          P.rz = -2.5 + Math.sin(at * 11) * 0.3;
          P.rx = -0.2;
          P.hz = 0.12;
          break;
        case 'clap': {
          const c = 0.5 + 0.5 * Math.sin(at * 16);
          P.lx = -1.25; P.rx = -1.25;
          P.lz = -0.15 - c * 0.35; P.rz = 0.15 + c * 0.35;
          P.y += sitting ? 0 : Math.abs(Math.sin(at * 8)) * 0.03;
          break;
        }
        case 'cheer':
          P.lz = 2.6 + Math.sin(at * 10) * 0.15;
          P.rz = -2.6 - Math.sin(at * 10) * 0.15;
          if (!sitting) P.y = Math.abs(Math.sin(at * 7)) * 0.32;
          P.hx = -0.15;
          break;
        case 'jump':
          P.y = Math.abs(Math.sin(at * 6)) * 0.45;
          P.lz = 1.2; P.rz = -1.2;
          P.llx = -0.3; P.lrx = 0.2;
          break;
        case 'dance': {
          const d = Math.sin(at * 5);
          P.tilt = d * 0.18;
          P.lz = 1.4 + d * 0.9; P.rz = -1.4 + d * 0.9;
          P.lx = -0.3; P.rx = -0.3;
          if (!sitting) {
            P.y = Math.abs(Math.sin(at * 10)) * 0.08;
            P.llx = d * 0.35; P.lrx = -d * 0.35;
          }
          P.hz = -d * 0.15;
          break;
        }
        case 'spin':
          P.lz = 2.5; P.rz = -2.5; P.lx = -0.25; P.rx = -0.25;
          P.y = 0.1;
          P.llx = 0; P.lrx = -0.5;
          break;
        case 'bow':
          P.lean = 0.45; P.lx = 0.2; P.rx = 0.2; P.lz = 0.3; P.rz = -0.3;
          break;
        case 'hug':
          P.lx = -1.25; P.rx = -1.25; P.lz = -0.55; P.rz = 0.55;
          P.lean = 0.12; P.hz = 0.2;
          break;
        case 'give':
          P.lx = -1.1; P.rx = -1.1; P.lz = -0.2; P.rz = 0.2;
          break;
        case 'hold':
          P.rx = -0.9; P.rz = 0.15;
          break;
        case 'drink':
        case 'eat': {
          const e = a === 'eat' ? Math.max(0, Math.sin(at * 5)) : 1;
          P.rx = -1.2 - e * 0.85; P.rz = 0.45;
          P.hx = 0.05;
          break;
        }
        case 'blow':
          P.lean = 0.35; P.hx = 0.2; P.lz = 0.5; P.rz = -0.5; P.lx = 0.3; P.rx = 0.3;
          break;
        case 'lean':
          P.tilt = this.leanDir * 0.22; P.hz = this.leanDir * 0.3;
          break;
        case 'laugh':
          P.lean = -0.1 + Math.sin(at * 14) * 0.05; P.lz = 0.4; P.rz = -0.4; P.lx = -0.6; P.rx = -0.6;
          break;
        case 'point':
          P.rx = -1.6; P.rz = -0.3; P.hx = -0.2;
          break;
        case 'peace':
          P.rz = -2.7; P.rx = -0.4; P.lz = 0.5; P.hz = 0.18;
          break;
      }
      if (this.heldR && !['eat', 'drink', 'cheer', 'wave', 'peace', 'give', 'clap'].includes(a)) { P.rx = -0.9; P.rz = 0.15; }
      if (this.heldL && !['cheer', 'give', 'clap'].includes(a)) { P.lx = -0.9; P.lz = -0.15; }
      return P;
    }
  }

  R.Character = Character;
})();
