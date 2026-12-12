# Konteks Proyek (v3.5): Integrasi Vector Valley (Aljabar Linear) + Denah JTK

> Dokumen serah-terima untuk Claude di chat/akun lain. **Versi 3.5, diperbarui Sabtu 12 Des 2026 (malam, setelah dialog)**; menggantikan v3. Bahasa pengguna: **Bahasa Indonesia santai**, sering lewat dictation (salah dengar umum: "RS/RF" = `.rs` (Rust), "puzzle RF" = `puzzle.rs`, "basis RS" = `basis.rs`, "Markov RF" = `markov.rs`, "sing ulang" = sync ulang, "keras/trust" = Rust/crate, "lb rs" = `lib.rs`, "indeks HTML" = `index.html`, "nano banana" = generator gambar yang dipakai pengguna, "spread/spreadsheet" = sprite sheet, "mouth sprite" = gambar bentuk mulut untuk dialog). Balas dalam Bahasa Indonesia, singkat, langkah konkret.

## 0. Baca ini dulu
- Prioritas baca: bagian 1 (status), 2 (repo/Git), 3 (arsitektur), 10 (langkah berikut), 12 (preferensi pengguna). Bagian 7-9 adalah rujukan teknis lama yang masih berlaku.
- **Jangan menebak lokasi/struktur**: sudah beberapa kali salah. Kalau ragu, minta pengguna menjalankan satu perintah dan menempelkan hasilnya.
- Claude tidak punya Rust/PowerShell/browser di sandbox: semua kode **belum dijalankan oleh Claude**; hanya JavaScript yang dicek sintaksnya (`node --check`). Yang menguji adalah pengguna.
- **Kuota Claude pengguna hampir habis**: jawab ringkas, jangan bertele-tele.

## 1. Tujuan, tenggat, status

- Tugas kelompok **Aljabar Linear (Praktikum, 25TI2103), Polban JTK**, Kelompok 7 (2C): Muhammad Fadhil Arifin (251524076) dan Syahid Azzam Alkaf (251524089). Pengguna = salah satunya (akun GitHub `azzalkaff`).
- Hasil akhir: **satu game gabungan** dari 3 sprint (Bab 3 vektor, Bab 4 basis, Bab 5 Markov) + **presentasi**. **Tenggat Senin 14 Des 2026.** Pengumpulan lewat Microsoft Teams (zip kode tanpa `target/`, `game.db` uji, jobsheet .docx, penjelasan modifikasi).
- Syarat: mekanik tiap sprint tidak boleh hilang. "Game utama" = **dunia Denah JTK**; mekanik Bab 3/4/5 dipasang di atasnya. Pelataran Sprint 3 (`courtyard.js`) hanya perantara dan akan dipensiunkan.
- Pendekatan kerja: **agile**, sprint kecil yang selalu bisa didemokan. Denah **dibekukan Minggu siang**.

### Status per Sabtu 12 Des 2026 malam

| Bagian | Status |
|---|---|
| `linalg.rs`, `basis.rs`, `markov.rs`, `npc.rs` | Ada, ber-tes (`cargo test`: 18 tes hijau saat Sprint A; pengguna menyatakan tes setelah menambah `puzzle.rs` "aman") |
| **`puzzle.rs`** (pembungkus WASM untuk `basis.rs`) | **Baru.** Dipasang pengguna (`pub mod puzzle;` di `lib.rs`), `wasm-pack build` sukses |
| `public/pkg/game_wasm.js` | **Terkonfirmasi** memuat `class Patrol` dan `basis_check` |
| Migrasi DB gabungan (01, 02, 02b, 03) | Ada, server jalan (`STATUS_CONTROL_C_EXIT` saat server dihentikan Ctrl+C itu normal, bukan error) |
| **Sprint A** `/jtk.html`: dosen Luffy patroli (Bab 3) | Dibuat. Pengguna bereaksi positif; detail Luffy/kerucut/`!`/HUD **belum dikonfirmasi tertulis** |
| **Sprint B** puzzle tangga (Bab 4): `game/puzzle.js` | **Kode selesai dan dipasang** (template di-patch, `sync-denah.ps1` dijalankan: "jtk.html dibuat. Lantai 1: 25 item, Lantai 2: 23 item, Outdoor: 27 item"). **Hasil tes di browser belum dilaporkan** |
| **Audio** `game/audio.js` (backsound mp3 per lantai) | Kode dikirim; **pemasangan dan mp3 belum dikonfirmasi** |
| **Dialog + lip-sync** `game/dialog.js`, `game/dialogs.json` (UI kotak dialog, potret Fadil, teks mengetik, mulut mengikuti huruf) | **Kode selesai (v3.5), `puzzle.js` ditambal untuk event dialog.** Pemasangan dan tes **belum dilaporkan** |
| Mouth sprite | Fadil: `public/assets/mouth_sprite/fadil/1..11.png` **sudah ada**. Luffy: folder dibuat, **belum jalan/terisi** |
| Sprite jalan Fadil (`fadil.png`, sheet 4×4) | PNG sudah dibuat pengguna dari base64; **belum dipakai kode** (denah masih memakai `SHEET` base64) |
| Sprint C (duel + cuaca Markov di Lt 2) | **Belum** |
| Login/simpan progres di `jtk.html` (SQLite) | **Belum**; sementara progres puzzle di `localStorage` |
| Lantai licin, NPC teman, dialog `mouth_move_sprite`, cerita | **Belum** (Sprint D) |
| `/` (`index.html` Sprint 3) | **Tidak diubah** (masih pelataran lama + duel + login) |

