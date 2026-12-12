// Lantai licin (adaptasi lantai es Sprint 1) di koridor Lantai 1.
// Visual: genangan_air.png + warning_licin.png di #cam (sebelum #ply).
// Fisika: momentum ala lib.rs Sprint 1 (interpolasi kecepatan + meluncur saat tombol dilepas).

const FLOOR = 'l1';
const ZONES = [
  { x: 41, y: 22.5, w: 3.8, h: 2.5 }, // 1 genangan di koridor Lantai 1
];
const SPEED = 3.2;
const RUN = 5.4;
const SLIP_BOOST = 1.07; // rasio kecepatan Sprint 1 (1.6 / 1.5)
const PUDDLE_IMG = '/assets/non-sprite/genangan_air.png';
const SIGN_IMG = '/assets/non-sprite/warning_licin.png';
const SLIP_IMG = '/assets/sprite/fadhil_jatuh_licin.png';
const SFX_SPLASH = '/assets/audio/sfx/suara-percik-jatuh.mp3';
const SFX_VOICE = '/assets/audio/sfx/suara-fadhil-bilang-licin.mp3';
const SLIP_FRAMES = [0, 1, 2, 3, 3, 2, 1, 0]; // jatuh (0..3) lalu bangun reverse (3..0)
const STEP_SEC = 0.12;
const NS = 'http://www.w3.org/2000/svg';

const sfxSplash = new Audio(SFX_SPLASH);
const sfxVoice = new Audio(SFX_VOICE);
sfxSplash.volume = 0.7;
sfxVoice.volume = 0.85;

function playSlipSfx() {
  try { if (localStorage.getItem('vv-audio-v1') === 'mute') return; } catch { /* abaikan */ }
  sfxSplash.currentTime = 0;
  sfxSplash.play().catch(() => {});
  const startVoice = () => {
    sfxVoice.currentTime = 0.7;
    sfxVoice.play().catch(() => {});
  };
  if (sfxVoice.readyState >= 1) startVoice();
  else sfxVoice.addEventListener('loadedmetadata', startVoice, { once: true });
}

let layer = null;
let slipSvg = null;
let lastT = 0;
let wasIn = false;
let slipState = 'idle'; // 'idle' | 'falling' | 'cooldown'
let slipTimer = 0;
let cooldownTimer = 0;
let prevX = 0;
let prevY = 0;
let vx = 0;
let vy = 0;

const style = document.createElement('style');
style.textContent = '#ply.slipping>image{display:none}#wet-slip-ply{display:none}#ply.slipping #wet-slip-ply{display:block}';
document.head.append(style);

function el(tag, attrs) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  return n;
}

function ensureLayer() {
  if (layer && layer.isConnected) return layer;
  const cam = document.getElementById('cam');
  const ply = document.getElementById('ply');
  if (!cam || !ply) return null;

  layer = el('g', { id: 'wetfloor-layer' });
  for (const z of ZONES) {
    // Satu genangan air menutupi zona licin
    layer.append(el('image', {
      href: PUDDLE_IMG,
      x: z.x, y: z.y, width: z.w, height: z.h,
      preserveAspectRatio: 'none',
      opacity: '0.88',
    }));
    // Papan peringatan di kedua ujung zona licin
    const signs = [
      [z.x - 0.85, z.y + 0.1],
      [z.x + z.w + 0.1, z.y + z.h - 1.1],
    ];
    for (const [sx, sy] of signs) {
      layer.append(el('image', {
        href: SIGN_IMG,
        x: sx, y: sy, width: 0.75, height: 1.0,
        preserveAspectRatio: 'xMidYMid meet',
      }));
    }
  }
  cam.insertBefore(layer, ply);
  return layer;
}

function ensureSlipSprite() {
  const ply = document.getElementById('ply');
  if (!ply) return null;
  if (slipSvg && slipSvg.isConnected) return ply;
  slipSvg = el('svg', {
    id: 'wet-slip-ply',
    x: '-0.8',
    y: String(-61 * (1 / 32) * 0.8),
    width: '1.6',
    height: '1.6',
    viewBox: '0 0 64 64',
    overflow: 'hidden',
  });
  const im = el('image', {
    href: SLIP_IMG,
    width: '256',
    height: '256',
    preserveAspectRatio: 'none',
  });
  im.style.imageRendering = 'pixelated';
  slipSvg.append(im);
  ply.append(slipSvg);
  return ply;
}

