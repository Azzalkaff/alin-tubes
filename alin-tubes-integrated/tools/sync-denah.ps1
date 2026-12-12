# Suntik denah.json terbaru ke public/jtk.html (dari jtk.template.html).
# Jalankan dari folder alin-tubes-integrated:   .\tools\sync-denah.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$pub  = Join-Path $root 'public'
$jsonPath = Join-Path $pub 'denah.json'
$tplPath  = Join-Path $pub 'jtk.template.html'
$outPath  = Join-Path $pub 'jtk.html'
$utf8 = New-Object System.Text.UTF8Encoding($false)

if (-not (Test-Path $jsonPath)) { throw "Tidak ketemu $jsonPath. Taruh hasil 'Unduh .json' di situ, namanya denah.json" }
$raw = [IO.File]::ReadAllText($jsonPath, $utf8).Trim()
$obj = $raw | ConvertFrom-Json            # error di sini = JSON rusak

# peringatan bila ruangan yang dipakai game hilang / berganti nama
$need = @{ l1 = @('koridor', 'jalur masuk', 'tangga naik (lt 2)'); l2 = @('pintu masuk', 'koridor tengah (keluar)') }
foreach ($fl in $need.Keys) {
  $names = @($obj.data.$fl.items | ForEach-Object { $_.n })
  foreach ($n in $need[$fl]) {
    if ($names -notcontains $n) { Write-Warning "Ruangan '$n' tidak ada di $fl (game bergantung padanya)" }
  }
}

# ambil teks mentah objek "data" (tanpa parse ulang, supaya format tidak berubah)
$i = $raw.IndexOf('"data":')
if ($i -lt 0) { throw 'JSON tidak punya "data"' }
$start = $raw.IndexOf('{', $i)
$end   = $raw.LastIndexOf('}')            # kurung penutup objek terluar
$data  = $raw.Substring($start, $end - $start).TrimEnd()
if (-not $data.EndsWith('}')) { throw 'Format "data" tidak dikenali' }

$tpl = [IO.File]::ReadAllText($tplPath, $utf8)
$a = $tpl.IndexOf('/*DEF_BEGIN*/'); $b = $tpl.IndexOf('/*DEF_END*/')
if ($a -lt 0 -or $b -lt 0) { throw 'Penanda DEF_BEGIN/DEF_END tidak ada di jtk.template.html' }
$html = $tpl.Substring(0, $a + 13) + $data + $tpl.Substring($b)
# KEY baru tiap sync, supaya localStorage lama tidak menimpa data baru
$html = $html.Replace('denah-jtk-BUILD', 'denah-jtk-' + (Get-Date -Format 'yyyyMMddHHmmss'))
[IO.File]::WriteAllText($outPath, $html, $utf8)

Write-Host ("OK: jtk.html dibuat. Lantai 1: {0} item, Lantai 2: {1} item, Outdoor: {2} item" -f $obj.data.l1.items.Count, $obj.data.l2.items.Count, $obj.data.out.items.Count)