**Kejujuran untuk demo:** hanya klaim yang sudah dites pengguna. Jangan menyatakan Bab 5 menyatu sebelum Sprint C selesai. Target realistis Senin: **Lantai 1 → pungut balok → tangga (puzzle) → Lantai 2 (duel)**.

## 2. Repo, Git, dan lingkungan pengguna

- OS: **Windows + PowerShell** (bash tidak jalan: pakai `Copy-Item`, `Remove-Item -Recurse -Force`, `Move-Item`, `robocopy`).
- **Root repo Git = `C:\Kuliah-Di-JTK-Polban\3rd-Semester\Linear Algebra\Before EAS\tubes`**. Kerja utama di `...\tubes\alin-tubes-integrated` (prompt PowerShell harus berakhir di sini saat menjalankan skrip). Remote: `origin https://github.com/azzalkaff/alin-tubes.git`, branch `main`.
- Isi root: `alin-tubes-sprint-1/`, `-sprint-2/`, `-sprint-3/` (**jangan diubah**, bukti jobsheet), dan `alin-tubes-integrated/`.
- Sampah **jangan di-commit**: `alin-tubes-sprint-1/wasm-pack-init.exe`, `.stamp`, folder `haha/`. **Jangan pakai `git add .`**; selalu `git add alin-tubes-integrated`, lalu cek `git status`.
- Commit **Conventional Commits**: `feat(scope): ...`, `fix(...)`, `test(...)`, `docs(...)`, `chore(...)`. **Belum di-commit** (belum dikonfirmasi): Sprint A, `puzzle.rs`, `puzzle.js`, `vector-preview.js`, `audio.js`, aset. Saran pesan: `feat(integrated): add stair basis puzzle, block pickups, and floor music`.
- `alin-tubes-integrated/.gitignore` memuat `target/`, `/public/pkg/`, `/server/game.db*`. Hasil `wasm-pack` tidak ikut Git: di laptop lain build ulang.
- Menjalankan: `cd server; cargo run --locked` → `http://localhost:43104` (`VECTOR_VALLEY_PORT`). `ServeDir` atas `public/`: **hanya isi `public/` yang tersaji** (aset di luar `public/` tidak akan tampil). File baru di `public/` langsung tersaji; Ctrl+F5 untuk cache.
- Build WASM (dari `game_wasm`): `wasm-pack build --target web --out-dir ../public/pkg`. **Hanya perlu bila `game_wasm/src/*.rs` berubah.** Perubahan di `public/game/*.js`, `denah.json`, `jtk.html` tidak perlu build.
- Cek isi build: `Select-String -Path public\pkg\game_wasm.js -Pattern "class Patrol","basis_check"` (itu "Ctrl+F untuk PowerShell"; pengguna sempat bingung, jelaskan sederhana).
- **Penulisan file dari PowerShell:** jangan pakai `Set-Content` (PowerShell 5 menulis ANSI dan merusak karakter UTF-8). Pakai `[IO.File]::WriteAllText($f,$t,(New-Object Text.UTF8Encoding $false))`.
- **Pola menambah skrip ke template** (dipakai untuk patrol/puzzle/audio): `.Replace('<script ... src="game/X.js"></script>', '...X.js</script><script ... src="game/Y.js"></script>')` lewat `[IO.File]::ReadAllText/WriteAllText` pada `public\jtk.template.html`, lalu `powershell -ExecutionPolicy Bypass -File .\tools\sync-denah.ps1` (membuat ulang `jtk.html`). **Pola ini selalu sama**; yang berubah hanya dua hal: nama skrip baru, dan **anchor** (argumen pertama `.Replace`) yang harus persis sama dengan tag skrip terakhir yang sudah ada di template. Urutan terpasang sekarang: patrol → puzzle → audio → dialog (bila semua dipasang, anchor skrip berikutnya = `game/dialog.js` atau tag terakhir yang benar-benar ada; cek dulu dengan `Select-String -Path public\jtk.template.html -Pattern 'game/'`). Bila `Replace` tidak menemukan anchor, tidak ada error dan tidak ada perubahan: selalu cek dengan `Select-String -Path public\jtk.html -Pattern "nama.js"`.
- Zip satu folder dari Git: `git archive --format=zip -o integrated.zip HEAD:alin-tubes-integrated` (dari root repo; hanya file ter-commit).

## 3. Arsitektur sekarang

**Keputusan:** dunia = "▶ Mode Jalan" bawaan Denah JTK; mekanik sprint dipasang lewat **hook** dan modul JS terpisah. Tidak ada konversi denah ke tile grid.

```
Editor denah (browser, v19)
  └─ "Unduh .json" ─► public/denah.json ─► tools/sync-denah.ps1 ─► public/jtk.html
                              public/jtk.template.html ───────────┘
public/jtk.html ─ <script type="module"> game/patrol.js, game/puzzle.js, game/audio.js, game/dialog.js
                  (patrol/puzzle memakai ../pkg/game_wasm.js, WASM)
```