function setSlipVisual(on, dir, t) {
  const ply = ensureSlipSprite();
  if (!ply) return;
  ply.classList.toggle('slipping', on);
  if (on && slipSvg) {
    const idx = Math.min(SLIP_FRAMES.length - 1, Math.floor(t / STEP_SEC));
    const col = SLIP_FRAMES[idx];
    const row = Math.max(0, Math.min(3, dir || 0));
    slipSvg.setAttribute('viewBox', `${col * 64} ${row * 64} 64 64`);
  }
}

function setVisible(fl) {
  const g = ensureLayer();
  if (g) g.style.display = fl === FLOOR ? '' : 'none';
}

function inZone(x, y) {
  for (const z of ZONES) {
    if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return true;
  }
  return false;
}

function resetSlip(G) {
  wasIn = false;
  slipState = 'idle';
  slipTimer = 0;
  cooldownTimer = 0;
  vx = 0;
  vy = 0;
  setSlipVisual(false, 0, 0);
  if (G) {
    prevX = G.px;
    prevY = G.py;
  }
}

window.addEventListener('vv-floor', e => {
  setVisible(e.detail);
  resetSlip(window.JTKWalk && window.JTKWalk.state());
  lastT = performance.now();
});

window.addEventListener('vv-pos', () => {
  const G = window.JTKWalk && window.JTKWalk.state();
  if (!G) return;
  setVisible(G.fl);

  const now = performance.now();
  const dt = Math.min(0.05, Math.max(0.001, (now - (lastT || now)) / 1000));
  lastT = now;

  if (G.fl !== FLOOR || G.fade > 0.5) {
    resetSlip(G);
    return;
  }

  const nowIn = inZone(wasIn ? prevX : G.px, wasIn ? prevY : G.py);

  if (!nowIn) {
    resetSlip(G);
    return;
  }

  if (!wasIn) {
    // Baru masuk zona licin: ambil kecepatan awal dari langkah masuk
    vx = Math.max(-RUN, Math.min(RUN, (G.px - prevX) / dt));
    vy = Math.max(-RUN, Math.min(RUN, (G.py - prevY) / dt));
    wasIn = true;
    slipState = 'falling';
    slipTimer = 0;
    cooldownTimer = 0;
    setSlipVisual(true, G.dir, slipTimer);
    playSlipSfx();
    prevX = G.px;
    prevY = G.py;
    return;
  }

  // Batalkan langkah langsung dari loop() agar gerak dikendalikan momentum
  G.px = prevX;
  G.py = prevY;

  const K = G.keys;
  const sx = (K.has('r') ? 1 : 0) - (K.has('l') ? 1 : 0);
  const sy = (K.has('d') ? 1 : 0) - (K.has('u') ? 1 : 0);

  if (slipState === 'falling') {
    slipTimer += dt;
    if (slipTimer >= SLIP_FRAMES.length * STEP_SEC) {
      // Selesai jatuh + bangun reverse -> kembali ke sprite biasa
      slipState = 'cooldown';
      cooldownTimer = 0.45;
      setSlipVisual(false, G.dir, 0);
    } else {
      setSlipVisual(true, G.dir, slipTimer);
    }
  } else {
    setSlipVisual(false, G.dir, 0);
    if (sx || sy) {
      cooldownTimer -= dt;
      if (cooldownTimer <= 0) {
        // Jalan lagi di atas genangan -> jatuh lagi
        slipState = 'falling';
        slipTimer = 0;
        setSlipVisual(true, G.dir, slipTimer);
        playSlipSfx();
      }
    } else {
      // Berhenti diam: siap jatuh lagi begitu mulai jalan
      cooldownTimer = 0;
    }
  }

  if (sx || sy) {
    const n = Math.hypot(sx, sy);
    const sp = (K.has('s') ? RUN : SPEED) * SLIP_BOOST;
    const tx = (sx / n) * sp;
    const ty = (sy / n) * sp;
    const alpha = Math.min(1, dt * 6); // ~0.1 per frame 60fps
    vx += (tx - vx) * alpha;
    vy += (ty - vy) * alpha;
  }
  // Saat tidak ada input: vx, vy dipertahankan tanpa gesekan (100% identik lib.rs Sprint 1)

  const blocked = window.JTKWalk.blocked;
  const dx = vx * dt;
  const dy = vy * dt;
  if (dx && !blocked(G.grid, G.px + dx, G.py)) G.px += dx;
  else vx = 0;
  if (dy && !blocked(G.grid, G.px, G.py + dy)) G.py += dy;
  else vy = 0;

  prevX = G.px;
  prevY = G.py;
});
