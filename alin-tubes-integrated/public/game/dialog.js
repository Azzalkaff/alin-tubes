// Dialog bergaya visual novel: kotak di bawah layar, potret karakter, teks mengetik,
// dan LIP-SYNC: tiap huruf yang diketik memilih bentuk mulut (M0..M10).
// Isi cerita ada di dialogs.json. File ini hanya mesinnya.
//
// Info dari luar (dikirim puzzle.js):
//   event 'vv-pos'   detail {x, y, fl}   tiap frame (posisi pemain, meter)
//   event 'vv-event' detail 'stair_open' dst. (pemicu bertipe "on")
// API: VVDialog.play('id_adegan'), VVDialog.flag('nama', true), VVDialog.reset(), VVDialog.active

const CFG_URL = new URL('./dialog.json', import.meta.url);
const STORE = 'vv-story-v1';
const CHAR_MS = 38;       // jeda antar huruf
const PAUSE_COMMA = 160;  // tambahan jeda setelah , ; :
const PAUSE_END = 280;    // tambahan jeda setelah . ? !

// Huruf -> nomor viseme (M). 0 = mulut tertutup (diam).
const VISEME = {
  b: 1, m: 1, p: 1,                            // M1 bibir menutup
  a: 2,                                        // M2 "ah"
  e: 3,                                        // M3 "eh"
  i: 4,                                        // M4 "ee"
  o: 5,                                        // M5 "oh"
  u: 6, w: 6,                                  // M6 "oo"
  f: 7, v: 7,                                  // M7 gigi atas di bibir bawah
  l: 8, t: 8, d: 8, n: 8, r: 8,                // M8 ujung lidah di gigi atas
  s: 9, z: 9, c: 9, j: 9, x: 9,                // M9 gigi hampir tertutup
  k: 10, g: 10, h: 10, y: 10, q: 10,           // M10 setengah terbuka santai
};

