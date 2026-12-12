// Dosen patroli (Luffy) di atas "Mode Jalan" denah JTK.
// Satuan denah = meter. Patrol (WASM, Bab 3) bekerja dalam "px sprint" = meter x 32.
import init, { Patrol } from '../pkg/game_wasm.js';

const M = 32;                                   // 1 m = 32 px sprint
const FLOOR = 'l1';                             // lantai tempat dosen patroli
const ROUTE = { a: [50, 23.2], b: [76, 23.2] }; // meter, di tengah "koridor" Lt 1
const SPRITE = '/assets/sprite/luffy.png';      // sheet 4x4, frame 64x64 (baris: bawah, kiri, kanan, atas)
const SCALE = 1;                                // ubah bila Luffy terlihat terlalu besar/kecil
const SC = 0.8 * SCALE, PX = 1 / 32, NS = 'http://www.w3.org/2000/svg';

const el = (tag, attrs, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
};

function build() {
  const g = el('g', { id: 'dosen' });
  const cone = el('path', { 'fill-opacity': '.28', 'stroke-opacity': '.6', 'stroke-width': '.03' }, g);
  el('ellipse', { cx: 0, cy: 0.04, rx: 0.34 * SC, ry: 0.12 * SC, fill: '#000', 'fill-opacity': '.28' }, g);
  const frames = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    const s = el('svg', {
      x: -SC, y: -61 * PX * SC, width: 2 * SC, height: 2 * SC,
      viewBox: `${c * 64} ${r * 64} 64 64`, overflow: 'hidden', visibility: 'hidden',
    }, g);
    el('image', { href: SPRITE, width: 256, height: 256, style: 'image-rendering:pixelated' }, s);
    frames[r * 4 + c] = s;
  }
  const mark = el('text', {
    x: 0, y: -1.8, 'text-anchor': 'middle', 'font-size': 0.9, 'font-weight': 700,
    fill: '#ff3030', stroke: '#fff', 'stroke-width': 0.04, visibility: 'hidden',
  }, g);
  mark.textContent = '!';
  return { g, cone, frames, mark, shown: -1, front: false };
}

// kerucut pandang di lantai, searah gerak dosen (sudut +-fov/2, jari-jari = range)
function conePath(dx, dy, range, fovDeg) {
  const a0 = Math.atan2(dy, dx), h = (fovDeg * Math.PI) / 360, r = range / M;
  const p = (a) => `${(Math.cos(a) * r).toFixed(3)} ${(Math.sin(a) * r).toFixed(3)}`;
  return `M0 0 L${p(a0 - h)} A${r} ${r} 0 0 1 ${p(a0 + h)} Z`;
}

let patrol, parts, hud, lastCount = -1;

function frame(dt, G) {
  const here = G.fl === FLOOR;
  // pemain di lantai lain = sangat jauh, jadi tidak pernah "ketahuan"
  patrol.update(here ? G.px * M : 1e6, here ? G.py * M : 1e6, dt);
  const g = parts.g;
  g.style.display = here ? '' : 'none';
  if (!here) return;

  const x = patrol.pos_x() / M, y = patrol.pos_y() / M, dx = patrol.dir_x(), dy = patrol.dir_y();
  g.setAttribute('transform', `translate(${x.toFixed(3)} ${y.toFixed(3)})`);

  const dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : (dy < 0 ? 3 : 0); // 0 bawah,1 kiri,2 kanan,3 atas
  const id = dir * 4 + (Math.floor(performance.now() / 160) % 4);
  if (id !== parts.shown) {
    if (parts.shown >= 0) parts.frames[parts.shown].setAttribute('visibility', 'hidden');
    parts.frames[id].setAttribute('visibility', 'visible');
    parts.shown = id;
  }

  const spotted = patrol.is_spotted(), col = spotted ? '#ff3b3b' : '#ffd84a';
  parts.cone.setAttribute('d', conePath(dx, dy, patrol.range(), patrol.fov_degrees()));
  parts.cone.setAttribute('fill', col);
  parts.cone.setAttribute('stroke', col);
  parts.mark.setAttribute('visibility', spotted ? 'visible' : 'hidden');

  // urutan gambar terhadap pemain: y lebih besar = lebih depan
  const front = y > G.py;
  if (front !== parts.front) {
    parts.front = front;
    const cam = g.parentNode;
    if (front) cam.appendChild(g); else cam.insertBefore(g, document.getElementById('ply'));
  }

  const n = patrol.spotted_count();
  if (n !== lastCount) { lastCount = n; hud.textContent = `Ketahuan dosen: ${n}x`; }
}

async function main() {
  await init(); // memuat ../pkg/game_wasm_bg.wasm
  patrol = new Patrol(ROUTE.a[0] * M, ROUTE.a[1] * M, ROUTE.b[0] * M, ROUTE.b[1] * M);
  parts = build();
  const cam = document.getElementById('cam');
  cam.insertBefore(parts.g, document.getElementById('ply'));
  hud = document.createElement('div');
  hud.style.cssText = 'position:absolute;left:12px;top:52px;background:#14141cd9;color:#fff;padding:6px 11px;border-radius:8px;font:13px system-ui,sans-serif;pointer-events:none';
  document.getElementById('gm').appendChild(hud);
  JTKWalk.hooks.frame = frame;
  JTKWalk.start();
}
main().catch((e) => console.error('[dosen] gagal dimuat:', e));