**File inti (`public/`)**
- `jtk.template.html`: salinan `Denah_JTK_pintu_v19.html` dengan 7 patch (tiap anchor unik): (1) `const hooks={};`; (2) `if(hooks.frame)hooks.frame(dt,G);` sebelum `/* kamera & karakter */` di `loop()`; (3) tautan lantai memanggil `hooks.beforeLink(hit)`, bila mengembalikan `false` perpindahan diblokir (game lalu memanggil `JTKWalk.tp(L)` sendiri); (4) `window.JTKWalk={..., blocked,LINKS,tp,hooks}`; (5) penanda `const DEF=/*DEF_BEGIN*/{...}/*DEF_END*/;`; (6) `const KEY="denah-jtk-BUILD";` (BUILD = cap waktu tiap sync); (7) `<script type="module" src="game/patrol.js">` sebelum `</body>` (kini diikuti `puzzle.js` dan, bila dipasang, `audio.js`).
- `tools/sync-denah.ps1`: membaca `public/denah.json`, validasi, **peringatan bila ruangan penting hilang** (l1: `koridor`, `jalur masuk`, `tangga naik (lt 2)`; l2: `pintu masuk`, `koridor tengah (keluar)`), menyuntik objek `"data"` ke `jtk.html`.
- `public/game/patrol.js`, `puzzle.js`, `vector-preview.js`, `audio.js`, `dialog.js`, `dialogs.json`.
- `public/assets/sprite/*.png`, `public/assets/audio/*.mp3`, `public/assets/mouth_sprite/<karakter>/<n>.png`.

### 3a. `patrol.js` (Sprint A)
- `FLOOR='l1'`, `ROUTE={a:[50,23.2], b:[76,23.2]}` (meter), `SPRITE='/assets/sprite/luffy.png'`, `SCALE=1`. `await init()` WASM lalu `new Patrol(a.x*32, a.y*32, b.x*32, b.y*32)` (px sprint = meter × 32; `RANGE` 72 px = 2,25 m, FOV 60°).
- Tiap frame (`JTKWalk.hooks.frame`): `patrol.update(player_px*32, player_py*32, dt)`; bila pemain bukan di `l1`, koordinat pemain dikirim `1e6` dan grup dosen disembunyikan.
- Menggambar: `<g id="dosen">` di dalam `#cam`: kerucut `<path>` (kuning, merah saat `is_spotted`), bayangan, 16 `<svg viewBox>` bersarang dari sheet 4×4, teks `!` saat ketahuan. Arah: `|dx|>|dy| ? (dx<0?1:2) : (dy<0?3:0)` (0 bawah, 1 kiri, 2 kanan, 3 atas). HUD "Ketahuan dosen: Nx" di `#gm`. Memanggil `JTKWalk.start()` otomatis.

### 3b. Pola sprite ↔ logika
Logika/state di WASM; JS menulis `transform="translate(x y)"` (meter) dan memilih frame. Satuan: **meter = px sprint / 32**. Sprite NPC/objek = grup SVG di dalam `#cam` (bukan `#wld`, karena `setFloor()` menimpa isi `#wld`). `#ply` digambar setelah `#wld`. Sembunyikan aktor yang bukan di lantai aktif (`G.fl`).

### 3c. Fakta teknis denah (diverifikasi dari kode)
- `window.JTKWalk = {start, stop, state, grid, blocked, LINKS, tp, hooks}`; `G` = state (`fl, px, py, dir, keys, k, armed`...); `px,py` meter; `SC=.8`; `PX=1/32`; `loop(t)` memotong `dt` ke 0,05.
- `LINKS`: `l1→l2 r:[79.1,37,3.9,7] at:[82,36.6] dir:3` (tangga naik); `l2→l1 r:[71.5,37.6,7.5,1.4] at:[71.9,41]`; `l1↔out` `[63,51.4,6,.6]`/`[63,50,6,.5]`; `l2↔out` `[81,38.2,2,.8]`/`[80,50,3,.5]`. `SPAWN={l1:[66,42,3], l2:[75,32,0], out:[66,52.6,0]}`. Koordinat tetap: perbarui bila tangga/pintu dipindah. Objek link punya field `f` (dari) dan `t` (ke).
- Handler `keydown` denah (fase capture di window) memanggil `stopPropagation()` untuk semua tombol selain gerak/zoom/`T`/`N`/`Esc`: **tombol lain tidak sampai ke listener lain, dan mengetik di `<input>` dalam dialog mungkin terblokir** (belum dikonfirmasi). `Esc` menghentikan Mode Jalan. Karena itu tombol UI kita (bisu musik, dll.) pakai tombol layar, bukan keyboard.
- Sprite pemain: `SHEET` base64, 16 frame 64×64, kaki di baris 61. **Selalu buka lewat server http** (canvas tainted di `file://`).
- Data denah di `localStorage` (`KEY`) dan `denah-sprites`. **Jangan menyunting denah di dalam `jtk.html`**; edit di editor asli, ekspor JSON ke `public/denah.json`, sync ulang. Flag `rev*` di JSON harus ikut.
- **Pola rantai hook (penting):** `hooks.frame` juga diisi `patrol.js` (secara async setelah init). `puzzle.js` memasang `Object.defineProperty(hooks, nama, {get,set})` yang menyimpan hook lain sebagai `other` dan memanggil keduanya (`beforeLink`: `false` dari salah satu = blokir). **Jangan memasang lapisan `defineProperty` kedua di atasnya** (setter bisa menimpa rantai). Modul baru yang butuh info frame harus memakai event: `puzzle.js` mengirim `window` event `vv-floor` (`detail` = id lantai) saat lantai berganti.
- **Event hub (`puzzle.js` memancarkan, modul lain mendengarkan):** `vv-floor` (detail = id lantai, saat berganti), `vv-pos` (detail `{x,y,fl}` meter, tiap frame saat Mode Jalan), `vv-event` (detail string, kini `'stair_open'`). `audio.js` dan `dialog.js` memakainya; `puzzle.js` juga berhenti menggerakkan pemain bila `window.VVDialog.active`. Modul baru yang butuh posisi/lantai **harus memakai event ini**, bukan hook.
- **Init WASM:** `patrol.js` memanggil `init()`. Modul lain mengimpor `../pkg/game_wasm.js` yang sama tetapi **tidak memanggil `init()`** (init ganda berlomba dan merusak pointer `Patrol`).

