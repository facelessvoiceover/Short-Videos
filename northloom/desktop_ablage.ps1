# Northloom Desktop-Ablage ohne Claude (0 Tokens). Laeuft ueber die Windows-Aufgabenplanung.
# Kopiert lange Folgen, Thumbnail, Text und die drei Dokumente aus dem oeffentlichen Repo. Loescht nie etwas.
param(
  [string]$Ziel = (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Nortloom Videos'),
  [string]$Api  = 'https://api.github.com/repos/facelessvoiceover/Short-Videos/contents/northloom',
  [switch]$Einrichten
)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

if ($Einrichten) {
  $aktion = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$PSCommandPath`" -Ziel `"$Ziel`""
  $zeit = New-ScheduledTaskTrigger -Daily -At 07:41
  $opt = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Hours 2)
  Register-ScheduledTask -TaskName 'Northloom Desktop-Ablage' -Action $aktion -Trigger $zeit -Settings $opt -Force | Out-Null
  Write-Output 'Eingerichtet: taeglich 07:41 (oder sobald der PC danach an ist).'
}

function Liste($pfad) { $r = Invoke-RestMethod -Uri "$Api$pfad" -Headers @{ 'User-Agent' = 'desktop-ablage' }; foreach ($e in $r) { $e } }

function Hole($datei, $nach, [bool]$ersetzen) {
  if (Test-Path -LiteralPath $nach) {
    if (-not $ersetzen) { return }
  }
  $teil = "$nach.part"
  Invoke-WebRequest -Uri $datei.download_url -OutFile $teil -UseBasicParsing
  if ((Get-Item -LiteralPath $teil).Length -ne $datei.size) { Remove-Item -LiteralPath $teil; throw "Unvollstaendig: $($datei.name)" }
  if ((Test-Path -LiteralPath $nach) -and (Get-FileHash -LiteralPath $nach).Hash -eq (Get-FileHash -LiteralPath $teil).Hash) {
    Remove-Item -LiteralPath $teil; return
  }
  Move-Item -LiteralPath $teil -Destination $nach -Force
  Write-Output "neu: $nach"
}

New-Item -ItemType Directory -Force -Path $Ziel | Out-Null
$lang = Liste '/longform'
foreach ($o in $lang | Where-Object { $_.type -eq 'dir' -and $_.name -match '^J\d+[FS]\d+$' }) {
  $dateien = Liste "/longform/$($o.name)" | Where-Object { $_.name -match '\.mp4$|\.txt$|^thumb\.jpg$' -and $_.name -notmatch 'teaser|^post' }
  if (-not ($dateien | Where-Object { $_.name -match '\.mp4$' })) { continue }
  $dir = Join-Path $Ziel $o.name
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  foreach ($d in $dateien) { Hole $d (Join-Path $dir $d.name) $false }
}
$doks = @{
  'BACKUP_GESAMTDOKUMENTATION.md' = 'Northloom BACKUP Gesamtdokumentation.md'
  'README_NEUE_SESSION.md'        = 'Northloom README neue Session.md'
  'YOUTUBE_AUTOMATION.md'         = 'Northloom YouTube Automatisierung.md'
}
foreach ($d in @(Liste '') + @($lang)) { if ($doks.ContainsKey($d.name)) { Hole $d (Join-Path $Ziel $doks[$d.name]) $true } }
Write-Output 'fertig'
