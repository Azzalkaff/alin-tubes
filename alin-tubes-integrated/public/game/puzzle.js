// Puzzle tangga (Bab 4): pungut balok vektor di Lantai 1, pilih dua sebagai basis,
// cari c1, c2 sehingga c1*a + c2*b = (4, 2). Matematika ada di Rust (puzzle.rs).
// WASM sudah di-init oleh patrol.js (modul yang sama), jadi di sini TIDAK memanggil init().
import { basis_spans_plane, basis_check } from '../pkg/game_wasm.js';
import { drawVectorPreview } from './vector-preview.js';

// ---- Pengaturan (ubah di sini bila denah/aset berubah) ----
const FLOOR = 'l1';
const TARGET = { x: 4, y: 2 };
const IMG = {
  locked: '/assets/sprite/tangga_terkunci.png',
  open: '/assets/sprite/tangga_terbuka.png',
  blocks: '/assets/sprite/balok_vektor.png', // sheet 4 sel mendatar: A B C D
};
const STAIR = { x: 71.5, y: 38, w: 9, h: 7 }; // satu ruang tangga U (meter)
const BLOCKS = [ // posisi (meter) di koridor Lt 1; A dan B sejajar = jebakan
  { id: 0, label: 'A', x: 1, y: 2, at: [40, 23.8] },
  { id: 1, label: 'B', x: 2, y: 4, at: [46, 23.8] },
  { id: 2, label: 'C', x: 1, y: 1, at: [56, 22.6] },
  { id: 3, label: 'D', x: 1, y: -1, at: [74, 24.4] },
];
const PICK_RADIUS = 0.9; // meter
const STORE = 'vv-puzzle-v1';
const NS = 'http://www.w3.org/2000/svg';