## 4. Denah JTK (data dari pengguna)
- Ekspor terbaru terakhir diketahui: 2026-12-12T05:53Z → `public/denah.json`. Sync terakhir: Lt 1 25 item, Lt 2 23 item, Outdoor 27 item. **Desain belum final**; **bekukan Minggu siang**.
- Lantai 1 (W160×H56): `koridor` (30,20, 51×6), `koridor sela`, `jalur masuk` (63,11, 6×41), kelas/lab L4, L5, R3, R2, R1, R5, R4, L3, tempat pinjam barang, toilet, kantin, ruang OB, gudang, r listrik, 2× `ruang ?`, mushola, L1, L2, `tangga naik (lt 2)` (70,37, 13×11).
- Lantai 2 (W160×H40): koridor, `koridor tengah (keluar)`, R_dosen besar, R10 (dosen), TU, R8, R7, toilet, tempat belajar bebas, R2, R1, r_dosen 2, R5 (dosen), R4, R3, RSG, musholla, `pintu masuk`, sekre, ruangan, lorong toilet.
- Outdoor: jalan, gazebo, lapangan, stasiun, tangga 1-3, plang jurusan, pohon, gedung bahasa Inggris, parkiran, taman, pagar.
- Nama dobel (sebaiknya di-rename bila dipakai game): `ruang ?` ×2 (Lt 1), `pohon besar` ×3 (Outdoor).
- Prinsip: sambungkan gameplay ke **nama ruangan**, bukan angka koordinat. Perlu dicek bila diubah: `tangga naik (lt 2)`, `koridor` (rute dosen, posisi balok), `pintu masuk` Lt 2.

## 5. Aset: format dan status

**Format:** aset baru = **PNG** di `public/assets/sprite/` (URL `/assets/sprite/...`), base64 bawaan denah dibiarkan. Konvensi sprite karakter: sheet 4×4, frame 64×64, baris arah (0 bawah, 1 kiri, 2 kanan, 3 atas), kolom 0,2 langkah, 1,3 berdiri, kaki di baris ±61, 1 px = 1/32 m. Pixel art asli biasanya digambar nano banana dalam upscale besar berlatar putih: **turunkan ke piksel aslinya (median tiap blok), hapus latar putih dengan flood-fill dari tepi** (Python/PIL/SciPy), simpan PNG RGBA.

**Gaya prompt generator yang berhasil:** awali/akhiri dengan "Pixel art, 16-bit GBA Pokemon FireRed style ... Pixel art, blocky, low resolution", sebutkan ukuran kanvas kecil, "no anti-aliasing, no gradients, no blur, no shadow, no text", "flat solid pure white (#FFFFFF) background". Jangan minta teks/huruf di gambar (generator sering salah); label ditambah lewat kode.

| Aset | File | Status |
|---|---|---|
| Dosen Luffy | `luffy.png` (256×256, sheet 4×4) | Selesai (diproses Claude dari 2048×2048) |
| Papan lantai licin | `wetfloor.png` (27×35, RGBA) | Diproses Claude dari gambar pengguna; **ukuran asli ±0,85×1,1 m terlalu besar, kecilkan ±0,6× di kode**; ada bercak olive kecil di kiri bawah (bawaan gambar, abaikan). Dipakai Sprint D |
| Tangga | `tangga_terkunci.png`, `tangga_terbuka.png` | Dibuat pengguna (nama persis belum terkonfirmasi; ada satu file terpotong `...ci.png` di tangkapan layar). Dirujuk `puzzle.js` lewat `IMG`. Rasio diminta ±4:7 (cocok zona `3.9×7` m) |
| Balok vektor | `balok_vektor.png` (sheet 4 sel mendatar A B C D) | Dibuat pengguna; panah A dan B diminta **sejajar** (jebakan), C dan D tegak lurus. Kode memotong 4 sel sama lebar (tak peduli resolusi) |
| Tugas/deadline (musuh duel) | `tugas_kertas.png`, `tugas_jam.png`, `tugas_laptop.png` (**terpisah, bukan satu sheet**) | Dibuat pengguna; dipakai Sprint C |
| Fadil (pemain) sheet jalan | `fadil.png` (sheet 4×4 sama seperti Luffy) | Dibuat pengguna dari `SHEET` base64 denah; belum dipasang; boleh belakangan |
| Mouth sprite Fadil | `mouth_sprite/fadil/1.png`..`11.png` | **Ada.** File 1 = mulut diam (M0); file 2..11 = M1..M10 (lihat pemetaan viseme di bagian 10). Dianggap potret wajah penuh (**belum dikonfirmasi pengguna**) |
| Mouth sprite Luffy | `mouth_sprite/luffy/...` | Folder dibuat, belum terisi/jalan |
| NPC teman jurusan | belum | Prompt format sheet 4×4 64 px sudah diberikan; Sprint D |
| Dosen penguji | belum | Boleh pakai ulang `luffy.png` dengan warna lain lewat kode |

