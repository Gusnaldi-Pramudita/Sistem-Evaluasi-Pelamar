#Requires -Version 5.1
[CmdletBinding()]
param(
  [string]$Direktori = (Join-Path $env:LOCALAPPDATA "Seleva\cadangan")
)

$ErrorActionPreference = "Stop"
$lokasiDocker = (Get-Command docker -ErrorAction Stop).Source
$akarProyek = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$Direktori = [System.IO.Path]::GetFullPath($Direktori)
$waktuUtc = [DateTime]::UtcNow.ToString("yyyyMMddTHHmmssZ")
$tujuan = Join-Path $Direktori $waktuUtc
[void](New-Item -ItemType Directory -Force -Path $Direktori)
[void](New-Item -ItemType Directory -Path $tujuan)

if ($env:OS -ne "Windows_NT") {
  throw "Cadangan rahasia DPAPI hanya dapat dibuat pada Windows."
}
$identitasSaatIni = [System.Security.Principal.WindowsIdentity]::GetCurrent().User
$aclCadangan = Get-Acl -LiteralPath $tujuan
$aclCadangan.SetAccessRuleProtection($true, $false)
$aclCadangan.SetOwner($identitasSaatIni)
foreach ($sid in @(
  $identitasSaatIni,
  [System.Security.Principal.SecurityIdentifier]::new("S-1-5-18"),
  [System.Security.Principal.SecurityIdentifier]::new("S-1-5-32-544")
)) {
  $aturan = [System.Security.AccessControl.FileSystemAccessRule]::new(
    $sid,
    [System.Security.AccessControl.FileSystemRights]::FullControl,
    [System.Security.AccessControl.InheritanceFlags]::ContainerInherit -bor [System.Security.AccessControl.InheritanceFlags]::ObjectInherit,
    [System.Security.AccessControl.PropagationFlags]::None,
    [System.Security.AccessControl.AccessControlType]::Allow
  )
  [void]$aclCadangan.AddAccessRule($aturan)
}
Set-Acl -LiteralPath $tujuan -AclObject $aclCadangan

function Invoke-DockerCommand {
  param([string[]]$Argumen)

  $info = [System.Diagnostics.ProcessStartInfo]::new($lokasiDocker)
  $info.UseShellExecute = $false
  $info.RedirectStandardOutput = $true
  $info.RedirectStandardError = $true
  $info.Arguments = ($Argumen | ForEach-Object { ConvertTo-WindowsArgument $_ }) -join " "

  $proses = [System.Diagnostics.Process]::new()
  $proses.StartInfo = $info
  if (-not $proses.Start()) {
    throw "Tidak dapat memulai Docker CLI."
  }
  $tugasKesalahan = $proses.StandardError.ReadToEndAsync()
  $tugasKeluaran = $proses.StandardOutput.ReadToEndAsync()
  $proses.WaitForExit()
  $kesalahan = $tugasKesalahan.GetAwaiter().GetResult()
  $keluaran = $tugasKeluaran.GetAwaiter().GetResult()
  if ($proses.ExitCode -ne 0) {
    throw "Perintah Docker gagal (kode $($proses.ExitCode)): $kesalahan"
  }
  if ($keluaran) {
    Write-Output $keluaran.Trim()
  }
}

function Simpan-Dump {
  param(
    [string[]]$Argumen,
    [string]$Berkas
  )

  $info = [System.Diagnostics.ProcessStartInfo]::new($lokasiDocker)
  $info.UseShellExecute = $false
  $info.RedirectStandardOutput = $true
  $info.RedirectStandardError = $true
  $info.Arguments = ($Argumen | ForEach-Object { ConvertTo-WindowsArgument $_ }) -join " "

  $proses = [System.Diagnostics.Process]::new()
  $proses.StartInfo = $info
  if (-not $proses.Start()) {
    throw "Tidak dapat memulai perintah dump PostgreSQL."
  }
  $tugasKesalahan = $proses.StandardError.ReadToEndAsync()
  $aliran = [System.IO.File]::Open($Berkas, [System.IO.FileMode]::CreateNew, [System.IO.FileAccess]::Write, [System.IO.FileShare]::None)
  try {
    $proses.StandardOutput.BaseStream.CopyTo($aliran)
  } finally {
    $aliran.Dispose()
  }
  $proses.WaitForExit()
  $kesalahan = $tugasKesalahan.GetAwaiter().GetResult()
  if ($proses.ExitCode -ne 0) {
    throw "Dump PostgreSQL gagal (kode $($proses.ExitCode)): $kesalahan"
  }
}