function main() {
  const W = window.JTKWalk;
  const ply = document.getElementById('ply');
  if (!W || !ply) { console.warn('puzzle.js: JTKWalk/#ply tidak ditemukan'); return; }

  // ---- state + simpan sementara (nanti diganti SQLite) ----
  const state = { got: [], open: false };
  try {
    const s = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (s && Array.isArray(s.got)) { state.got = s.got; state.open = !!s.open; }
  } catch { /* mulai dari awal */ }
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* abaikan */ } };
  const inventory = () => BLOCKS.filter(b => state.got.includes(b.id));

  // ---- gambar di dunia (di dalam #cam, tepat di bawah pemain) ----
  const el = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.append(n);
    return n;
  };
  const layer = el('g', { id: 'puzzle-layer' });
  ply.parentNode.insertBefore(layer, ply);
  const stair = el('image', {
    x: STAIR.x, y: STAIR.y, width: STAIR.w, height: STAIR.h,
    preserveAspectRatio: 'none', href: state.open ? IMG.open : IMG.locked,
  }, layer);
  stair.style.imageRendering = 'pixelated';
  const blockNodes = new Map();
  BLOCKS.forEach((b, i) => {
    const s = el('svg', {
      x: b.at[0] - 0.5, y: b.at[1] - 0.8, width: 1, height: 1,
      viewBox: `${i} 0 1 1`, overflow: 'hidden',
    }, layer);
    const im = el('image', { x: 0, y: 0, width: 4, height: 1, preserveAspectRatio: 'none', href: IMG.blocks }, s);
    im.style.imageRendering = 'pixelated';
    blockNodes.set(b.id, s);
    if (state.got.includes(b.id)) s.style.display = 'none';
  });

  // ---- HUD inventori + toast ----
  const gm = document.getElementById('gm') || document.body;
  const hud = document.createElement('div');
  hud.style.cssText = 'position:fixed;left:8px;bottom:8px;padding:6px 10px;background:#1a1b26e6;color:#e0af68;font:12px monospace;border-radius:4px;z-index:5';
  gm.append(hud);
  const toastEl = document.createElement('div');
  toastEl.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);padding:8px 14px;background:#1a1b26f2;color:#fff;border:1px solid #e0af68;font:13px monospace;border-radius:4px;z-index:6;display:none';
  gm.append(toastEl);
  let toastT = 0;
  function toast(text) {
    toastEl.textContent = text; toastEl.style.display = '';
    clearTimeout(toastT); toastT = setTimeout(() => { toastEl.style.display = 'none'; }, 2600);
  }
  function renderHud() {
    const inv = inventory().map(b => `${b.label}(${b.x},${b.y})`);
    hud.textContent = state.open ? 'Tangga Lt 2 terbuka ✔'
      : `Balok vektor: ${inv.length ? inv.join(' · ') : 'kosong (cari di koridor Lt 1)'}`;
  }
  renderHud();

  // ---- dialog puzzle (dari Sprint 2, diganti ke Tangga Lt 2) ----
  const style = document.createElement('style');
  style.textContent = `
    #vv-dlg{width:min(420px,calc(100% - 24px));padding:18px;border:2px solid #e0af68;border-radius:8px;background:#24283b;color:#fff;font:13px monospace}
    #vv-dlg::backdrop{background:#11131ccc}
    #vv-dlg h2{margin-top:0}
    #vv-dlg .f{display:grid;grid-template-columns:1fr 1fr;gap:8px}
    #vv-dlg label{display:grid;gap:4px;min-width:0}
    #vv-dlg input,#vv-dlg select{width:100%;padding:8px;font-size:16px}
    #vv-fb{min-height:2.6em;color:#e0af68}
    #vv-plot{display:block;width:100%;height:150px;background:#171925}
    #vv-dlg button{padding:8px 12px;border:0;border-radius:4px;background:#e0af68;color:#1a1b26;font:inherit;cursor:pointer}
    #vv-dlg button:disabled{opacity:.5;cursor:default}
    #vv-dlg .cancel{background:#414868;color:#fff}`;
  document.head.append(style);
  const dlg = document.createElement('dialog');
  dlg.id = 'vv-dlg';
  dlg.innerHTML = `
    <h2>Tangga Lt 2 terkunci</h2>
    <p>Pilih dua balok sebagai kolom basis B. Cari c₁ dan c₂ sehingga Bc = (${TARGET.x}, ${TARGET.y}).</p>
    <form id="vv-form">
      <div class="f">
        <label>Kolom pertama<select id="vv-s1" required></select></label>
        <label>Kolom kedua<select id="vv-s2" required></select></label>
      </div>
      <p id="vv-fb" aria-live="polite"></p>
      <div class="f">
        <label>c₁<input id="vv-c1" type="number" step="0.5" required></label>
        <label>c₂<input id="vv-c2" type="number" step="0.5" required></label>
      </div>
      <svg id="vv-plot" viewBox="0 0 340 196" role="img" aria-label="Lintasan vektor"></svg>
      <p id="vv-cap" style="margin:4px 0 10px"></p>
      <p><button id="vv-go" type="submit" disabled>Bangun tangga</button>
         <button type="button" class="cancel" id="vv-x">Kembali</button></p>
    </form>`;
  document.body.append(dlg);
  const $ = id => dlg.querySelector(id);
  const s1 = $('#vv-s1'), s2 = $('#vv-s2'), c1 = $('#vv-c1'), c2 = $('#vv-c2');
  const fb = $('#vv-fb'), go = $('#vv-go'), plot = $('#vv-plot'), cap = $('#vv-cap');
  let pendingLink = null;

  const pick = sel => inventory().find(b => String(b.id) === sel.value);
  function refresh() {
    const a = pick(s1), b = pick(s2);
    const dependent = !!(a && b && (a.id === b.id || !basis_spans_plane(a.x, a.y, b.x, b.y)));
    drawVectorPreview(plot, cap, a, b, c1.valueAsNumber, c2.valueAsNumber, dependent);
    go.disabled = true;
    if (inventory().length < 2) { fb.textContent = 'Pungut minimal dua balok di koridor Lantai 1.'; return; }
    if (!a || !b) { fb.textContent = 'Pilih dua vektor untuk diperiksa.'; return; }
    if (dependent) { fb.textContent = 'Vektor dependen. Pasangan ini tidak membentang ℝ².'; return; }
    fb.textContent = 'Basis valid. Masukkan koordinat target sesuai urutan kolom.';
    go.disabled = false;
  }
  function openDialog() {
    for (const s of [s1, s2]) {
      s.replaceChildren(new Option('Pilih vektor', ''));
      for (const b of inventory()) s.add(new Option(`${b.label} (${b.x}, ${b.y})`, b.id));
    }
    c1.value = ''; c2.value = '';
    refresh();
    dlg.showModal();
  }
  for (const n of [s1, s2, c1, c2]) { n.addEventListener('change', refresh); n.addEventListener('input', refresh); }
  $('#vv-x').addEventListener('click', () => dlg.close());
  $('#vv-form').addEventListener('submit', e => {
    e.preventDefault();
    if (go.disabled) return;
    const a = pick(s1), b = pick(s2);
    if (basis_check(a.x, a.y, b.x, b.y, TARGET.x, TARGET.y, c1.valueAsNumber, c2.valueAsNumber)) {
      state.open = true; save(); renderHud();
      stair.setAttribute('href', IMG.open);
      dlg.close();
      toast('Tangga terbangun! Silakan naik ke Lantai 2.');
      window.dispatchEvent(new CustomEvent('vv-event', { detail: 'stair_open' }));
      if (pendingLink) W.tp(pendingLink);
      return;
    }
    fb.textContent = `Belum tepat. Hitung kembali c₁·b₁ + c₂·b₂ untuk target (${TARGET.x}, ${TARGET.y}).`;
  });

  // ---- hook ke denah (dirantai dengan hook milik patrol.js) ----
  function chain(name, mine) {
    let other = W.hooks[name] || null;
    Object.defineProperty(W.hooks, name, {
      configurable: true,
      get() {
        return (...args) => {
          const r1 = other ? other(...args) : undefined;
          const r2 = mine(...args);
          return (r1 === false || r2 === false) ? false : (r2 ?? r1);
        };
      },
      set(fn) { other = fn; }, // patrol.js boleh menimpa hook-nya; hook kita tetap jalan
    });
  }
  function clearKeys(G) {
    const k = G.keys;
    if (k && typeof k === 'object' && !(k instanceof Set) && !Array.isArray(k)) for (const p in k) k[p] = false;
  }
  let lastFl = null;
  chain('frame', (dt, G) => {
    layer.style.display = G.fl === FLOOR ? '' : 'none';
    if (G.fl !== lastFl) { lastFl = G.fl; window.dispatchEvent(new CustomEvent('vv-floor', { detail: G.fl })); }
    if (dlg.open || (window.VVDialog && window.VVDialog.active)) clearKeys(G); // jangan jalan selagi dialog terbuka
    window.dispatchEvent(new CustomEvent('vv-pos', { detail: { x: G.px, y: G.py, fl: G.fl } }));
    if (G.fl !== FLOOR) return;
    for (const b of BLOCKS) {
      if (state.got.includes(b.id)) continue;
      if (Math.hypot(G.px - b.at[0], G.py - b.at[1]) < PICK_RADIUS) {
        state.got.push(b.id); save();
        blockNodes.get(b.id).style.display = 'none';
        renderHud();
        toast(`Dapat balok ${b.label} (${b.x}, ${b.y})`);
      }
    }
  });
  chain('beforeLink', L => {
    if (!(L.f === 'l1' && L.t === 'l2') || state.open) return undefined;
    pendingLink = L;
    openDialog();
    return false; // blokir perpindahan lantai
  });

  window.VVPuzzle = { state, reset() { localStorage.removeItem(STORE); location.reload(); } };
}

main();