**Catatan penting:** (a) Folder aset pengguna sempat di `alin-tubes-integrated\assets\sprite` (di luar `public`, tidak tersaji); pengguna sudah menyalin ke `public\assets\sprite`. (b) **Claude belum menerima/memproses PNG tangga, balok, dan tugas** (hanya melihat tangkapan layar nama file tugas); **belum diverifikasi apakah latarnya transparan**. Bila tampil kotak putih, proses dengan hapus-latar putih seperti di atas.
- Penamaan di game (lewat kode): kertas = **Laporan Praktikum**, jam = **Deadline Tengah Malam**, laptop = **Laptop Lowbat**; cocokkan ke tiga sikap Markov (kertas tenang, jam agresif, laptop tak menentu).

## 6. Sprite Luffy = dosen patroli
Sumber pengguna 2048×2048 RGB latar putih, ternyata upscale 8× dari 256×256. Diolah (median blok 8×8, flood-fill latar putih ambang min kanal ≥ 232) menjadi `luffy.png` 256×256 RGBA, 4×4 frame 64×64, tinggi ±56 px, kaki baris 60-61. Lokasi: `alin-tubes-integrated/public/assets/sprite/luffy.png`.

## 7. Tiga sprint: ringkasan teknis (rujukan lama)

Semuanya: **Rust → WASM (wasm-pack) + server Axum + SQLite (rusqlite bundled)**, game GBA 240×160, login Argon2id.

### Sprint 1 (Bab 3)
- `linalg.rs`: `Vec2` (add, sub, scale, dot, norm, normalize, project_onto, slide_along_wall) dan `trainer_can_see(trainer_pos, trainer_dir, player_pos, range, fov_degrees)`.
- Peta 15×10, lantai es (tile 2; kecepatan diinterpolasi 0.1 menuju 1.6), Trainer patroli p1=(176,96)↔p2=(128,64), 0.6 px/frame, FOV 60°, range 72. DB: `01_init.sql`, `02_add_stats.sql` (`spotted_count`).

### Sprint 2 (Bab 4) , file asli sudah diterima dan dianalisis
- `basis.rs`: `determinant(a,b)`, `spans_plane` (|det|>1e-6), `coordinates_in_basis` (Cramer, `None` bila dependen). Ber-tes.
- `index.html` Sprint 2 ("Menara Sprint 2") memakai `GameEngine` WASM di canvas (**tidak ada di crate gabungan**): metode `set_sprites_enabled`, `near_signpost`, `load_inventory`, `inventory_mask/json`, `basis_is_valid`, `try_open_bridge`, `near_bridge`, `bridge_open`, `map_id`, `get_pos_x/y`. API server Sprint 2: `/api/login` mengembalikan `{user_id,pos_x,pos_y,bridge_open,vector_ids}`; `/api/save` menerima `{pos_x,pos_y,bridge_open,map_id,vector_ids}`. **Server gabungan memakai API Sprint 3 (`/api/login`, `/api/progress`, `/api/battle-logs`)**; bentuk persistensi untuk puzzle belum diputuskan (jangan menebak; baca `server/src/main.rs`).
- UI dialog jembatan (`#bridge-dialog`) dan `vector-preview.js` (`drawVectorPreview(plot, caption, a, b, c1, c2, dependent)`, target (4,2) tertanam) sudah **dipakai ulang** di `puzzle.js`; trik label A/B untuk deteksi dependen diganti determinan Rust.
- Item: A(1,2), B(2,4) sejajar (det=0, jebakan), C(1,1), D(1,-1); target (4,2) → c₁=3, c₂=1. DB: `02b_player_vectors.sql` (`player_vectors`, `bridge_open`).

### Sprint 3 (Bab 5)
- `markov.rs`: `advance` (x_{k+1}=P·x_k, kolom-stokastik), `stationary`, `sample` (LCG seed). `lib.rs` (hasil `Select-String`): hanya `pub mod markov; linalg; basis; npc; puzzle`, `use markov::...`, `serde::Serialize`, `wasm_bindgen`, dan struct **`Game`** (`#[wasm_bindgen]` di baris ±135-149) untuk duel (Serang/Bertahan/Tangkap, 5 jenis slime, 4 encounter, aksi musuh dari `[[0.8,0.3],[0.2,0.7]]`) dan cuaca 3 keadaan `[[0.70,0.25,0.10],[0.25,0.50,0.35],[0.05,0.25,0.55]]`. Tidak ada pagi/siang/malam di source.
- Pelataran digambar JS (`public/courtyard.js`, 48×32 tile 16 px, gerak per tile). **UI duel + cuaca + login + sprite ada di `public/index.html` (Sprint 3) dan harus disalin ke JTK sebagai overlay di Sprint C; pengguna belum mengunggah file itu di chat ini.**
- Server port **43104**; migrasi dimuat manual lewat `include_str!` di `migrate_schema()` (`server/src/main.rs` ±140-165) dengan `schema_migrations`. DB: `03_weather_and_battle.sql` (`current_weather`, `player_catches`, `battle_logs` UNIQUE(user_id,battle_id,turn_no)).

