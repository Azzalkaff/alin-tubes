// Duel & Prediksi Markov Sprint 3 di Lantai 2 (Denah JTK).
// Memakai struct `Game` dari ../pkg/game_wasm.js TANPA memanggil init() lagi (sudah di-init patrol.js).

import { Game } from '../pkg/game_wasm.js';

const FLOOR = 'l2';
const NS = 'http://www.w3.org/2000/svg';
const ENEMY_META = [
  { id: 0, name: 'Dosen Penguji', img: '/assets/sprite/luffy.png', sheet: true, filter: 'hue-rotate(190deg)', x: 35, y: 23, w: 1.6, h: 1.6 },
  { id: 1, name: 'Laporan Praktikum', img: '/assets/sprite/tugas_kertas.png', sheet: false, filter: '', x: 65, y: 23, w: 1.2, h: 1.2 },
  { id: 2, name: 'Laptop Lowbat', img: '/assets/sprite/tugas_laptop.png', sheet: false, filter: '', x: 55, y: 23, w: 1.2, h: 1.2 },
  { id: 3, name: 'Deadline Tengah Malam', img: '/assets/sprite/tugas_jam.png', sheet: false, filter: '', x: 45, y: 23, w: 1.2, h: 1.2 },
];
const PARTY_NAMES = ['Slime Tunas', 'Laporan Praktikum', 'Laptop Lowbat', 'Deadline Tengah Malam', 'Slime Bara'];
const PARTY_IMGS = [
  '/sprites/moss-monster.png',
  '/assets/sprite/tugas_kertas.png',
  '/assets/sprite/tugas_laptop.png',
  '/assets/sprite/tugas_jam.png',
  '/sprites/moss-monster.png',
];
const ACTION_NAMES = { attack: 'Serang', guard: 'Bertahan', capture: 'Tangkap' };
const OUTCOME_NAMES = { won: 'Menang!', lost: 'Kalah!', caught: 'Tugas berhasil dikumpulkan / ditangkap!' };

let game = null;
let layer = null;
let nearbyId = null;
let maxPlayer = 34;
let maxEnemy = 35;
let correctPred = 0;
let attemptedPred = 0;

function ensureGame() {
  if (game) return game;
  try {
    game = new Game((Date.now() >>> 0) || 1, 0, []);
    return game;
  } catch {
    return null;
  }
}

// ---------- UI ----------
const style = document.createElement('style');
style.textContent = `
  #vv-duel-prompt{position:fixed;left:50%;bottom:84px;transform:translateX(-50%);padding:8px 14px;
    background:#1a1b26f2;color:#e0af68;border:2px solid #e0af68;border-radius:8px;font:13px monospace;
    cursor:pointer;z-index:6;display:none;box-shadow:0 4px 16px #0008}
  #vv-duel{position:fixed;inset:0;background:#0d101ad9;display:none;align-items:center;justify-content:center;
    padding:12px;z-index:12;font:13px/1.45 system-ui,-apple-system,sans-serif;color:#e6edf3}
  #vv-duel .card{width:min(680px,96vw);max-height:92vh;overflow:auto;background:#161b26;border:2px solid #414868;
    border-radius:10px;padding:14px;box-shadow:0 12px 36px #000b}
  #vv-duel .top{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px}
  #vv-duel h2{margin:0;font-size:16px;color:#e0af68}
  #vv-duel .arena{display:grid;grid-template-columns:1fr 1fr;gap:12px;background:linear-gradient(#355268 0 34%,#67876b 34% 66%,#3e604e 66%);
    border:1px solid #7a9b86;border-radius:8px;padding:12px;margin-bottom:10px}
  #vv-duel .side{background:#192234e8;padding:8px 10px;border-radius:6px}
  #vv-duel .side img{width:76px;height:76px;object-fit:contain;image-rendering:pixelated;display:block;margin:0 auto 6px}
  #vv-duel .bar{height:10px;background:#293244;border-radius:5px;overflow:hidden;margin-top:4px}
  #vv-duel .bar>div{height:100%;background:#9ece6a;transform-origin:left;transition:transform .3s ease}
  #vv-duel .side.enemy .bar>div{background:#f7768e}
  #vv-duel .box{background:#1f2636;border:1px solid #3b4261;border-radius:6px;padding:10px;margin-bottom:10px}
  #vv-duel table{border-collapse:collapse;font-size:12px;margin:6px 0}
  #vv-duel th,#vv-duel td{padding:3px 8px;border-bottom:1px solid #3b4261;text-align:right}
  #vv-duel th:first-child,#vv-duel td:first-child{text-align:left}
  #vv-duel .acts{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
  #vv-duel button{background:#293244;color:#fff;border:1px solid #565f89;border-radius:6px;padding:7px 12px;cursor:pointer;font-weight:600}
  #vv-duel button:hover:not(:disabled){border-color:#e0af68}
  #vv-duel button:disabled{opacity:.45;cursor:not-allowed}
  #vv-duel select,#vv-duel input{background:#111520;color:#fff;border:1px solid #565f89;border-radius:5px;padding:5px 8px}
  @media(max-width:520px){#vv-duel .arena{grid-template-columns:1fr}}`;
