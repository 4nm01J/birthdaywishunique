'use strict';

/* =========================================================
   Little happy helpers
   ========================================================= */
const rand = (min, max) => Math.random() * (max - min) + min;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const TAU = Math.PI * 2;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* =========================================================
   Confetti + ambient hearts canvas
   ========================================================= */
const canvas = document.getElementById('fx');
const ctx = canvas.getContext('2d');
let W = window.innerWidth;
let H = window.innerHeight;
let DPR = Math.min(window.devicePixelRatio || 1, 2);

const CONFETTI_COLORS = [
  '#ff5c8a',
  '#ff9db5',
  '#ffd166',
  '#7bdff2',
  '#b388ff',
  '#ff9e7d',
  '#fff1e6',
  '#ff4f86',
  '#39d1b4',
];

const particles = [];
let ambient = [];

function heartPath(context, s) {
  context.beginPath();
  context.moveTo(0, s * 0.35);
  context.bezierCurveTo(-s * 1.2, -s * 0.4, -s * 0.55, -s * 1.15, 0, -s * 0.35);
  context.bezierCurveTo(s * 0.55, -s * 1.15, s * 1.2, -s * 0.4, 0, s * 0.35);
  context.closePath();
}

function drawSpark(context, s) {
  context.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? s : s * 0.28;
    const ang = (i * Math.PI) / 4 - Math.PI / 2;
    const x = Math.cos(ang) * r;
    const y = Math.sin(ang) * r;
    if (i === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  }
  context.closePath();
  context.fill();
}

function makeConfetti(x, y, opt = {}) {
  const angle = opt.angle !== undefined ? opt.angle : rand(0, TAU);
  const speed = opt.speed !== undefined ? opt.speed : rand(2, 8);
  const size = opt.size !== undefined ? opt.size : rand(6, 13);

  return {
    x,
    y,
    vx: Math.cos(angle) * speed + (opt.vx || 0),
    vy: Math.sin(angle) * speed + (opt.vy || 0),
    gravity: opt.gravity !== undefined ? opt.gravity : rand(0.14, 0.22),
    drag: opt.drag !== undefined ? opt.drag : 0.988,
    w: size * rand(0.55, 1),
    h: size * rand(0.9, 1.45),
    color: opt.color || pick(CONFETTI_COLORS),
    rot: rand(0, TAU),
    vrot: rand(-0.22, 0.22),
    tilt: rand(0, TAU),
    vtilt: rand(0.08, 0.2),
    shape: opt.shape || pick(['rect', 'rect', 'rect', 'circle', 'heart', 'ribbon']),
    life: 1,
    decay: opt.decay !== undefined ? opt.decay : rand(0.006, 0.011),
    wobble: rand(0, TAU),
  };
}

function capParticles() {
  const MAX = 650;
  if (particles.length > MAX) {
    particles.splice(0, particles.length - MAX);
  }
}

function confettiBurst(x, y, count = 48, power = 1) {
  for (let i = 0; i < count; i++) {
    const angle = rand(0, TAU);
    const speed = rand(1.8, 7.2) * power;
    particles.push(
      makeConfetti(x, y, {
        angle,
        speed,
        size: rand(5, 12) * Math.min(1.35, power),
        gravity: rand(0.16, 0.24),
        decay: rand(0.006, 0.012),
      })
    );
  }
  capParticles();
}

function confettiCannons(count = 60) {
  if (reduceMotion) return;

  for (let i = 0; i < count; i++) {
    // left cannon shooting up-right
    const leftAngle = ((rand(-86, -26) * Math.PI) / 180);
    particles.push(
      makeConfetti(0, H * 0.98, {
        angle: leftAngle,
        speed: rand(10, 19),
        size: rand(7, 13),
        gravity: rand(0.2, 0.26),
        decay: rand(0.0045, 0.008),
      })
    );

    // right cannon shooting up-left
    const rightAngle = ((rand(-154, -94) * Math.PI) / 180);
    particles.push(
      makeConfetti(W, H * 0.98, {
        angle: rightAngle,
        speed: rand(10, 19),
        size: rand(7, 13),
        gravity: rand(0.2, 0.26),
        decay: rand(0.0045, 0.008),
      })
    );
  }
  capParticles();
}