let cfg = null;
let flags = {};
let active = false;
let pending = false;
let scene = null, lineIdx = 0, typing = null, timer = 0;
try { flags = JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch { flags = {}; }
const saveFlags = () => { try { localStorage.setItem(STORE, JSON.stringify(flags)); } catch { /* abaikan */ } };

// ---------- UI ----------
const style = document.createElement('style');
style.textContent = `
  #vv-say{position:fixed;left:50%;bottom:44px;transform:translateX(-50%);width:min(760px,94vw);
    display:none;gap:16px;align-items:stretch;padding:12px 16px;background:#1a1b26f2;color:#fff;
    border:2px solid var(--c,#e0af68);border-radius:8px;font:14px/1.5 monospace;z-index:7;cursor:pointer}
  #vv-say img{width:240px;height:300px;object-fit:contain;object-position:bottom center;background:transparent;
    margin-top:-150px;margin-bottom:-12px;align-self:flex-end;flex:none;pointer-events:none}
  #vv-say .b{display:flex;flex-direction:column;min-width:0;flex:1}
  #vv-say .n{font-weight:bold;color:var(--c,#e0af68);margin-bottom:4px}
  #vv-say .t{flex:1;min-height:3.2em;white-space:pre-wrap}
  #vv-say .h{align-self:flex-end;color:#a9b1d6;font-size:12px;visibility:hidden}
  @media (max-width:480px){#vv-say img{width:140px;height:180px;margin-top:-75px}}`;
document.head.append(style);
const box = document.createElement('div');
box.id = 'vv-say';
box.innerHTML = '<img alt=""><div class="b"><div class="n"></div><div class="t"></div><div class="h">▼ ketuk / Enter</div></div>';
(document.getElementById('gm') || document.body).append(box);
const img = box.querySelector('img'), nameEl = box.querySelector('.n'),
      textEl = box.querySelector('.t'), hintEl = box.querySelector('.h');
img.addEventListener('error', () => { img.style.visibility = 'hidden'; });
img.addEventListener('load', () => { img.style.visibility = ''; });

// ---------- mulut ----------
function mouthSrc(ch, v) {
  const m = ch.mouths;
  if (!m) return '';
  const f = m.files[v] ?? m.files[0];
  return `${m.dir}${f}${m.ext || '.png'}`;
}
function setMouth(ch, v) {
  const src = mouthSrc(ch, v);
  if (!src) { img.style.visibility = 'hidden'; return; }
  if (!img.src.endsWith(src)) img.src = src;
}
function preload(ch) {
  if (!ch.mouths) return;
  for (const f of ch.mouths.files) new Image().src = `${ch.mouths.dir}${f}${ch.mouths.ext || '.png'}`;
}
const visemeFor = c => VISEME[(c || '').toLowerCase()] ?? 0;

// ---------- mesin dialog ----------
function startLine() {
  const ln = scene.lines[lineIdx];
  const ch = cfg.characters[ln.c] || { name: ln.c || '?', color: '#e0af68' };
  box.style.setProperty('--c', ch.color || '#e0af68');
  nameEl.textContent = ch.name || ln.c;
  textEl.textContent = '';
  hintEl.style.visibility = 'hidden';
  typing = { ch, text: ln.t, pos: 0 };
  setMouth(ch, 0);
  clearTimeout(timer);
  timer = setTimeout(typeNext, 160);
}
function typeNext() {
  if (!typing) return;
  typing.pos++;
  const c = typing.text[typing.pos - 1];
  textEl.textContent = typing.text.slice(0, typing.pos);
  setMouth(typing.ch, visemeFor(c));
  if (typing.pos >= typing.text.length) { finishLine(); return; }
  let d = CHAR_MS;
  if (',;:'.includes(c)) { d += PAUSE_COMMA; setMouth(typing.ch, 0); }
  if ('.?!'.includes(c)) { d += PAUSE_END; setMouth(typing.ch, 0); }
  timer = setTimeout(typeNext, d);
}
function finishLine() {
  clearTimeout(timer);
  const t = typing;
  textEl.textContent = t.text;
  setTimeout(() => setMouth(t.ch, 0), 120);
  typing = null;
  hintEl.style.visibility = 'visible';
}
function advance() {
  if (!active) return;
  if (typing) { finishLine(); return; }
  lineIdx++;
  if (lineIdx >= scene.lines.length) { end(); return; }
  startLine();
}
function end() {
  clearTimeout(timer);
  box.style.display = 'none';
  Object.assign(flags, scene.set || {});
  saveFlags();
  scene = null; typing = null; active = false;
}
function play(id) {
  if (!cfg || active) return false;
  const s = cfg.scenes[id];
  if (!s || !s.lines || !s.lines.length) { console.warn('dialog.js: adegan tidak ada:', id); return false; }
  scene = s; lineIdx = 0; active = true;
  for (const ln of s.lines) if (cfg.characters[ln.c]) preload(cfg.characters[ln.c]);
  box.style.display = 'flex';
  startLine();
  return true;
}

box.addEventListener('click', advance);
window.addEventListener('keydown', e => {
  if (!active) return;
  if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') {
    e.preventDefault(); e.stopPropagation();
    if (!e.repeat) advance();
  }
}, true);

// ---------- pemicu ----------
const condOk = t => (!t.not || !flags[t.not]) && (!t.need || flags[t.need]);
function fire(t) {
  if (pending || active) return;
  pending = true;
  setTimeout(() => { pending = false; if (condOk(t)) play(t.scene); }, t.delay || 0);
}
window.addEventListener('vv-pos', e => {
  if (!cfg || active || pending) return;
  const p = e.detail;
  for (const t of cfg.triggers || []) {
    if (t.on || !condOk(t)) continue;
    if (t.floor && t.floor !== p.fl) continue;
    if (t.at && Math.hypot(p.x - t.at[0], p.y - t.at[1]) > (t.r || 2)) continue;
    fire(t);
    break;
  }
});
window.addEventListener('vv-event', e => {
  if (!cfg) return;
  for (const t of cfg.triggers || []) {
    if (t.on === e.detail && condOk(t)) { fire(t); break; }
  }
});

// ---------- muat cerita ----------
fetch(CFG_URL, { cache: 'no-cache' })
  .then(r => r.json())
  .then(j => { cfg = j; })
  .catch(err => console.warn('dialog.js: gagal memuat dialogs.json', err));

window.VVDialog = {
  play,
  flag(name, v = true) { flags[name] = v; saveFlags(); },
  reset() { try { localStorage.removeItem(STORE); } catch { /* abaikan */ } location.reload(); },
  get active() { return active; },
};