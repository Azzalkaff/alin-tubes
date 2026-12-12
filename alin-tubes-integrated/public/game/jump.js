// Animasi & suara lompat Fadhil (Space atau window.VVJump.trigger())
// Menggunakan sprite sheet 4x4: /assets/sprite/fadhil-lompat.png (2048x2048, sel 512x512)
// dan SFX: /assets/audio/sfx/suara-lompat.mp3

const JUMP_IMG = '/assets/sprite/fadhil-lompat.png';
const JUMP_SFX = '/assets/audio/sfx/suara-lompat.mp3';
const CELL = 512; // 2048 / 4
const FRAMES = [0, 1, 2, 3];
const STEP_SEC = 0.09;
const JUMP_HEIGHT = 0.45; // meter
const NS = 'http://www.w3.org/2000/svg';

const sfxJump = new Audio(JUMP_SFX);
sfxJump.volume = 0.8;

function playJumpSfx() {
  try { if (localStorage.getItem('vv-audio-v1') === 'mute') return; } catch { /* abaikan */ }
  sfxJump.currentTime = 0;
  sfxJump.play().catch(() => {});
}

const style = document.createElement('style');
style.textContent = '#ply.jumping>image{display:none}#vv-jump-ply{display:none}#ply.jumping #vv-jump-ply{display:block}';
document.head.append(style);

let jumpSvg = null;
let jumping = false;
let jumpTimer = 0;

function ensureJumpSprite() {
  if (jumpSvg && jumpSvg.isConnected) return jumpSvg;
  const ply = document.getElementById('ply');
  if (!ply) return null;

  const baseImg = ply.querySelector('image');
  const attrs = {
    id: 'vv-jump-ply',
    x: baseImg ? baseImg.getAttribute('x') : '-1',
    y: baseImg ? baseImg.getAttribute('y') : '-1.9',
    width: baseImg ? baseImg.getAttribute('width') : '2',
    height: baseImg ? baseImg.getAttribute('height') : '2',
    viewBox: `0 0 ${CELL} ${CELL}`,
  };

  jumpSvg = document.createElementNS(NS, 'svg');
  for (const [k, v] of Object.entries(attrs)) jumpSvg.setAttribute(k, String(v));

  const img = document.createElementNS(NS, 'image');
  img.setAttribute('href', JUMP_IMG);
  img.setAttribute('width', String(CELL * 4));
  img.setAttribute('height', String(CELL * 4));
  jumpSvg.append(img);
  ply.append(jumpSvg);
  return jumpSvg;
}

function setJumpFrame(dir, col, arcY) {
  const svg = ensureJumpSprite();
  if (!svg) return;
  const row = Math.max(0, Math.min(3, dir || 0));
  svg.setAttribute('viewBox', `${col * CELL} ${row * CELL} ${CELL} ${CELL}`);
  svg.style.transform = arcY ? `translateY(${-arcY}px)` : '';
}

function triggerJump() {
  if (jumping) return false;
  const G = window.JTKWalk?.state?.();
  if (!G || !G.armed) return false;
  if (window.VVDialog?.active) return false;

  const ply = document.getElementById('ply');
  if (!ply || ply.classList.contains('slipping')) return false;

  jumping = true;
  jumpTimer = 0;
  ply.classList.add('jumping');
  setJumpFrame(G.dir, FRAMES[0], 0);
  playJumpSfx();

  let lastT = performance.now();
  function step(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    jumpTimer += dt;

    const total = FRAMES.length * STEP_SEC;
    if (jumpTimer >= total) {
      jumping = false;
      ply.classList.remove('jumping');
      if (jumpSvg) jumpSvg.style.transform = '';
      return;
    }

    const idx = Math.min(FRAMES.length - 1, Math.floor(jumpTimer / STEP_SEC));
    const progress = jumpTimer / total;
    const arc = Math.sin(progress * Math.PI) * JUMP_HEIGHT;
    setJumpFrame(G.dir, FRAMES[idx], arc);
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
  return true;
}

window.addEventListener('keydown', e => {
  if (e.code === 'Space' && !e.repeat) {
    if (triggerJump()) e.preventDefault();
  }
}, true);

window.VVJump = { trigger: triggerJump };