document.head.append(style);

const promptBtn = document.createElement('button');
promptBtn.id = 'vv-duel-prompt';
promptBtn.type = 'button';
(document.getElementById('gm') || document.body).append(promptBtn);

const overlay = document.createElement('div');
overlay.id = 'vv-duel';
overlay.innerHTML = `
  <div class="card">
    <div class="top">
      <h2 id="duel-title">Tanding</h2>
      <label style="font-size:12px">Pendamping: <select id="duel-party"></select></label>
    </div>
    <div class="arena">
      <div class="side player">
        <img id="duel-p-img" alt="">
        <div id="duel-p-hp" style="font-size:12px;font-weight:600"></div>
        <div class="bar"><div id="duel-p-bar"></div></div>
      </div>
      <div class="side enemy">
        <img id="duel-e-img" alt="">
        <div id="duel-e-hp" style="font-size:12px;font-weight:600"></div>
        <div class="bar"><div id="duel-e-bar"></div></div>
      </div>
    </div>
    <div id="duel-challenge" class="box" hidden>
      <div style="font-weight:600;color:#e0af68;margin-bottom:4px">Prediksi peluang Serang (Rantai Markov)</div>
      <div id="duel-prob" style="font-size:12px;margin-bottom:4px"></div>
      <table>
        <thead><tr><th>Dari \\ Ke</th><th>Serang</th><th>Bertahan</th></tr></thead>
        <tbody><tr><td>Serang</td><td>0,8</td><td>0,2</td></tr><tr><td>Bertahan</td><td>0,3</td><td>0,7</td></tr></tbody>
      </table>
      <label style="font-size:12px">Peluang Serang berikutnya (%):
        <input id="duel-pred" type="number" min="0" max="100" step="0.1" style="width:90px">
      </label>
      <div style="font-size:11px;color:#a9b1d6;margin-top:3px">Bulatkan ke 1 desimal (mis. 65.0), lalu pilih aksi. Kosongkan untuk melewati.</div>
    </div>
    <div id="duel-turn" class="box" hidden>
      <div id="duel-turn-title" style="font-weight:600;margin-bottom:2px"></div>
      <div id="duel-turn-act" style="font-size:12px"></div>
      <div id="duel-turn-hp" style="font-size:12px"></div>
      <div id="duel-turn-pred" style="font-size:12px;color:#9ece6a;margin-top:2px"></div>
    </div>
    <div id="duel-result" style="font-weight:600;color:#e0af68;margin-bottom:8px"></div>
    <div class="acts">
      <button type="button" data-act="attack">Serang</button>
      <button type="button" data-act="guard">Bertahan</button>
      <button type="button" data-act="capture">Tangkap</button>
      <span style="flex:1"></span>
      <button type="button" id="duel-close">Kembali ke Denah</button>
    </div>
    <div id="duel-hint" style="font-size:11px;color:#a9b1d6;margin-top:6px"></div>
  </div>`;
(document.getElementById('gm') || document.body).append(overlay);

const q = id => overlay.querySelector('#' + id);
const isOpen = () => overlay.style.display === 'flex';
const snap = () => JSON.parse(game.snapshot());
const fighting = s => s.encounter != null && s.outcome === 'ongoing';