function heartPop(x, y, count = 6) {
  for (let i = 0; i < count; i++) {
    particles.push(
      makeConfetti(x, y, {
        angle: rand(0, TAU),
        speed: rand(1.8, 5),
        size: rand(7, 12),
        shape: 'heart',
        color: pick(['#ff5c8a', '#ff9db5', '#ffd166', '#ff4f86', '#fff1e6']),
        gravity: rand(0.03, 0.09),
        drag: 0.95,
        decay: rand(0.012, 0.02),
      })
    );
  }
  capParticles();
}

function sparkleBurst(x, y, count = 7) {
  if (reduceMotion) return;
  for (let i = 0; i < count; i++) {
    particles.push(
      makeConfetti(x, y, {
        angle: rand(0, TAU),
        speed: rand(0.6, 2.6),
        size: rand(3, 6),
        shape: Math.random() < 0.55 ? 'heart' : 'circle',
        gravity: rand(0.02, 0.06),
        drag: 0.93,
        decay: rand(0.018, 0.03),
      })
    );
  }
  capParticles();
}

function makeAmbient(initial) {
  return {
    x: rand(0, W),
    y: initial ? rand(0, H) : H + rand(10, 70),
    size: rand(5, 12),
    speed: rand(0.15, 0.55),
    phase: rand(0, TAU),
    freq: rand(0.004, 0.012),
    alpha: rand(0.12, 0.4),
    color: pick(['#ff9db5', '#ffd166', '#ffffff', '#c7adff', '#7bdff2']),
    kind: Math.random() < 0.42 ? 'heart' : 'spark',
  };
}

function initAmbient() {
  ambient = [];
  if (reduceMotion) return;
  const count = Math.round(Math.min(30, Math.max(12, W / 52)));
  for (let i = 0; i < count; i++) {
    ambient.push(makeAmbient(true));
  }
}

function drawAmbient(time) {
  for (const a of ambient) {
    a.y -= a.speed;
    a.phase += a.freq;
    const x = a.x + Math.sin(a.phase) * 26;
    const y = a.y + Math.cos(a.phase * 0.7) * 12;

    if (a.y < -40) {
      Object.assign(a, makeAmbient(false));
      continue;
    }

    const twinkle = 0.62 + 0.38 * Math.sin(time * 0.0018 + a.phase * 4);
    ctx.save();
    ctx.globalAlpha = a.alpha * twinkle;
    ctx.translate(x, y);
    ctx.fillStyle = a.color;

    if (a.kind === 'heart') {
      ctx.rotate(Math.sin(a.phase) * 0.35);
      heartPath(ctx, a.size * 0.62);
      ctx.fill();
    } else {
      drawSpark(ctx, a.size * 0.55);
      ctx.fill();
    }
    ctx.restore();
  }
}

function updateParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= p.decay;

    if (p.life <= 0 || p.y > H + 90) {
      particles.splice(i, 1);
      continue;
    }

    p.vy += p.gravity;
    p.vx *= p.drag;
    p.vy *= p.drag;
    p.wobble += 0.07;
    p.x += p.vx + Math.sin(p.wobble) * 0.35;
    p.y += p.vy;
    p.rot += p.vrot;
    p.tilt += p.vtilt;

    ctx.save();
    ctx.globalAlpha = Math.min(1, p.life * 1.7);
    ctx.translate(p.x, p.y);
    ctx.fillStyle = p.color;

    if (p.shape === 'heart') {
      ctx.rotate(p.rot * 0.4);
      heartPath(ctx, p.w * 0.72);
      ctx.fill();
    } else if (p.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, p.w * 0.42, 0, TAU);
      ctx.fill();
    } else {
      const flip = 0.35 + Math.abs(Math.cos(p.tilt)) * 0.65;
      ctx.rotate(p.rot);
      ctx.scale(1, flip);
      const w = p.shape === 'ribbon' ? p.w * 0.35 : p.w;
      const h = p.shape === 'ribbon' ? p.h * 1.8 : p.h;
      ctx.fillRect(-w / 2, -h / 2, w, h);
    }
    ctx.restore();
  }
}