## 8. Pemetaan elemen sprint → JTK (untuk presentasi/tanya-jawab dosen)

| Sprint | Elemen asli | Jadi apa di JTK | Status |
|---|---|---|---|
| 1 | Trainer patroli + `!` | Dosen Luffy patroli, kerucut pandang | **Jalan** |
| 1 | `spotted_count` | Hitungan "ketahuan dosen" | HUD jalan; **belum tersimpan SQLite** |
| 1 | Lantai es, momentum | Lantai basah (zona licin + papan `wetfloor.png` + genangan SVG) | Sprint D |
| 1 | `slide_along_wall` | Menyusur furnitur | Belum dicek (gerak ada di loop denah) |
| 2 | Jembatan + `bridge_open` | **Tangga ke Lt 2**, terkunci sampai puzzle benar | **Kode ada (Sprint B), tes menunggu** |
| 2 | Item A-D + inventori | Balok vektor di koridor Lt 1 | Kode ada; **simpan DB belum** |
| 2 | Pratinjau SVG, pesan dependen | Dialog puzzle | Kode ada |
| 3 | Slime | Tugas/deadline (3 sprite terpisah) | Sprint C |
| 3 | Duel + prediksi + tangkap + party + `player_catches` | Mengerjakan tugas / dikumpulkan | Sprint C |
| 3 | Cuaca 3 keadaan | Cuaca luar gedung / tingkat licin | Sprint C/D |
| 3 | Trainer duel + `battle_logs` | Dosen penguji + riwayat ujian | Sprint C |
| Semua | Login Argon2, save/load | Satu akun, satu `game.db` | Belum di `jtk.html` |
| (baru) | , | NPC teman jalan acak | Sprint D |

**Kalimat jawaban untuk dosen (draf):** "Dunia dan karakternya dari Denah JTK. Bab 3 jadi fisika dan patroli (lantai basah, dosen dengan sudut pandang). Bab 4 jadi kunci tangga: pemain harus menemukan koefisien basis yang benar. Bab 5 jadi cuaca dan duel tugas, di mana perilaku lawan mengikuti rantai Markov. Semua modul matematika tetap punya unit test sendiri dan database menyimpan progres tiap bab." (Pakai hanya bagian yang sudah benar-benar jalan.)

## 9. Modul Rust baru dan lama yang dipakai browser

### `npc.rs` (`Patrol`, wasm_bindgen)
`SPEED=36.0` px/dt, `RANGE=72.0`, `FOV_DEGREES=60.0`. `new(ax,ay,bx,by)`, `update(player_x,player_y,dt)` (dt di-clamp 0..0.1; `spotted_count` naik saat transisi tidak-terlihat→terlihat), getter `pos_x, pos_y, dir_x, dir_y, is_spotted, spotted_count, range, fov_degrees`. Koordinat = piksel (meter×32).

### `puzzle.rs` (baru; `game_wasm/src/puzzle.rs`, `pub mod puzzle;` di `lib.rs`)
Memanggil `basis.rs` (tidak mengubahnya). Fungsi `#[wasm_bindgen]`:
- `basis_determinant(ax,ay,bx,by) -> f32`
- `basis_spans_plane(ax,ay,bx,by) -> bool`
- `basis_coordinates(ax,ay,bx,by,tx,ty) -> Option<Vec<f32>>` (`[c1,c2]` atau `undefined`)
- `basis_check(ax,ay,bx,by,tx,ty,c1,c2) -> bool` (basis bebas linear DAN c1·a + c2·b = target, toleransi 1e-3)
Tes: A,B dependen ditolak; C,D target (4,2) → `[3,1]`.

## 10. `puzzle.js` dan `audio.js` (cara kerja)

### `public/game/puzzle.js`
- Konstanta di atas file: `FLOOR='l1'`, `TARGET={x:4,y:2}`, `IMG` (`/assets/sprite/tangga_terkunci.png`, `tangga_terbuka.png`, `balok_vektor.png`), `STAIR={x:79.1,y:37,w:3.9,h:7}` (= zona `LINKS` l1→l2), `BLOCKS` (id 0-3 label A-D, posisi meter di koridor Lt 1: A[40,23.2], B[46,23.2], C[56,21.5], D[74,24.8]; **tebakan, bisa menumpuk furnitur**), `PICK_RADIUS=0.9`.
- Menyisipkan `<g id="puzzle-layer">` tepat sebelum `#ply` di `#cam`: gambar tangga dan 4 balok (potong 4 sel dari satu sheet lewat `<svg viewBox>` bersarang, `preserveAspectRatio="none"`).
- HUD inventori (kiri bawah) + toast; dialog `<dialog id="vv-dlg">` (dua `<select>`, c₁/c₂ `type=number step=0.5`, pratinjau SVG dari `vector-preview.js`, tombol "Bangun tangga").
- Hook: `frame` (pungut balok bila jarak < 0.9 m di `l1`, hentikan input saat dialog terbuka lewat mengosongkan `G.keys`, kirim event `vv-floor` saat lantai berganti dan `vv-pos` tiap frame; input dikosongkan juga saat `VVDialog.active`), `beforeLink` (bila link `l1→l2` dan tangga belum terbuka: simpan link, buka dialog, `return false`; saat benar: `state.open=true`, ganti sprite tangga, kirim `vv-event` `'stair_open'`, lalu `JTKWalk.tp(link)`).
- State sementara di `localStorage['vv-puzzle-v1']` = `{got:[id...], open:bool}`; `window.VVPuzzle.reset()` mengulang dari awal. **Persistensi SQLite belum.**
- **Risiko yang belum dites:** posisi balok/tangga; mengetik di kolom c₁/c₂ mungkin diblokir handler keydown denah (rencana cadangan: tombol +/−); tombol `Esc` tetap menghentikan Mode Jalan; asumsi `G.keys` berupa objek biasa.