function renderDuel() {
  if (!game) return;
  const s = snap();
  const act = fighting(s);
  const party = [...s.starters, ...s.catches];
  const sel = q('duel-party');
  sel.replaceChildren(...party.map(id => new Option(PARTY_NAMES[id] || `Slime ${id}`, String(id))));
  sel.value = String(s.active_slime ?? 0);
  sel.disabled = act;

  const meta = ENEMY_META.find(e => e.id === s.encounter) || ENEMY_META[0];
  q('duel-title').textContent = s.encounter === 0 ? 'Ujian: Lawan Dosen Penguji' : `Tugas: ${meta.name}`;

  const pImg = q('duel-p-img');
  pImg.src = PARTY_IMGS[s.active_slime] || PARTY_IMGS[0];
  pImg.style.filter = s.active_slime === 4 ? 'hue-rotate(300deg) saturate(1.55)' : '';

  const eImg = q('duel-e-img');
  eImg.src = meta.img;
  eImg.style.filter = meta.filter || '';

  q('duel-p-hp').textContent = `${PARTY_NAMES[s.active_slime]} · ${s.player_hp} / ${maxPlayer} HP`;
  q('duel-e-hp').textContent = `${meta.name} · ${s.enemy_hp} / ${maxEnemy} HP`;
  q('duel-p-bar').style.transform = `scaleX(${Math.max(0, s.player_hp / maxPlayer)})`;
  q('duel-e-bar').style.transform = `scaleX(${Math.max(0, s.enemy_hp / maxEnemy)})`;

  const trainer = s.encounter === 0;
  q('duel-challenge').hidden = !trainer || !act;
  q('duel-pred').disabled = !trainer || !act;
  const [atk, grd] = s.probabilities.map(p => (p * 100).toLocaleString('id-ID', { maximumFractionDigits: 4 }));
  q('duel-prob').textContent = `Distribusi saat ini: Serang ${atk}% · Bertahan ${grd}%`;

  for (const btn of overlay.querySelectorAll('[data-act]')) {
    btn.hidden = btn.dataset.act === 'capture' && trainer;
    btn.disabled = !act;
  }
  q('duel-close').hidden = act;
  q('duel-result').textContent = act
    ? ''
    : (OUTCOME_NAMES[s.outcome] || s.outcome) +
      (trainer ? ` · Skor prediksi: ${correctPred} tepat dari ${attemptedPred} percobaan.` : '');
  q('duel-hint').textContent = !trainer && act ? 'Tangkap saat HP tugas tersisa setengah atau kurang.' : '';
}

function startDuel(encounterId) {
  const g = ensureGame();
  if (!g) return;
  correctPred = 0;
  attemptedPred = 0;
  q('duel-turn').hidden = true;
  q('duel-pred').value = '';
  if (!g.begin(encounterId)) return;
  const s = snap();
  maxPlayer = s.player_hp;
  maxEnemy = s.enemy_hp;
  overlay.style.display = 'flex';
  promptBtn.style.display = 'none';
  renderDuel();
}

q('duel-party').addEventListener('change', e => {
  if (!game) return;
  game.select_slime(Number(e.target.value));
  renderDuel();
});

for (const btn of overlay.querySelectorAll('[data-act]')) {
  btn.addEventListener('click', () => {
    if (!game) return;
    const before = snap();
    const raw = q('duel-pred').value.trim();
    const guess = before.encounter === 0 && raw !== '' ? Math.round(Number(raw) * 10) / 10 : null;
    const res = game.act(btn.dataset.act);
    if (!res) return;
    const turn = JSON.parse(res);
    const after = snap();
    q('duel-pred').value = '';

    q('duel-turn-title').textContent = `Ringkasan giliran ${turn.turn_no}`;
    q('duel-turn-act').textContent = `Aksi Anda: ${ACTION_NAMES[turn.action]} · Aksi lawan: ${ACTION_NAMES[turn.enemy_action]}`;
    q('duel-turn-hp').textContent = `${PARTY_NAMES[before.active_slime]} ${before.player_hp} → ${after.player_hp} HP · Lawan ${before.enemy_hp} → ${after.enemy_hp} HP`;
    if (before.encounter === 0) {
      const pct = Math.round(after.probabilities[0] * 1000) / 10;
      let verdict = 'Prediksi dilewati.';
      if (guess !== null && Number.isFinite(guess)) {
        attemptedPred++;
        const ok = guess === pct;
        if (ok) correctPred++;
        verdict = `Prediksi ${guess.toLocaleString('id-ID')}% ${ok ? 'tepat (+1 poin)' : 'keliru'}.`;
      }
      q('duel-turn-pred').textContent = `${verdict} Peluang Serang hasil P·x: ${pct.toLocaleString('id-ID')}%.`;
    } else {
      q('duel-turn-pred').textContent = '';
    }
    q('duel-turn').hidden = false;
    renderDuel();
  });
}

