/* ==========================================================================
   La Ruta de Anita & Josué — Interactive 2D Simulation & Particle Engine
   ========================================================================== */

(() => {
  'use strict';

  // ==================== DOM REFERENCES ====================
  const svg = document.getElementById('route-svg');
  const mainRoad = document.getElementById('main-road-path');
  const progressRoad = document.getElementById('road-progress-path');
  const branchEarlyPath = document.getElementById('branch-early-path');
  const branchAfterPath = document.getElementById('branch-after-path');

  const coupleWalker = document.getElementById('couple-walker');
  const coupleFacing = document.getElementById('couple-facing');
  const speechBubble = document.getElementById('speech-bubble');
  const speechBg = document.getElementById('speech-bg');
  const speechText = document.getElementById('speech-text');

  const stopPills = Array.from(document.querySelectorAll('.stop-pill'));
  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  const btnAutoplay = document.getElementById('btn-autoplay');
  const autoplayIcon = document.getElementById('autoplay-icon');
  const autoplayLabel = document.getElementById('autoplay-label');
  const btnAudio = document.getElementById('btn-audio');
  const audioIcon = document.getElementById('audio-icon');
  const brandHome = document.getElementById('brand-home');

  const storyDateTag = document.getElementById('story-date-tag');
  const storyTitle = document.getElementById('story-title');
  const storyDesc = document.getElementById('story-desc');
  const secretsCounter = document.getElementById('secrets-counter');

  const toggleEarly = document.getElementById('toggle-early');
  const branchEarlyGroup = document.getElementById('branch-early-group');
  const bonusEarlyScene = document.getElementById('bonus-early-scene');

  const toggleAfter = document.getElementById('toggle-after');
  const branchAfterGroup = document.getElementById('branch-after-group');
  const bonusAfterScene = document.getElementById('bonus-after-scene');

  const objTheater = document.getElementById('obj-theater');
  const objCake = document.getElementById('obj-cake');
  const cakeHintText = document.getElementById('cake-hint-text');
  const bbqGrill = document.getElementById('bbq-grill');
  const popcornBucket = document.getElementById('popcorn-bucket');

  const letterModal = document.getElementById('letter-modal');
  const btnCloseLetter = document.getElementById('btn-close-letter');
  const btnLetterHearts = document.getElementById('btn-letter-hearts');
  const toastEl = document.getElementById('toast');

  // ==================== PARTICLE CANVAS ENGINE ====================
  const canvas = document.getElementById('fx-canvas');
  const ctx = canvas.getContext('2d');
  const particles = [];
  let fxRunning = false;

  const PASTEL_COLORS = [
    '#F9B8C9', '#FFE49E', '#BDE4CB', '#D6C6F7',
    '#BBDDF8', '#FCD0B1', '#F497AE', '#FFF2B2'
  ];

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  // Convert SVG coordinates (0..1000, 0..3060) to viewport pixels for accurate bursts!
  const SVG_W = 1000;
  const SVG_H = 3060;

  function svgToScreen(svgX, svgY) {
    const rect = svg.getBoundingClientRect();
    return {
      x: rect.left + (svgX / SVG_W) * rect.width,
      y: rect.top + (svgY / SVG_H) * rect.height
    };
  }

  function spawnParticles(type, screenX, screenY, count = 24) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed =
        type === 'firework' ? 2.5 + Math.random() * 6.5 :
        type === 'popcorn' ? 2 + Math.random() * 5 :
        type === 'snowflake' ? 0.4 + Math.random() * 1.2 :
        1.2 + Math.random() * 4;

      const vx =
        type === 'snowflake' ? (Math.random() - 0.5) * 1.2 :
        type === 'popcorn' ? (Math.random() - 0.5) * 5.5 :
        Math.cos(angle) * speed;

      const vy =
        type === 'heart' ? -(1.4 + Math.random() * 2.8) :
        type === 'popcorn' ? -(4.5 + Math.random() * 4.5) :
        type === 'snowflake' ? 0.8 + Math.random() * 1.6 :
        type === 'confetti' ? -(2.5 + Math.random() * 5.2) :
        Math.sin(angle) * speed - 1.5;

      particles.push({
        type,
        x: screenX + (Math.random() - 0.5) * (type === 'snowflake' ? 240 : 28),
        y: screenY + (Math.random() - 0.5) * 20,
        vx,
        vy,
        gravity:
          type === 'heart' ? -0.02 :
          type === 'snowflake' ? 0.01 :
          type === 'popcorn' ? 0.22 :
          0.085,
        size:
          type === 'heart' ? 7 + Math.random() * 7 :
          type === 'confetti' ? 6 + Math.random() * 6 :
          type === 'popcorn' ? 5 + Math.random() * 4 :
          type === 'snowflake' ? 3 + Math.random() * 4 :
          4 + Math.random() * 4,
        color:
          type === 'popcorn' ? (Math.random() > 0.4 ? '#FFF3C4' : '#FFE394') :
          type === 'snowflake' ? '#FFFFFF' :
          PASTEL_COLORS[Math.floor(Math.random() * PASTEL_COLORS.length)],
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.2,
        life: 1,
        decay:
          type === 'snowflake' ? 0.008 + Math.random() * 0.006 :
          type === 'firework' ? 0.015 + Math.random() * 0.012 :
          0.011 + Math.random() * 0.009
      });
    }
    if (!fxRunning) {
      fxRunning = true;
      requestAnimationFrame(renderParticles);
    }
  }

  function drawHeart(x, y, size) {
    ctx.beginPath();
    ctx.moveTo(x, y + size * 0.28);
    ctx.bezierCurveTo(x - size * 0.55, y - size * 0.35, x - size, y + size * 0.35, x, y + size);
    ctx.bezierCurveTo(x + size, y + size * 0.35, x + size * 0.55, y - size * 0.35, x, y + size * 0.28);
    ctx.fill();
  }

  function renderParticles() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.rotation += p.rotSpeed;
      p.life -= p.decay;

      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;

      if (p.type === 'heart') {
        drawHeart(0, -p.size * 0.5, p.size);
      } else if (p.type === 'confetti') {
        ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
      } else if (p.type === 'popcorn') {
        ctx.strokeStyle = '#5B463A';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(-p.size * 0.3, 0, p.size * 0.55, 0, Math.PI * 2);
        ctx.arc(p.size * 0.3, -p.size * 0.2, p.size * 0.5, 0, Math.PI * 2);
        ctx.arc(0, p.size * 0.25, p.size * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (particles.length > 0) {
      requestAnimationFrame(renderParticles);
    } else {
      fxRunning = false;
    }
  }

  // ==================== ROUTE DEFINITION & EXACT PATH SAMPLING ====================
  const roadTotalLength = mainRoad.getTotalLength();
  progressRoad.style.strokeDasharray = `${roadTotalLength}`;
  progressRoad.style.strokeDashoffset = `${roadTotalLength}`;

  // Helper: find closest SVG path length to a given (x, y) target
  function findLengthNear(pathEl, targetX, targetY) {
    const total = pathEl.getTotalLength();
    let bestLen = 0;
    let bestDist = Infinity;
    const step = 4;
    for (let l = 0; l <= total; l += step) {
      const pt = pathEl.getPointAtLength(l);
      const d = Math.hypot(pt.x - targetX, pt.y - targetY);
      if (d < bestDist) {
        bestDist = d;
        bestLen = l;
      }
    }
    return bestLen;
  }

  const STOPS = [
    {
      id: 'start',
      dateTag: 'INICIO · DICIEMBRE',
      title: '¡Nuestra Ruta de Diciembre!',
      desc: 'Acompaña a Anita y Josué en cada fecha especial. Toca los escenarios y objetos para ver sus animaciones.',
      speech: '¡Empecemos nuestra ruta! ♥',
      target: { x: 225, y: 355 },
      faceDir: 1,
      mood: 'idle',
      birthdayCrown: false
    },
    {
      id: 'ballet',
      dateTag: '★ 09 DE DICIEMBRE · FECHA ESPECIAL',
      title: 'El Cascanueces — Ballet',
      desc: 'Una noche mágica juntos en el teatro. Si Anita sale temprano, activa el plan extra de cafecito antes de la función.',
      speech: '¡Qué mágico El Cascanueces! ✨',
      target: { x: 305, y: 855 },
      faceDir: 1,
      mood: 'clapping',
      birthdayCrown: false
    },
    {
      id: 'seoul',
      dateTag: '🎂 10 DE DICIEMBRE · CUMPLEAÑOS DE ANITA',
      title: '¡Feliz Cumpleaños! — Seoul Garden El Original',
      desc: '¡El día más especial de la ruta! Almuerzo rico en Seoul Garden, cartita de cumpleaños y un paseíto extra después.',
      speech: '¡Feliz cumple Anita! ¡A comer rico! 🥢',
      target: { x: 285, y: 1425 },
      faceDir: 1,
      mood: 'happy',
      birthdayCrown: true
    },
    {
      id: 'party',
      dateTag: '🎉 13 DE DICIEMBRE · CELEBRACIÓN',
      title: '¡Celebramos el Cumpleaños de Anita!',
      desc: 'Como su cumple oficial es el 10/12, el 13 lo festejamos a lo grande. ¡Toca el pastel para soplar las velas y abre los regalos!',
      speech: '¡Pide un deseo y sopla las velas! 🎂',
      target: { x: 735, y: 2075 },
      faceDir: -1,
      mood: 'celebrating',
      birthdayCrown: true
    },
    {
      id: 'cinema',
      dateTag: '🎬 17 Y 20 DE DICIEMBRE · CINE',
      title: 'Película: Doomsday (Doble función)',
      desc: 'Dos fechas de cine juntos con muchas palomitas… y este mapa recién empieza: ¡Continuará ♥!',
      speech: '¡Doomsday con muchas palomitas! 🍿',
      target: { x: 305, y: 2505 },
      faceDir: 1,
      mood: 'happy',
      birthdayCrown: false
    }
  ];

  // Compute exact path distances for every stop
  STOPS.forEach((s) => {
    s.pathLen = findLengthNear(mainRoad, s.target.x, s.target.y);
  });

  // ==================== STATE ====================
  let currentStopIdx = 0;
  let currentPathLen = STOPS[0].pathLen;
  let isWalking = false;
  let walkAnimId = null;
  let isAutoPlaying = false;
  let autoPlayTimer = null;
  let earlyEnabled = false;
  let afterEnabled = false;
  let theaterOpen = false;
  let candlesOut = false;
  const discovered = new Set();
  const TOTAL_SECRETS = 7;

  // ==================== HELPERS ====================
  let toastTimeout = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toastEl.classList.remove('show'), 2800);
  }

  function registerSecret(key, msg) {
    const isNew = !discovered.has(key);
    if (isNew) {
      discovered.add(key);
      secretsCounter.textContent = `✨ ${discovered.size}/${TOTAL_SECRETS} sorpresas`;
      if (discovered.size === TOTAL_SECRETS) {
        showToast('🎉 ¡Descubriste todas las sorpresas de la ruta! ♥');
        const center = { x: window.innerWidth / 2, y: window.innerHeight * 0.4 };
        spawnParticles('confetti', center.x, center.y, 65);
        spawnParticles('heart', center.x, center.y, 22);
      } else if (msg) {
        showToast(msg);
      }
    } else if (msg) {
      showToast(msg);
    }
  }

  function setSpeech(text) {
    speechText.textContent = text;
    // Dynamically adjust pill width to text
    requestAnimationFrame(() => {
      try {
        const bbox = speechText.getBBox();
        const padX = 22;
        const w = Math.max(150, Math.min(285, bbox.width + padX * 2));
        speechBg.setAttribute('x', (-w / 2).toFixed(1));
        speechBg.setAttribute('width', w.toFixed(1));
      } catch (_) {
        // Fallback if SVG hidden
      }
    });
    speechBubble.classList.remove('pop');
    void speechBubble.offsetWidth;
    speechBubble.classList.add('pop');
  }

  function setMood(mood, crownOn = false) {
    coupleWalker.classList.remove('walking', 'happy', 'celebrating', 'clapping');
    if (mood === 'happy') coupleWalker.classList.add('happy');
    if (mood === 'celebrating') coupleWalker.classList.add('happy', 'celebrating');
    if (mood === 'clapping') coupleWalker.classList.add('happy', 'clapping');
    coupleWalker.classList.toggle('birthday-mode', Boolean(crownOn));
  }

  function placeCoupleAt(x, y, faceDir = 1) {
    coupleWalker.setAttribute('transform', `translate(${x.toFixed(1)}, ${y.toFixed(1)})`);
    coupleFacing.setAttribute('transform', `scale(${faceDir >= 0 ? 1 : -1}, 1)`);
  }

  function updateProgressLine(len) {
    const offset = Math.max(0, roadTotalLength - len);
    progressRoad.style.strokeDashoffset = `${offset.toFixed(1)}`;
  }

  function scrollCoupleIntoView(svgY, smooth = true) {
    const rect = svg.getBoundingClientRect();
    const docTop = window.scrollY + rect.top;
    const coupleDocY = docTop + (svgY / SVG_H) * rect.height;
    const desiredScroll = Math.max(0, coupleDocY - window.innerHeight * 0.48);
    window.scrollTo({
      top: desiredScroll,
      behavior: smooth ? 'smooth' : 'auto'
    });
  }

  function updateHUD(idx) {
    const stop = STOPS[idx];
    storyDateTag.textContent = stop.dateTag;
    storyTitle.textContent = stop.title;
    storyDesc.textContent = stop.desc;

    stopPills.forEach((pill) => {
      pill.classList.toggle('active', pill.dataset.stop === stop.id);
    });

    btnPrev.disabled = idx === 0;
    btnNext.disabled = idx === STOPS.length - 1;
  }

  // ==================== WALKING ANIMATION ENGINE ====================
  function walkToStop(targetIdx, onArriveCallback) {
    if (targetIdx < 0 || targetIdx >= STOPS.length) return;
    if (walkAnimId) {
      cancelAnimationFrame(walkAnimId);
      walkAnimId = null;
    }

    const destStop = STOPS[targetIdx];
    const startLen = currentPathLen;
    const endLen = destStop.pathLen;
    const dist = Math.abs(endLen - startLen);

    currentStopIdx = targetIdx;
    updateHUD(targetIdx);

    if (dist < 6) {
      const pt = mainRoad.getPointAtLength(endLen);
      placeCoupleAt(pt.x, pt.y, destStop.faceDir);
      updateProgressLine(endLen);
      onArriveStop(destStop);
      if (onArriveCallback) onArriveCallback();
      return;
    }

    isWalking = true;
    coupleWalker.classList.remove('happy', 'celebrating', 'clapping');
    coupleWalker.classList.add('walking');
    setSpeech(endLen > startLen ? 'Caminando juntos... ♥' : 'Volviendo por la ruta...');

    const duration = Math.min(2500, Math.max(950, dist * 2.1));
    const startTime = performance.now();
    let lastStepAudio = 0;

    function tick(now) {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Smooth ease-in-out cubic
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

      const curLen = startLen + (endLen - startLen) * ease;
      const pt = mainRoad.getPointAtLength(curLen);
      const aheadPt = mainRoad.getPointAtLength(
        Math.min(roadTotalLength, Math.max(0, curLen + (endLen > startLen ? 6 : -6)))
      );
      const dir = aheadPt.x >= pt.x ? 1 : -1;

      currentPathLen = curLen;
      placeCoupleAt(pt.x, pt.y, dir);
      updateProgressLine(curLen);

      // Gentle camera follow every frame without jitter
      const rect = svg.getBoundingClientRect();
      const coupleScreenY = rect.top + (pt.y / SVG_H) * rect.height;
      if (coupleScreenY < 130 || coupleScreenY > window.innerHeight - 175) {
        const targetScroll = window.scrollY + (coupleScreenY - window.innerHeight * 0.47);
        window.scrollTo(0, targetScroll);
      }

      if (now - lastStepAudio > 260) {
        window.pastelAudio.step();
        lastStepAudio = now;
      }

      if (t < 1) {
        walkAnimId = requestAnimationFrame(tick);
      } else {
        isWalking = false;
        walkAnimId = null;
        placeCoupleAt(pt.x, pt.y, destStop.faceDir);
        onArriveStop(destStop);
        if (onArriveCallback) onArriveCallback();
      }
    }

    walkAnimId = requestAnimationFrame(tick);
  }

  // Walk smoothly along one of the optional side branches!
  function walkToBonusBranch(branchPathEl, targetLabel, speechMsg, crownOn) {
    if (walkAnimId) {
      cancelAnimationFrame(walkAnimId);
      walkAnimId = null;
    }
    const midLen = branchPathEl.getTotalLength() * 0.52;
    const midPt = branchPathEl.getPointAtLength(midLen);
    const startPt = mainRoad.getPointAtLength(currentPathLen);

    isWalking = true;
    coupleWalker.classList.remove('happy', 'celebrating', 'clapping');
    coupleWalker.classList.add('walking');
    setSpeech('¡Plan extra activado! ✨');

    const startTime = performance.now();
    const duration = 900;

    function tick(now) {
      const t = Math.min(1, (now - startTime) / duration);
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const x = startPt.x + (midPt.x - startPt.x) * ease;
      const y = startPt.y + (midPt.y - startPt.y) * ease;
      placeCoupleAt(x, y, midPt.x >= startPt.x ? 1 : -1);

      if (t < 1) {
        walkAnimId = requestAnimationFrame(tick);
      } else {
        isWalking = false;
        walkAnimId = null;
        setMood('happy', crownOn);
        setSpeech(speechMsg);
        const pos = svgToScreen(midPt.x, midPt.y - 45);
        spawnParticles('heart', pos.x, pos.y, 14);
        scrollCoupleIntoView(midPt.y, true);
        showToast(targetLabel);
      }
    }
    walkAnimId = requestAnimationFrame(tick);
  }

  // Trigger special arrival choreography for each date!
  function onArriveStop(stop) {
    setMood(stop.mood, stop.birthdayCrown);
    setSpeech(stop.speech);
    scrollCoupleIntoView(stop.target.y, true);

    if (stop.id === 'ballet') {
      if (!theaterOpen) {
        triggerBalletShow(false);
      } else {
        const pos = svgToScreen(715, 810);
        spawnParticles('snowflake', pos.x, pos.y, 24);
      }
    } else if (stop.id === 'seoul') {
      const pos = svgToScreen(705, 1380);
      spawnParticles('confetti', pos.x, pos.y, 26);
      spawnParticles('heart', pos.x, pos.y, 12);
      window.pastelAudio.chime();
    } else if (stop.id === 'party') {
      const pos = svgToScreen(315, 2040);
      spawnParticles('confetti', pos.x, pos.y, 35);
      window.pastelAudio.chime();
    } else if (stop.id === 'cinema') {
      const pos = svgToScreen(798, 2520);
      spawnParticles('popcorn', pos.x, pos.y, 18);
      window.pastelAudio.pop();
    }
  }

  // ==================== OBJECT INTERACTIONS ====================
  function triggerBalletShow(fromUserClick = true) {
    theaterOpen = !theaterOpen || !fromUserClick;
    objTheater.classList.toggle('theater-open', theaterOpen);
    const pos = svgToScreen(715, 790);

    if (theaterOpen) {
      window.pastelAudio.ballet();
      spawnParticles('snowflake', pos.x, pos.y, 34);
      setMood('clapping', false);
      setSpeech('¡Bravo! ¡Qué hermoso el ballet! ❄️✨');
      if (fromUserClick) {
        registerSecret('ballet', '❄️ ¡Se abrió el telón de El Cascanueces!');
      }
    } else {
      setSpeech('¡Esperando la segunda función! 🎭');
    }
  }

  function triggerSeoulGrill() {
    bbqGrill.classList.remove('grill-sizzling');
    void bbqGrill.offsetWidth;
    bbqGrill.classList.add('grill-sizzling');

    window.pastelAudio.sizzle();
    const pos = svgToScreen(705, 1455);
    spawnParticles('heart', pos.x, pos.y, 14);
    spawnParticles('confetti', pos.x, pos.y, 16);

    setMood('happy', true);
    setSpeech('¡Mmm, qué rico Seoul Garden! 🥩🥢');
    registerSecret('seoul', '🥢 ¡La parrilla de Seoul Garden está deliciosa!');
  }

  function triggerBalloons() {
    window.pastelAudio.pop();
    const pos = svgToScreen(105, 1210);
    spawnParticles('confetti', pos.x, pos.y, 32);
    spawnParticles('heart', pos.x, pos.y, 10);
    setMood('celebrating', true);
    setSpeech('¡Feliz cumple a la más linda! 🎈♥');
    registerSecret('balloons', '🎈 ¡Globos de cumpleaños para Anita!');
  }

  function triggerBirthdayCake() {
    const pos = svgToScreen(315, 2060);
    if (!candlesOut) {
      candlesOut = true;
      objCake.classList.add('candles-out');
      cakeHintText.textContent = '✨ ¡Deseo pedido! Toca para volver a encender';
      window.pastelAudio.blowCandles();

      setMood('celebrating', true);
      setSpeech('¡FELIZ CUMPLEAÑOS ANITA! 🎉🎂♥');

      // Multi-wave pastel fireworks + confetti celebration!
      spawnParticles('confetti', pos.x, pos.y, 65);
      spawnParticles('firework', pos.x - 90, pos.y - 60, 32);
      setTimeout(() => spawnParticles('firework', pos.x + 95, pos.y - 75, 34), 320);
      setTimeout(() => {
        spawnParticles('firework', pos.x, pos.y - 95, 38);
        spawnParticles('heart', pos.x, pos.y - 20, 18);
      }, 680);

      registerSecret('cake', '🎂 ¡Velas sopladas el 13/12! ¡A celebrar!');
    } else {
      candlesOut = false;
      objCake.classList.remove('candles-out');
      cakeHintText.textContent = '🕯️ Toca el pastel para soplar las velas';
      window.pastelAudio.chime();
      setSpeech('¡Otro deseo más, Anita! 🕯️✨');
    }
  }

  function triggerGift(giftEl, message) {
    giftEl.classList.toggle('opened');
    window.pastelAudio.chime();
    const rect = giftEl.getBoundingClientRect();
    spawnParticles('heart', rect.left + rect.width / 2, rect.top, 18);
    spawnParticles('confetti', rect.left + rect.width / 2, rect.top, 22);
    setMood('celebrating', true);
    setSpeech(message);
    registerSecret('cake', '🎁 ¡Abriste un regalito de cumpleaños!');
  }

  function triggerCinema() {
    popcornBucket.classList.remove('popcorn-popping');
    void popcornBucket.offsetWidth;
    popcornBucket.classList.add('popcorn-popping');

    window.pastelAudio.pop();
    const pos = svgToScreen(798, 2520);
    spawnParticles('popcorn', pos.x, pos.y, 26);
    setMood('happy', false);
    setSpeech('¡Doomsday el 17 y el 20! ¡Qué emoción! 🍿🎬');
    registerSecret('cinema', '🍿 ¡Palomitas listas para Doomsday!');
  }

  function openLetterModal() {
    letterModal.hidden = false;
    window.pastelAudio.hearts();
    registerSecret('letter', '💌 Abriste la cartita de cumpleaños');
  }

  function closeLetterModal() {
    letterModal.hidden = true;
  }

  // ==================== OPTIONAL BRANCHES (09/12 & 10/12) ====================
  toggleEarly.addEventListener('click', () => {
    stopAutoPlay();
    earlyEnabled = !earlyEnabled;
    toggleEarly.classList.toggle('active', earlyEnabled);
    branchEarlyGroup.classList.toggle('active', earlyEnabled);
    bonusEarlyScene.classList.toggle('active', earlyEnabled);
    window.pastelAudio.chime();

    if (earlyEnabled) {
      registerSecret('early', '☕ ¡Plan extra del 09/12 activado!');
      walkToBonusBranch(
        branchEarlyPath,
        '☕ Si Anita sale temprano: ¡cafecito antes del ballet!',
        '¡Cafecito juntos antes de El Cascanueces! ☕♥',
        false
      );
    } else {
      showToast('Volvimos a la ruta directa al ballet');
    }
  });

  document.getElementById('obj-cafe').addEventListener('click', () => {
    if (!earlyEnabled) {
      toggleEarly.click();
      return;
    }
    window.pastelAudio.chime();
    const pos = svgToScreen(225, 595);
    spawnParticles('heart', pos.x, pos.y, 15);
    setSpeech('¡Qué bonito pasar tiempo extra antes del ballet! ☕');
  });

  toggleAfter.addEventListener('click', () => {
    stopAutoPlay();
    afterEnabled = !afterEnabled;
    toggleAfter.classList.toggle('active', afterEnabled);
    branchAfterGroup.classList.toggle('active', afterEnabled);
    bonusAfterScene.classList.toggle('active', afterEnabled);
    window.pastelAudio.chime();

    if (afterEnabled) {
      registerSecret('after', '🍨 ¡Paseo post-almuerzo del 10/12 activado!');
      walkToBonusBranch(
        branchAfterPath,
        '🍨 Después de Seoul Garden: ¡heladito y paseo juntos!',
        '¡Un postrecito y paseo al atardecer! 🍨🌅',
        true
      );
    } else {
      showToast('Ruta directa hacia la celebración del 13/12');
    }
  });

  document.getElementById('obj-dessert').addEventListener('click', () => {
    if (!afterEnabled) {
      toggleAfter.click();
      return;
    }
    window.pastelAudio.chime();
    const pos = svgToScreen(838, 1775);
    spawnParticles('heart', pos.x, pos.y, 16);
    setSpeech('¡Contigo cualquier paseo es mi favorito! 🍨♥');
  });

  // ==================== WIRE UP INTERACTIVE SCENE ELEMENTS ====================
  objTheater.addEventListener('click', () => triggerBalletShow(true));
  document.getElementById('obj-seoul').addEventListener('click', triggerSeoulGrill);
  document.getElementById('obj-balloons').addEventListener('click', triggerBalloons);
  document.getElementById('obj-letter').addEventListener('click', openLetterModal);
  objCake.addEventListener('click', triggerBirthdayCake);
  document.getElementById('obj-gift-1').addEventListener('click', function () {
    triggerGift(this, '¡Un abrazo gigante y mil besitos! 🎁♥');
  });
  document.getElementById('obj-gift-2').addEventListener('click', function () {
    triggerGift(this, '¡Muchos más planes juntos! ✨🎁');
  });
  document.getElementById('obj-cinema').addEventListener('click', triggerCinema);
  document.getElementById('obj-portrait').addEventListener('click', () => {
    window.pastelAudio.hearts();
    const pos = svgToScreen(500, 2860);
    spawnParticles('heart', pos.x, pos.y, 28);
    spawnParticles('confetti', pos.x, pos.y, 24);
    showToast('♥ Anita & Josué — ¡Y lo que falta por vivir juntos!');
  });

  // Clicking road dots jumps right to that stop
  document.querySelectorAll('[data-stop]').forEach((el) => {
    el.addEventListener('click', () => {
      stopAutoPlay();
      const idx = STOPS.findIndex((s) => s.id === el.dataset.stop);
      if (idx !== -1) walkToStop(idx);
    });
  });

  // ==================== AUTO-PLAY GUIDED TOUR ====================
  function startAutoPlay() {
    isAutoPlaying = true;
    btnAutoplay.classList.add('playing');
    autoplayIcon.textContent = '⏸';
    autoplayLabel.textContent = 'Pausar';

    // If already at last stop, restart from beginning
    let nextIdx = currentStopIdx >= STOPS.length - 1 ? 0 : currentStopIdx + 1;

    function runStep(idx) {
      if (!isAutoPlaying) return;
      walkToStop(idx, () => {
        if (!isAutoPlaying) return;

        // Play signature animation on Dec 13 cake automatically during tour!
        if (STOPS[idx].id === 'party' && !candlesOut) {
          setTimeout(() => {
            if (isAutoPlaying) triggerBirthdayCake();
          }, 900);
        }

        if (idx < STOPS.length - 1) {
          autoPlayTimer = setTimeout(() => runStep(idx + 1), 3200);
        } else {
          // Final romantic flourish!
          autoPlayTimer = setTimeout(() => {
            const pos = svgToScreen(500, 2860);
            spawnParticles('heart', pos.x, pos.y, 32);
            stopAutoPlay();
            showToast('♥ Recorrido completado — ¡Toca cualquier objeto para jugar!');
          }, 2600);
        }
      });
    }

    runStep(nextIdx);
  }

  function stopAutoPlay() {
    isAutoPlaying = false;
    clearTimeout(autoPlayTimer);
    btnAutoplay.classList.remove('playing');
    autoplayIcon.textContent = '▶';
    autoplayLabel.textContent = 'Recorrer';
  }

  btnAutoplay.addEventListener('click', () => {
    if (isAutoPlaying) {
      stopAutoPlay();
    } else {
      startAutoPlay();
    }
  });

  btnPrev.addEventListener('click', () => {
    stopAutoPlay();
    if (currentStopIdx > 0) walkToStop(currentStopIdx - 1);
  });

  btnNext.addEventListener('click', () => {
    stopAutoPlay();
    if (currentStopIdx < STOPS.length - 1) walkToStop(currentStopIdx + 1);
  });

  brandHome.addEventListener('click', () => {
    stopAutoPlay();
    walkToStop(0);
  });

  btnAudio.addEventListener('click', () => {
    const on = window.pastelAudio.toggle();
    btnAudio.setAttribute('aria-pressed', String(on));
    audioIcon.textContent = on ? '🎵' : '🔇';
    showToast(on ? '🎵 Música suave activada' : '🔇 Sonido silenciado');
  });

  // Letter Modal events
  btnCloseLetter.addEventListener('click', closeLetterModal);
  letterModal.addEventListener('click', (e) => {
    if (e.target === letterModal) closeLetterModal();
  });
  btnLetterHearts.addEventListener('click', () => {
    window.pastelAudio.hearts();
    spawnParticles('heart', window.innerWidth / 2, window.innerHeight / 2, 34);
    spawnParticles('confetti', window.innerWidth / 2, window.innerHeight / 2, 26);
    closeLetterModal();
    showToast('♥ ¡Lluvia de corazones para Anita!');
  });

  // Keyboard navigation
  window.addEventListener('keydown', (e) => {
    if (!letterModal.hidden && e.key === 'Escape') {
      closeLetterModal();
      return;
    }
    if (e.key === 'ArrowRight' && currentStopIdx < STOPS.length - 1) {
      stopAutoPlay();
      walkToStop(currentStopIdx + 1);
    } else if (e.key === 'ArrowLeft' && currentStopIdx > 0) {
      stopAutoPlay();
      walkToStop(currentStopIdx - 1);
    }
  });

  // ==================== INITIALIZE ====================
  const initialPt = mainRoad.getPointAtLength(STOPS[0].pathLen);
  placeCoupleAt(initialPt.x, initialPt.y, 1);
  updateProgressLine(STOPS[0].pathLen);
  updateHUD(0);
  setSpeech(STOPS[0].speech);
})();