### `public/game/audio.js`
- Mp3 di `public/assets/audio/` (`bgm_lantai1.mp3`, `bgm_lantai2.mp3`, `bgm_outdoor.mp3`; bisa satu file untuk semua lewat `TRACKS`). `VOLUME=0.4`, crossfade 800 ms, loop. Mulai setelah klik/tombol pertama (autoplay). Ganti lantai lewat event `vv-floor`. Tombol 🔊/🔇 kanan atas (pilihan disimpan `localStorage['vv-audio-v1']`). Jeda saat tab disembunyikan. `window.VVAudio.override(src|null)` untuk lagu duel (Sprint C). Disarankan mp3 < 3 MB; catat sumber/lisensi lagu di penjelasan modifikasi.

### `public/game/dialog.js` + `public/game/dialogs.json` (v3.5)
- **Pembagian:** `dialog.js` = mesin + UI (kotak dialog, gaya, mengetik, lip-sync, pemicu); `dialogs.json` = isi cerita (karakter, adegan, pemicu). Tidak ada file UI terpisah.
- **Mouth sprite (pemetaan dari pengguna):** M0 = mulut diam mingkem (file default), M1 bibir menutup rapat, M2 "ah" lebar, M3 "eh", M4 "ee" lebar tipis, M5 "oh" bulat, M6 "oo" bulat kecil, M7 gigi atas di bibir bawah, M8 ujung lidah di belakang gigi atas, M9 gigi hampir menutup, M10 setengah terbuka santai. **Pemetaan file (asumsi dari ucapan pengguna): file `1` = M0, `2` = M1, ... `11` = M10** (array `files` di `dialogs.json`; posisi array = nomor M; ubah di sana bila urutan berbeda). Folder: `public/assets/mouth_sprite/<karakter>/`.
- **Huruf → viseme (`VISEME` di `dialog.js`):** b,m,p→1; a→2; e→3; i→4; o→5; u,w→6; f,v→7; l,t,d,n,r→8; s,z,c,j,x→9; k,g,h,y,q→10; lainnya (spasi, koma, titik)→0. Mulut berganti tiap huruf yang diketik; jeda ekstra setelah koma/titik.
- **UI:** `#vv-say` di dalam `#gm` (ikut tersembunyi saat Mode Jalan berhenti), `position:fixed; bottom:44px; z-index:7`, potret 112 px (72 px di layar sempit) di kiri, nama berwarna di atas teks, penanda "▼ ketuk / Enter". Potret disembunyikan bila gambar 404. **Lanjut dengan klik kotak atau Enter / Space / E** (listener `keydown` di window fase capture; klik saat masih mengetik = tampilkan seluruh kalimat).
- **Pemicu (`triggers`):** `{scene, floor?, at:[x,y]?, r?, need?, not?, delay?, on?}`. `at`+`r` = dekat titik (meter); `need`/`not` = flag cerita; `on` = nama event dari `vv-event` (mis. `stair_open`); tanpa `at` = langsung saat kondisi terpenuhi. `scene.set` = flag yang diset di akhir adegan. Flag disimpan di `localStorage['vv-story-v1']` (**belum SQLite**; rencana: `05_story_flags.sql` didaftarkan di `migrate_schema()`).
- **API:** `VVDialog.play('id')`, `VVDialog.flag('nama', true)`, `VVDialog.reset()` (hapus flag + muat ulang), `VVDialog.active`.
- **Adegan contoh (karangan Claude, GANTI dengan cerita asli pengguna bila ada):** `intro` (Fadil di Lt 1), `tangga_rusak` (dekat tangga, petunjuk pilih dua balok beda arah), `tangga_jadi` (event `stair_open`). Karakter terdaftar: `fadil`, `luffy` (belum dipakai di adegan).
- **Belum dites** di browser. Risiko: potret bukan wajah penuh (bila hanya potongan mulut, UI perlu diubah menjadi overlay), urutan file mulut, klik/tombol bentrok dengan denah.

## 11. Rencana agile dan langkah berikutnya

| Sprint | Hasil yang bisa didemokan | Status |
|---|---|---|
| A | Jalan di Lt 1, dosen patroli, `!` | Selesai (menunggu konfirmasi rinci) |
| **B** | Balok → tangga terkunci → puzzle basis → Lt 2 | **Kode terpasang, tes menunggu laporan pengguna** |
| **C** | Duel tugas + cuaca Markov di Lt 2 (UI duel overlay), dosen penguji, `VVAudio.override` untuk lagu duel | **Berikutnya** |
| **D** | Lantai licin (momentum), NPC teman, dialog, rapikan (README, jobsheet, `game.db` uji, zip Teams), latihan demo | Bila sempat |
| Dialog/cerita | Kotak dialog Fadil + lip-sync + adegan contoh; Luffy menyusul | Kode ada (v3.5), tes menunggu |
| Persistensi | Login di `jtk.html` + simpan `bridge_open`, inventori, `spotted_count`, duel | Bersama/after C |

