// Backsound per lantai (mp3). Musik baru bisa bunyi setelah pemain menekan tombol/klik
// satu kali (aturan autoplay browser). Ganti lantai = crossfade ke lagu lantai itu.
// Lantai diketahui dari event 'vv-floor' yang dikirim puzzle.js.

// ---- Pengaturan: nama file di public/assets/audio/ ----
const TRACKS = {
  l1: '/assets/audio/bgm_lantai1.mp3',
  l2: '/assets/audio/bgm_lantai2.mp3',
  out: '/assets/audio/bgm_outdoor.mp3',
};
const VOLUME = 0.4;   // 0..1
const FADE_MS = 800;
const STORE = 'vv-audio-v1';

let floor = 'l1';
let override = null;      // dipakai duel (Sprint C): VVAudio.override('/assets/audio/duel.mp3')
let unlocked = false;
let muted = false;
let cur = null;           // { src, el }
try { muted = localStorage.getItem(STORE) === 'mute'; } catch { /* abaikan */ }

function fade(el, to, ms, done) {
  const from = el.volume, t0 = performance.now();
  const id = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    el.volume = Math.max(0, Math.min(1, from + (to - from) * k));
    if (k >= 1) { clearInterval(id); if (done) done(); }
  }, 40);
}

function wanted() { return override || TRACKS[floor] || TRACKS.l1; }

function apply() {
  if (!unlocked) return;
  const src = wanted();
  if (cur && cur.src === src) {
    cur.el.muted = muted;
    if (cur.el.volume < VOLUME) cur.el.volume = VOLUME;
    if (cur.el.paused && !document.hidden) cur.el.play().catch(() => {});
    return;
  }
  if (cur) { const old = cur.el; fade(old, 0, FADE_MS, () => old.pause()); }
  const el = new Audio(src);
  el.loop = true; el.volume = 0; el.muted = muted;
  el.addEventListener('ended', () => { el.currentTime = 0; el.play().catch(() => {}); });
  el.addEventListener('error', () => console.warn('audio.js: gagal memuat', src));
  el.play().then(() => fade(el, VOLUME, FADE_MS)).catch(() => { unlocked = false; listenUnlock(); });
  cur = { src, el };
}

function unlock() {
  if (unlocked) return;
  unlocked = true;
  window.removeEventListener('pointerdown', unlock, true);
  window.removeEventListener('keydown', unlock, true);
  apply();
}
function listenUnlock() {
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
}
listenUnlock();

window.addEventListener('vv-floor', e => { floor = e.detail; apply(); });
document.addEventListener('visibilitychange', () => {
  if (!cur) return;
  if (document.hidden) cur.el.pause(); else apply();
});

// ---- tombol bisu ----
const gm = document.getElementById('gm') || document.body;
const btn = document.createElement('button');
btn.type = 'button';
btn.style.cssText = 'position:fixed;right:8px;top:8px;padding:4px 8px;background:#1a1b26e6;color:#fff;border:1px solid #414868;border-radius:4px;font:14px monospace;cursor:pointer;z-index:5';
const label = () => { btn.textContent = muted ? '🔇' : '🔊'; btn.title = muted ? 'Nyalakan musik' : 'Matikan musik'; };
btn.addEventListener('click', () => {
  muted = !muted; label();
  try { localStorage.setItem(STORE, muted ? 'mute' : 'on'); } catch { /* abaikan */ }
  unlock(); apply();
});
label();
gm.append(btn);

// ---- ucap salam saat masuk kelas (low coupling via event vv-pos) ----
const salamEl = new Audio('/assets/audio/sfx/ucap-salam.mp3');
salamEl.volume = 0.8;
let lastKelas = null;

window.addEventListener('vv-floor', () => { lastKelas = null; });
window.addEventListener('vv-pos', e => {
  const G = window.JTKWalk && window.JTKWalk.state();
  if (!G || !G.rooms) return;
  const p = e.detail;
  let cur = null;
  for (const r of G.rooms) {
    const o = r.o;
    if (o.c === 'kelas' && p.x >= o.x && p.x <= o.x + o.w && p.y >= o.y && p.y <= o.y + o.h) {
      cur = o.n;
      break;
    }
  }
  if (cur !== lastKelas) {
    if (cur && unlocked && !muted) {
      salamEl.currentTime = 0;
      salamEl.play().catch(() => {});
    }
    lastKelas = cur;
  }
});

window.VVAudio = { override(src) { override = src || null; apply(); } };