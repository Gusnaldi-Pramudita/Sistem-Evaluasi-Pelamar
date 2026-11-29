#Requires -Version 5.1
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)]
  [string]$DirektoriCadangan
)

$ErrorActionPreference = "Stop"
$lokasiDocker = (Get-Command docker -ErrorAction Stop).Source
$direktori = (Resolve-Path -LiteralPath $DirektoriCadangan).Path
$berkasWajib = @(
  "evaluasi_pelamar.dump",
  "automasi_n8n.dump",
  "volume-automasi.tar.gz",
  "volume-dokumen-pelamar.tar.gz",
  "kunci-enkripsi-n8n.dpapi"
)
foreach ($namaBerkas in $berkasWajib) {
  $jalur = Join-Path $direktori $namaBerkas
  if (-not (Test-Path -LiteralPath $jalur -PathType Leaf) -or (Get-Item -LiteralPath $jalur).Length -eq 0) {
    throw "Berkas cadangan wajib tidak tersedia atau kosong: $namaBerkas."
  }
}
if (-not (Test-Path -LiteralPath (Join-Path $direktori "konfigurasi\workflow") -PathType Container)) {
  throw "Snapshot workflow tidak ditemukan di dalam cadangan."
}

$penanda = [Guid]::NewGuid().ToString("N").Substring(0, 12)
$namaKontainer = "seleva-restore-scratch-$penanda"
$namaPembantuDokumen = "$namaKontainer-dokumen"
$namaPembantuN8n = "$namaKontainer-n8n"
$namaVolumeDokumen = "$namaKontainer-volume-dokumen"
$namaVolumeN8n = "$namaKontainer-volume-n8n"
$kataSandiScratch = [Guid]::NewGuid().ToString("N")
$kontainerDimulai = $false
$pembantuAktif = [System.Collections.Generic.List[string]]::new()
$volumeScratch = @($namaVolumeDokumen, $namaVolumeN8n)

function Invoke-DockerCommand {
  param([string[]]$Argumen)
  $hasil = & $lokasiDocker @Argumen
  if ($LASTEXITCODE -ne 0) {
    throw "Perintah Docker gagal (kode $LASTEXITCODE)."
  }
  return $hasil
}

function Invoke-DockerValue {
  param([string[]]$Argumen)
  $hasil = Invoke-DockerCommand -Argumen $Argumen
  return (($hasil | Out-String).Trim())
}

function Uji-ArsipVolume {
  param(
    [string]$NamaVolume,
    [string]$NamaKontainer,
    [string]$NamaArsip
  )

  [void](Invoke-DockerCommand -Argumen @(
    "run", "--detach", "--rm", "--name", $NamaKontainer,
    "--mount", "type=volume,source=$NamaVolume,target=/pulih",
    "alpine:3.22.1", "sleep", "300"
  ))
  $pembantuAktif.Add($NamaKontainer)
  [void](Invoke-DockerCommand -Argumen @(
    "cp", (Join-Path $direktori $NamaArsip), "${NamaKontainer}:/tmp/arsip.tar.gz"
  ))
  [void](Invoke-DockerCommand -Argumen @(
    "exec", $NamaKontainer, "sh", "-c",
    "tar -tzf /tmp/arsip.tar.gz >/dev/null && tar -xzf /tmp/arsip.tar.gz -C /pulih"
  ))
  $jumlahBerkas = Invoke-DockerValue -Argumen @(
    "exec", $NamaKontainer, "sh", "-c", "find /pulih -type f | wc -l"
  )
  return [int]$jumlahBerkas
}