Bila waktu habis, korbankan D; jalur Lt 1 → tangga → Lt 2 (+ duel) harus utuh.

### Langkah segera
1. Minta pengguna melaporkan hasil tes Sprint B (atau tangkapan layar / error Console F12): balok terlihat? A+B ditolak? C+D (c₁=3, c₂=1) membuka tangga? Bisa mengetik di kolom?
2. Konfirmasi pemasangan `audio.js` dan `dialog.js` (script di template + mp3 + mouth sprite Fadil `1..11.png` + `puzzle.js` versi terbaru yang memancarkan `vv-pos`/`vv-event`). Tanyakan juga: potret mulut = wajah penuh atau hanya mulut? urutan file benar?
3. **Sprint C:** minta pengguna mengunggah **`public/index.html` Sprint 3** (UI duel + cuaca + login). Rencana: salin UI duel sebagai overlay; dosen penguji di Lt 2 memicu duel; slime → tiga sprite tugas; migrasi baru didaftarkan di `migrate_schema()`.
4. Persistensi: baca `server/src/main.rs` (±baris 140-165, ±282 `INSERT ... ON CONFLICT DO NOTHING`, FK ke `player_saves(user_id)`) sebelum memperluas `/api/progress`; pola login/overlay disalin dari `index.html` Sprint 3.
5. Bila waktu mepet: commit dan push dulu (`git add alin-tubes-integrated`, cek `git status`).

### Pembersihan (Sprint D)
`index.html` lama **jangan dihapus dulu** (satu-satunya sumber UI duel/cuaca/login untuk disalin). Di D: jadikan pengalih ke `jtk.html`, hapus `courtyard.js` dan sprite pelataran tak terpakai, commit `chore(integrated): retire sprint-3 courtyard page`.

## 12. Hal terbuka
- Mouth sprite: Fadil sudah ada (1-11), Luffy belum. Sistem dialog sudah ditulis (bagian 10); jangan menulis ulang dari nol, ubah `dialog.js`/`dialogs.json`.
- **Teks cerita asli** belum dibagikan (adegan di `dialogs.json` sekarang hanya contoh karangan Claude). Sistem pemicu/flag sudah ada; Struktur usulan `{npc, syarat, baris:[{karakter,teks}], efek}` + penanda progres di SQLite (mis. `05_story_flags.sql`).
- Jobsheet Bab 5 ada di `alin-tubes-integrated/docs/JOBSHEET_BAB5_VECTOR_VALLEY.docx`; jobsheet Bab 3/4 di tangan pengguna.
- Jangkauan pandang dosen pendek (2,25 m, FOV 60°; konstanta di `npc.rs`); bila demo terlalu sulit, naikkan lalu build ulang WASM.
- Lantai licin: gerak pemain ada di loop denah (kontinu, meter), bukan di Rust. Rencana: hook yang menambah momentum + daftar zona licin (meter) + cuaca Markov; visual genangan = SVG dari kode, papan = `wetfloor.png` (skala ±0,6). Jangan bawa gerak per-tile Sprint 3. Jangan menaruh lapisan `defineProperty` hook baru (lihat 3c); pakai event atau tambahkan ke `puzzle.js`.
- Sprite lain: dosen penguji, NPC teman (belum).

## 13. Preferensi pengguna dan batasan
- Kurang familiar dengan istilah Git/Rust/PowerShell (sempat bertanya apa itu migration, `Select-String`, kenapa game masih Sprint 3, apakah skrip sync "makan memori"). Jelaskan sederhana, beri perintah PowerShell siap salin, sebutkan **folder tempat perintah dijalankan**, dan minta ia menempelkan output/error.
- Sedang eksekusi langsung dan tenggat dekat: **langkah kecil yang bisa dites**, tunjukkan titik berhenti, jangan over-plan. Mudah kesal bila Claude salah menebak lokasi/konteks atau bertele-tele.
- Tanyakan paling banyak satu hal per giliran; bila bisa, minta satu perintah diagnosis dan tempel hasilnya.
- Suka diberi prompt untuk generator gambar (pixel art) dan mengirim PNG hasilnya untuk diproses Claude; ia menyimpan sendiri lokasi file dan mengacunya dari kode.

## 14. Cara membawa konteks ke chat baru
1. Commit dan push (`git add alin-tubes-integrated`, cek `git status`, `git commit -m "feat(integrated): ..."`, `git push`).
2. Buat zip kode bersih: dari root repo `git archive --format=zip -o integrated.zip HEAD:alin-tubes-integrated`.
3. Unggah ke chat baru: **dokumen ini (v3.5)**, `integrated.zip`, `public/denah.json` terbaru, `public/index.html` Sprint 3 (untuk Sprint C), dan bila ada `mouth_move_sprite` serta teks cerita.
4. Kalimat pembuka yang disarankan: "Lanjut dari dokumen konteks v3.5. Sprint A, B, audio, dan dialog sudah dipasang; hasil tes: [isi]. Mulai Sprint C (duel + cuaca Markov)."