q('duel-close').addEventListener('click', () => {
  overlay.style.display = 'none';
});

promptBtn.addEventListener('click', () => {
  if (nearbyId != null) startDuel(nearbyId);
});

// ---------- Peta Lantai 2 ----------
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

  layer = el('g', { id: 'duel-layer', style: 'display:none' });
  for (const m of ENEMY_META) {
    const g = el('g', { style: 'cursor:pointer' });
    if (m.sheet) {
      const sv = el('svg', { x: m.x - m.w / 2, y: m.y - m.h + 0.1, width: m.w, height: m.h, viewBox: '0 0 64 64', overflow: 'hidden' });
      const im = el('image', { href: m.img, width: '256', height: '256', preserveAspectRatio: 'none' });
      im.style.imageRendering = 'pixelated';
      if (m.filter) im.style.filter = m.filter;
      sv.append(im);
      g.append(sv);
    } else {
      const im = el('image', { href: m.img, x: m.x - m.w / 2, y: m.y - m.h + 0.1, width: m.w, height: m.h, preserveAspectRatio: 'xMidYMid meet' });
      im.style.imageRendering = 'pixelated';
      g.append(im);
    }
    const lb = el('text', {
      x: m.x, y: m.y + 0.45, 'font-size': '0.32', 'text-anchor': 'middle',
      fill: '#fff', 'paint-order': 'stroke', stroke: '#12121a', 'stroke-width': '0.1',
    });
    lb.textContent = m.name;
    g.append(lb);
    g.addEventListener('click', () => {
      if (nearbyId === m.id) startDuel(m.id);
    });
    layer.append(g);
  }
  cam.insertBefore(layer, ply);
  return layer;
}

function setVisible(fl) {
  const g = ensureLayer();
  if (g) g.style.display = fl === FLOOR ? '' : 'none';
}

window.addEventListener('vv-floor', e => {
  setVisible(e.detail);
  if (e.detail !== FLOOR) {
    nearbyId = null;
    promptBtn.style.display = 'none';
  }
});

window.addEventListener('vv-pos', e => {
  const p = e.detail;
  setVisible(p.fl);
  const G = window.JTKWalk && window.JTKWalk.state();
  if (isOpen() && G) G.keys.clear();

  if (p.fl !== FLOOR || isOpen()) {
    promptBtn.style.display = 'none';
    return;
  }

  let best = null;
  let bestD = 1.9;
  for (const m of ENEMY_META) {
    const d = Math.hypot(p.x - m.x, p.y - m.y);
    if (d < bestD) { bestD = d; best = m; }
  }
  if (best) {
    nearbyId = best.id;
    promptBtn.textContent = `[E / Klik] Tanding: ${best.name}`;
    promptBtn.style.display = 'block';
  } else {
    nearbyId = null;
    promptBtn.style.display = 'none';
  }
});

window.addEventListener('keydown', e => {
  if (isOpen()) {
    // Biarkan mengetik angka di input prediksi tanpa dicegat listener denah
    if (document.activeElement === q('duel-pred')) e.stopPropagation();
    return;
  }
  if ((e.code === 'KeyE' || e.code === 'Enter') && nearbyId != null) {
    if (window.VVDialog && window.VVDialog.active) return;
    e.preventDefault();
    e.stopPropagation();
    startDuel(nearbyId);
  }
}, true);

window.VVDuel = {
  get active() { return isOpen(); },
  open: startDuel,
};