try {
  [void](Invoke-DockerCommand -Argumen @(
    "run", "--detach", "--rm", "--name", $namaKontainer,
    "--env", "POSTGRES_PASSWORD=$kataSandiScratch",
    "postgres:18.2-alpine"
  ))
  $kontainerDimulai = $true

  $siap = $false
  for ($percobaan = 0; $percobaan -lt 30; $percobaan++) {
    & $lokasiDocker exec $namaKontainer pg_isready -U postgres -d postgres *> $null
    if ($LASTEXITCODE -eq 0) {
      $siap = $true
      break
    }
    Start-Sleep -Seconds 2
  }
  if (-not $siap) {
    throw "PostgreSQL scratch tidak siap."
  }

  foreach ($namaBerkas in @("evaluasi_pelamar.dump", "automasi_n8n.dump")) {
    [void](Invoke-DockerCommand -Argumen @(
      "cp", (Join-Path $direktori $namaBerkas), "${namaKontainer}:/tmp/$namaBerkas"
    ))
    [void](Invoke-DockerCommand -Argumen @(
      "exec", $namaKontainer, "pg_restore", "--no-owner", "--no-acl",
      "--exit-on-error", "--create", "-U", "postgres", "-d", "postgres", "/tmp/$namaBerkas"
    ))
  }

  $jumlahTabelAplikasi = Invoke-DockerValue -Argumen @(
    "exec", $namaKontainer, "psql", "-U", "postgres", "-d", "evaluasi_pelamar", "-Atc",
    "SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';"
  )
  $jumlahMigrasi = Invoke-DockerValue -Argumen @(
    "exec", $namaKontainer, "psql", "-U", "postgres", "-d", "evaluasi_pelamar", "-Atc",
    "SELECT count(*) FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL;"
  )
  $jumlahWorkflow = Invoke-DockerValue -Argumen @(
    "exec", $namaKontainer, "psql", "-U", "postgres", "-d", "automasi_n8n", "-Atc",
    "SELECT count(*) FROM workflow_entity;"
  )
  $jumlahTabelN8n = Invoke-DockerValue -Argumen @(
    "exec", $namaKontainer, "psql", "-U", "postgres", "-d", "automasi_n8n", "-Atc",
    "SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';"
  )

  [void](Invoke-DockerCommand -Argumen @("volume", "create", $namaVolumeDokumen))
  [void](Invoke-DockerCommand -Argumen @("volume", "create", $namaVolumeN8n))
  $jumlahDokumen = Uji-ArsipVolume -NamaVolume $namaVolumeDokumen -NamaKontainer $namaPembantuDokumen -NamaArsip "volume-dokumen-pelamar.tar.gz"
  $jumlahBerkasN8n = Uji-ArsipVolume -NamaVolume $namaVolumeN8n -NamaKontainer $namaPembantuN8n -NamaArsip "volume-automasi.tar.gz"
  $jumlahAlurKerjaEkspor = (Get-ChildItem -LiteralPath (Join-Path $direktori "konfigurasi\workflow") -Filter "*.json" -File).Count
  if ([int]$jumlahTabelAplikasi -lt 1 -or [int]$jumlahMigrasi -lt 1 -or
      [int]$jumlahTabelN8n -lt 1 -or [int]$jumlahWorkflow -lt 1 -or
      $jumlahAlurKerjaEkspor -lt 1) {
    throw "Verifikasi struktur atau workflow hasil restore tidak lengkap."
  }

  Write-Output "Restore scratch berhasil; database utama dan volume utamanya tidak disentuh."
  Write-Output "Tabel aplikasi: $jumlahTabelAplikasi; migrasi Prisma valid: $jumlahMigrasi."
  Write-Output "Tabel n8n: $jumlahTabelN8n; workflow dalam database: $jumlahWorkflow."
  Write-Output "Berkas pada volume dokumen yang dipulihkan: $jumlahDokumen."
  Write-Output "Berkas pada volume n8n yang dipulihkan: $jumlahBerkasN8n."
  Write-Output "Definisi workflow pada snapshot konfigurasi: $jumlahAlurKerjaEkspor."
  Write-Output "Pemulihan credential n8n memerlukan N8N_ENCRYPTION_KEY yang sama."
} finally {
  foreach ($namaPembantu in $pembantuAktif) {
    & $lokasiDocker stop $namaPembantu *> $null
  }
  if ($kontainerDimulai) {
    & $lokasiDocker stop $namaKontainer *> $null
  }
  foreach ($namaVolume in $volumeScratch) {
    & $lokasiDocker volume rm $namaVolume *> $null
  }
}