function ConvertTo-WindowsArgument {
  param([string]$Nilai)

  $pembangun = [System.Text.StringBuilder]::new()
  [void]$pembangun.Append('"')
  $jumlahGarisMiring = 0
  foreach ($karakter in $Nilai.ToCharArray()) {
    if ($karakter -eq [char]92) {
      $jumlahGarisMiring++
      continue
    }
    if ($karakter -eq [char]34) {
      [void]$pembangun.Append([char]92, (2 * $jumlahGarisMiring) + 1)
      [void]$pembangun.Append([char]34)
    } else {
      [void]$pembangun.Append([char]92, $jumlahGarisMiring)
      [void]$pembangun.Append($karakter)
    }
    $jumlahGarisMiring = 0
  }
  [void]$pembangun.Append([char]92, 2 * $jumlahGarisMiring)
  [void]$pembangun.Append('"')
  return $pembangun.ToString()
}

Push-Location $akarProyek
try {
  $konfigurasi = Join-Path $tujuan "konfigurasi"
  [void](New-Item -ItemType Directory -Path $konfigurasi)
  foreach ($berkasKonfigurasi in @(".env.example", "compose.yaml", "Dockerfile")) {
    Copy-Item -LiteralPath (Join-Path $akarProyek $berkasKonfigurasi) -Destination $konfigurasi
  }
  Copy-Item -LiteralPath (Join-Path $akarProyek "prisma\schema.prisma") -Destination $konfigurasi
  Copy-Item -LiteralPath (Join-Path $akarProyek "prisma\migrations") -Destination $konfigurasi -Recurse
  Copy-Item -LiteralPath (Join-Path $akarProyek "automasi\n8n\workflow") -Destination $konfigurasi -Recurse

  $barisKunci = Get-Content -LiteralPath (Join-Path $akarProyek ".env") |
    Where-Object { $_ -match '^\s*N8N_ENCRYPTION_KEY\s*=' } |
    Select-Object -First 1
  if (-not $barisKunci) {
    throw "N8N_ENCRYPTION_KEY tidak ditemukan; cadangkan key melalui secret manager sebelum melanjutkan."
  }
  $kunciN8n = ($barisKunci -split "=", 2)[1].Trim()
  if ($kunciN8n.Length -ge 2 -and
      (($kunciN8n.StartsWith('"') -and $kunciN8n.EndsWith('"')) -or
       ($kunciN8n.StartsWith("'") -and $kunciN8n.EndsWith("'")))) {
    $kunciN8n = $kunciN8n.Substring(1, $kunciN8n.Length - 2)
  }
  if (-not $kunciN8n) {
    throw "N8N_ENCRYPTION_KEY kosong; cadangan rahasia tidak dibuat."
  }
  $rahasiaAman = ConvertTo-SecureString -String $kunciN8n -AsPlainText -Force
  $cadanganKunci = ConvertFrom-SecureString -SecureString $rahasiaAman
  Set-Content -LiteralPath (Join-Path $tujuan "kunci-enkripsi-n8n.dpapi") -Value $cadanganKunci -NoNewline -Encoding utf8
  $kunciN8n = $null

  Simpan-Dump `
    -Argumen @("compose", "exec", "-T", "basis-data", "sh", "-c", 'pg_dump -U "$POSTGRES_USER" --dbname "$APP_DB_NAME" --format=custom') `
    -Berkas (Join-Path $tujuan "evaluasi_pelamar.dump")
  Simpan-Dump `
    -Argumen @("compose", "exec", "-T", "basis-data", "sh", "-c", 'pg_dump -U "$POSTGRES_USER" --dbname "$N8N_DB_NAME" --format=custom') `
    -Berkas (Join-Path $tujuan "automasi_n8n.dump")

  Invoke-DockerCommand -Argumen @(
    "run", "--rm",
    "--mount", "type=volume,source=volume-automasi,target=/sumber,readonly",
    "--mount", "type=bind,source=$tujuan,target=/cadangan",
    "alpine:3.22.1", "tar", "-czf", "/cadangan/volume-automasi.tar.gz", "-C", "/sumber", "."
  )
  Invoke-DockerCommand -Argumen @(
    "run", "--rm",
    "--mount", "type=volume,source=volume-dokumen-pelamar,target=/sumber,readonly",
    "--mount", "type=bind,source=$tujuan,target=/cadangan",
    "alpine:3.22.1", "tar", "-czf", "/cadangan/volume-dokumen-pelamar.tar.gz", "-C", "/sumber", "."
  )

  $berkas = Get-ChildItem -LiteralPath $tujuan -File
  if ($berkas.Count -ne 5 -or $berkas.Where({ $_.Length -eq 0 }).Count -gt 0) {
    throw "Backup tidak lengkap; periksa isi direktori $tujuan."
  }
  $berkasKonfigurasi = Get-ChildItem -LiteralPath $konfigurasi -Recurse -File
  if (-not $berkasKonfigurasi.Count) {
    throw "Snapshot konfigurasi dan workflow tidak lengkap."
  }
  Write-Output "Backup dibuat di $tujuan"
  Write-Output "Konfigurasi dan workflow disertakan; rahasia .env tidak disalin."
  Write-Output "Key n8n disimpan sebagai DPAPI untuk akun Windows ini; salin juga ke secret manager terenkripsi yang dapat dipulihkan."
} finally {
  Pop-Location
}