function resize() {
  W = window.innerWidth;
  H = window.innerHeight;
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(W * DPR);
  canvas.height = Math.floor(H * DPR);
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  initAmbient();
}

window.addEventListener('resize', resize);
resize();

function frame(time) {
  ctx.clearRect(0, 0, W, H);
  drawAmbient(time);
  updateParticles();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* =========================================================
   Scenes
   ========================================================= */
const sceneEls = Array.from(document.querySelectorAll('.scene'));
const dots = Array.from(document.querySelectorAll('#steps i'));
let currentScene = 1;

function updateDots(n) {
  dots.forEach((dot, i) => dot.classList.toggle('on', i === n - 1));
}

function onSceneEnter(n) {
  if (reduceMotion) return;

  if (n === 2) {
    setTimeout(() => {
      if (currentScene === 2) confettiCannons(34);
    }, 420);
  }

  if (n === 3) {
    setTimeout(() => {
      if (currentScene !== 3) return;
      const btn = document.getElementById('popBtn');
      const r = btn.getBoundingClientRect();
      confettiBurst(r.left + r.width / 2, r.top + r.height / 2, 44, 0.95);
    }, 480);
  }

  if (n === 4) {
    setTimeout(() => {
      if (currentScene === 4) confettiCannons(52);
    }, 360);
    setTimeout(() => {
      if (currentScene === 4) confettiCannons(52);
    }, 720);
    setTimeout(() => {
      if (currentScene === 4) confettiBurst(W / 2, H * 0.38, 50, 1);
    }, 1050);
  }
}

function showScene(n) {
  if (n === currentScene) {
    updateDots(n);
    return;
  }
  const active = document.querySelector('.scene.active');
  if (active) active.classList.remove('active');

  const next = document.querySelector(`.scene[data-scene="${n}"]`);
  if (!next) return;

  currentScene = n;
  updateDots(n);
  next.scrollTop = 0;

  // Force a reflow so entrance animations restart every time a scene opens.
  void next.offsetWidth;
  next.classList.add('active');

  onSceneEnter(n);
}

updateDots(1);

document.querySelectorAll('[data-next]').forEach((btn) => {
  btn.addEventListener('click', () => {
    showScene(Number(btn.dataset.next));
  });
});

/* =========================================================
   Scene 1 — envelope
   ========================================================= */
const openBtn = document.getElementById('openBtn');
let envelopeOpened = false;

openBtn.addEventListener('click', () => {
  if (envelopeOpened) return;
  envelopeOpened = true;
  openBtn.classList.add('open');

  const r = openBtn.getBoundingClientRect();
  confettiBurst(r.left + r.width / 2, r.top + r.height / 2, 46, 0.85);
  heartPop(r.left + r.width / 2, r.top + r.height / 2, 5);

  setTimeout(() => showScene(2), 820);
});

/* =========================================================
   Scene 2 — spinning confetti wheel
   ========================================================= */
function buildBurstWheel() {
  const wheel = document.getElementById('burst');
  if (!wheel) return;

  const palette = ['#F87B7C', '#FFC107', '#F65A5B', '#39D1B4', '#FA9C9D', '#ff8fb3', '#b388ff', '#7bdff2'];
  const count = 46;
  const frag = document.createDocumentFragment();

  for (let i = 0; i < count; i++) {
    const s = document.createElement('span');
    const angle = (360 / count) * i + rand(-5, 5);
    const r = rand(17, 35); // vmin
    const size = rand(5, 13);

    s.style.setProperty('--a', angle.toFixed(2) + 'deg');
    s.style.setProperty('--r', r.toFixed(2) + 'vmin');
    s.style.setProperty('--s', size.toFixed(1) + 'px');
    s.style.setProperty('--c', palette[i % palette.length]);
    s.style.animationDelay = (-i * 0.11).toFixed(2) + 's';

    frag.appendChild(s);
  }
  wheel.appendChild(frag);
}
buildBurstWheel();

/* =========================================================
   Scene 3 — tap anywhere to pop confetti
   ========================================================= */
const scene3 = document.querySelector('.scene[data-scene="3"]');
const popBtn = document.getElementById('popBtn');
const popCountEl = document.getElementById('popCount');
const popMsgEl = document.getElementById('popMsg');
const POP_MESSAGES = [
  'go on, make a mess ✨',
  'that one was for your smile 💕',
  'the universe is celebrating you 🌙',
  'more confetti, more joy 🎉',
  "you're a natural at celebrating 💫",
];
let popCount = 0;

function popConfettiAt(x, y) {
  confettiBurst(x, y, 74, 1.15);
  heartPop(x, y, 6);
}

scene3.addEventListener('click', (event) => {
  if (event.target.closest('[data-next]')) return;

  let x = event.clientX;
  let y = event.clientY;

  // Keyboard activation of the pop button reports 0,0.
  if (!x && !y) {
    const r = popBtn.getBoundingClientRect();
    x = r.left + r.width / 2;
    y = r.top + r.height / 2;
  }

  x = Math.min(Math.max(x, 18), W - 18);
  y = Math.min(Math.max(y, 18), H - 18);

  popCount += 1;
  popCountEl.textContent = String(popCount);
  popMsgEl.textContent = POP_MESSAGES[Math.min(popCount - 1, POP_MESSAGES.length - 1)];

  popConfettiAt(x, y);
});

function resetPop() {
  popCount = 0;
  popCountEl.textContent = '0';
  popMsgEl.textContent = POP_MESSAGES[0];
}

/* =========================================================
   Scene 4 — cake, wish + gift notes
   ========================================================= */
const cakeBtn = document.getElementById('cakeBtn');
const cakeHint = document.getElementById('cakeHint');
const wishCard = document.getElementById('wishCard');
let candlesBlown = false;

function blowCandles() {
  if (candlesBlown) return;
  candlesBlown = true;

  cakeBtn.classList.add('blown');
  wishCard.classList.add('show');
  cakeHint.textContent = 'wish sent to the stars ✨';

  const r = cakeBtn.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height * 0.32;

  heartPop(cx, cy + r.height * 0.12, 8);
  confettiBurst(cx, cy, 46, 0.9);

  setTimeout(() => {
    if (currentScene === 4) confettiCannons(42);
  }, 220);
  setTimeout(() => {
    if (currentScene === 4) heartPop(cx, cy, 6);
  }, 600);

  // Let her see the wish card even if it opens below the fold.
  setTimeout(() => {
    if (currentScene === 4) {
      wishCard.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    }
  }, 480);
}

cakeBtn.addEventListener('click', blowCandles);

document.querySelectorAll('.gift').forEach((gift) => {
  gift.addEventListener('click', () => {
    const isOpen = gift.classList.toggle('open');
    gift.setAttribute('aria-pressed', String(isOpen));

    if (isOpen) {
      const r = gift.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      confettiBurst(cx, cy, 24, 0.68);
      heartPop(cx, cy, 4);
    }
  });
});

function resetFinale() {
  candlesBlown = false;
  cakeBtn.classList.remove('blown');
  wishCard.classList.remove('show');
  cakeHint.textContent = 'tap the cake to blow out the candles';

  document.querySelectorAll('.gift.open').forEach((gift) => {
    gift.classList.remove('open');
    gift.setAttribute('aria-pressed', 'false');
  });
}

const replayBtn = document.getElementById('replayBtn');
replayBtn.addEventListener('click', () => {
  resetFinale();
  resetPop();
  envelopeOpened = false;
  openBtn.classList.remove('open');
  showScene(1);
});

/* =========================================================
   Tiny hearts on every tap
   ========================================================= */
document.addEventListener('pointerdown', (event) => {
  if (reduceMotion) return;
  sparkleBurst(event.clientX, event.clientY, 7);
});

/* =========================================================
   Music — a soft music-box "Happy Birthday" (Web Audio)
   ========================================================= */
const musicBtn = document.getElementById('musicBtn');
const musicLabel = musicBtn ? musicBtn.querySelector('.music-label') : null;
const musicIcon = musicBtn ? musicBtn.querySelector('.music-icon') : null;

const NOTE = {
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23,
  G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99,
};

// [note, beats]
const MELODY = [
  ['G4', 0.5], ['G4', 0.5], ['A4', 1], ['G4', 1], ['C5', 1], ['B4', 1.6],
  ['G4', 0.5], ['G4', 0.5], ['A4', 1], ['G4', 1], ['D5', 1], ['C5', 1.6],
  ['G4', 0.5], ['G4', 0.5], ['G5', 1], ['E5', 1], ['C5', 1], ['B4', 1], ['A4', 1],
  ['F5', 0.75], ['F5', 0.5], ['E5', 1], ['C5', 1], ['D5', 1], ['C5', 1.8],
];

let audioCtx = null;
let master = null;
let musicOn = false;
let loopTimer = null;
let activeOscs = [];

const BEAT = 0.4;

function ensureAudio() {
  if (audioCtx) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;

  audioCtx = new AC();
  master = audioCtx.createGain();
  master.gain.value = 0.16;
  master.connect(audioCtx.destination);
  return true;
}

function playTone(freq, start, dur) {
  const env = audioCtx.createGain();
  env.gain.setValueAtTime(0.0001, start);
  env.gain.exponentialRampToValueAtTime(0.35, start + 0.03);
  env.gain.exponentialRampToValueAtTime(0.0001, start + dur * 0.95);
  env.connect(master);

  const fundamental = audioCtx.createOscillator();
  fundamental.type = 'sine';
  fundamental.frequency.value = freq;
  fundamental.connect(env);

  const harmonicGain = audioCtx.createGain();
  harmonicGain.gain.value = 0.32;
  harmonicGain.connect(env);

  const harmonic = audioCtx.createOscillator();
  harmonic.type = 'triangle';
  harmonic.frequency.value = freq * 2;
  harmonic.connect(harmonicGain);

  fundamental.start(start);
  harmonic.start(start);
  fundamental.stop(start + dur + 0.06);
  harmonic.stop(start + dur + 0.06);

  activeOscs.push(fundamental, harmonic);
  fundamental.onended = () => {
    activeOscs = activeOscs.filter((o) => o !== fundamental && o !== harmonic);
  };
}

function scheduleLoop() {
  if (!musicOn || !audioCtx) return;
  clearTimeout(loopTimer);

  let t = audioCtx.currentTime + 0.12;

  MELODY.forEach(([name, beats]) => {
    const dur = beats * BEAT;
    playTone(NOTE[name], t, dur);
    t += dur;
  });

  const waitMs = (t - audioCtx.currentTime + 1.5) * 1000;
  loopTimer = setTimeout(scheduleLoop, Math.max(1000, waitMs));
}

function setMusic(on) {
  if (on && !ensureAudio()) return;

  musicOn = on;

  if (musicBtn) {
    musicBtn.classList.toggle('on', on);
    musicBtn.setAttribute('aria-pressed', String(on));
    musicBtn.setAttribute('aria-label', on ? 'Pause birthday music' : 'Play birthday music');
  }
  if (musicLabel) musicLabel.textContent = on ? 'music on' : 'music';
  if (musicIcon) musicIcon.textContent = on ? '♫' : '♪';

  if (on) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    scheduleLoop();
  } else {
    clearTimeout(loopTimer);
    loopTimer = null;
    activeOscs.forEach((osc) => {
      try {
        osc.stop();
      } catch (err) {
        /* already stopped */
      }
    });
    activeOscs = [];
  }
}

if (musicBtn) {
  musicBtn.addEventListener('click', () => setMusic(!musicOn));
}
