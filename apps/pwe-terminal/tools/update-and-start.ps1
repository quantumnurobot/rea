# Gets the newest PWE Terminal from the terminal branch on GitHub, keeps it in
# one fixed folder on this PC, closes any older copy that is still running,
# and starts it at http://localhost:<port> (same address every time, so the
# practice books and settings saved in the browser stay).
#
# Started by "Start PWE Terminal.cmd". Nothing is installed; it uses Node.js
# or Python if the PC has one, otherwise Windows PowerShell. Only this PC can
# open the terminal (127.0.0.1). Close the window to stop it.
#
# If GitHub can't be reached, it starts the last copy it got, and says so.
param(
  [int]$Port = 5173,
  [string]$SourceDir = "",
  [string]$Branch = "claude/project-thread-8hxqkz"
)

$ErrorActionPreference = "Stop"
if ($SourceDir) { try { $SourceDir = (Resolve-Path -LiteralPath $SourceDir).Path.TrimEnd("\") } catch { $SourceDir = "" } }
$ProgressPreference = "SilentlyContinue"   # the progress bar makes downloads very slow
try { [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12 } catch {}

$Owner = "quantumnurobot"
$Repo = "rea"
$SubDir = "apps/pwe-terminal/"
$Base = Join-Path $env:LOCALAPPDATA "PWE Terminal"
$App = Join-Path $Base "app"
$VersionFile = Join-Path $App "pwe-version.json"
$Url = "http://localhost:$Port/"

function Say([string]$text, [string]$color = "Gray") { Write-Host "  $text" -ForegroundColor $color }

function Read-Version {
  if (Test-Path -LiteralPath $VersionFile) {
    try { return Get-Content -LiteralPath $VersionFile -Raw | ConvertFrom-Json } catch {}
  }
  return $null
}

function Describe($v) {
  if (-not $v) { return "unknown version" }
  $short = "$($v.sha)".Substring(0, [Math]::Min(7, "$($v.sha)".Length))
  $when = ""
  try { $when = ([DateTime]::Parse($v.date)).ToLocalTime().ToString("MMM d, h:mm tt") } catch {}
  $msg = "$($v.message)"
  if ($msg.Length -gt 70) { $msg = $msg.Substring(0, 70) + "..." }
  return ("version $short" + $(if ($when) { ", saved to GitHub $when" } else { "" }) + $(if ($msg) { " ($msg)" } else { "" }))
}

# ---- 1. Close any PWE Terminal copy that is still running --------------------
function Stop-OldTerminal {
  $me = $PID
  $parent = $null
  try { $parent = (Get-CimInstance Win32_Process -Filter "ProcessId=$me").ParentProcessId } catch {}
  $stopped = @()
  $procs = @()
  try { $procs = Get-CimInstance Win32_Process } catch {}

  # Which process holds the port?
  $holders = @()
  try {
    $holders = @(Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction Stop | Select-Object -ExpandProperty OwningProcess -Unique)
  } catch {
    try {
      foreach ($line in (netstat -ano -p tcp | Select-String "LISTENING")) {
        $parts = ($line.ToString().Trim() -split "\s+")
        if ($parts.Length -ge 5 -and $parts[1] -match ":$Port$") { $holders += [int]$parts[4] }
      }
    } catch {}
  }

  foreach ($p in $procs) {
    if ($p.ProcessId -eq $me -or $p.ProcessId -eq $parent) { continue }
    $cl = "$($p.CommandLine)"
    if (-not $cl) { continue }
    $isOurs = $false
    # An older terminal server: only if it is the one on our port, or the
    # PowerShell server from this app (its port is held by Windows itself).
    if ($holders -contains $p.ProcessId -and ($cl -match "serve\.mjs" -or $cl -match "http\.server")) { $isOurs = $true }
    $isPs = $p.Name -match "^(powershell|pwsh)\.exe$"
    if ($isPs -and $cl -match "local-server\.ps1" -and $cl -match "-Port\s+$Port\b") { $isOurs = $true }
    if ($isPs -and $cl -match "update-and-start\.ps1") { $isOurs = $true }
    # The old start windows left waiting after their server stops.
    if ($p.Name -eq "cmd.exe" -and $cl -match "Start PWE Terminal\.cmd") { $isOurs = $true }
    if ($isOurs) {
      try { Stop-Process -Id $p.ProcessId -Force -ErrorAction Stop; $stopped += $p.ProcessId } catch {}
    }
  }
  if ($stopped.Count -gt 0) { Say "Closed the older PWE Terminal that was still running." "Yellow" }

  # Wait up to 8 s for the port to be free.
  for ($i = 0; $i -lt 16; $i++) {
    $busy = $false
    try { $busy = [bool](Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction Stop) } catch {
      try { $busy = [bool](netstat -ano -p tcp | Select-String "LISTENING" | Where-Object { ($_.ToString().Trim() -split "\s+")[1] -match ":$Port$" }) } catch {}
    }
    if (-not $busy) { return $true }
    Start-Sleep -Milliseconds 500
  }
  return $false
}

# ---- 2. Get the newest version from GitHub -----------------------------------
function Get-Latest {
  $api = "https://api.github.com/repos/$Owner/$Repo/commits/$Branch"
  $c = Invoke-RestMethod -Uri $api -UseBasicParsing -TimeoutSec 30 -Headers @{ "User-Agent" = "PWE-Terminal-Updater" }
  $msg = "$($c.commit.message)" -split "`n" | Select-Object -First 1
  return [pscustomobject]@{ sha = "$($c.sha)"; date = "$($c.commit.committer.date)"; message = $msg }
}

# Downloads with a running MB count, so the window shows it is working. Gives
# up when nothing arrives for $StallSeconds or it takes over $MaxSeconds, and
# the caller then starts the last copy.
$ApproxMB = 68
$MaxSeconds = 300
$StallSeconds = 45
function Get-WithProgress([string]$url, [string]$dest) {
  $req = [Net.HttpWebRequest]::Create($url)
  $req.UserAgent = "PWE-Terminal-Updater"
  $req.Timeout = 30000
  $req.ReadWriteTimeout = $StallSeconds * 1000
  $req.AllowAutoRedirect = $true
  $resp = $null; $in = $null; $out = $null
  try {
    $resp = $req.GetResponse()
    $in = $resp.GetResponseStream()
    $out = [IO.File]::Create($dest)
    $buf = New-Object byte[] 262144
    $total = 0
    $sw = [Diagnostics.Stopwatch]::StartNew()
    $shown = -1
    while (($n = $in.Read($buf, 0, $buf.Length)) -gt 0) {
      $out.Write($buf, 0, $n)
      $total += $n
      $sec = [int][Math]::Floor($sw.Elapsed.TotalSeconds)
      if ($sec -ne $shown) {
        $shown = $sec
        Write-Host -NoNewline ("`r  Downloaded {0} MB of about {1} MB ({2} s)...   " -f [int]($total / 1MB), $ApproxMB, $sec)
      }
      if ($sw.Elapsed.TotalSeconds -gt $MaxSeconds) {
        throw "the download was taking longer than $([int]($MaxSeconds / 60)) minutes"
      }
    }
    Write-Host ("`r  Downloaded {0} MB in {1} s.                              " -f [int]($total / 1MB), [int]$sw.Elapsed.TotalSeconds)
  } catch {
    Write-Host ""
    if ($_.Exception.Message -match "timed out") { throw "the download stopped for $StallSeconds seconds" }
    throw
  } finally {
    if ($out) { $out.Dispose() }
    if ($in) { $in.Dispose() }
    if ($resp) { $resp.Close() }
  }
}

function Install-Version($latest) {
  New-Item -ItemType Directory -Force -Path $Base | Out-Null
  $zip = Join-Path $Base "download.zip"
  $new = Join-Path $Base "new"
  $old = Join-Path $Base "old"
  foreach ($d in @($new, $old)) { if (Test-Path -LiteralPath $d) { Remove-Item -LiteralPath $d -Recurse -Force } }
  if (Test-Path -LiteralPath $zip) { Remove-Item -LiteralPath $zip -Force }

  Say "Downloading the newest version (about $ApproxMB MB)..."
  Get-WithProgress "https://github.com/$Owner/$Repo/archive/$($latest.sha).zip" $zip

  Say "Unpacking..."
  Add-Type -AssemblyName System.IO.Compression
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $archive = [IO.Compression.ZipFile]::OpenRead($zip)
  try {
    $newFull = [IO.Path]::GetFullPath($new) + [IO.Path]::DirectorySeparatorChar
    $count = 0
    foreach ($e in $archive.Entries) {
      $i = $e.FullName.IndexOf("/")
      if ($i -lt 0) { continue }
      $rel = $e.FullName.Substring($i + 1)
      if (-not $rel.StartsWith($SubDir)) { continue }
      $rel = $rel.Substring($SubDir.Length)
      if (-not $rel -or $rel.EndsWith("/")) { continue }
      $dest = [IO.Path]::GetFullPath((Join-Path $new ($rel -replace "/", "\")))
      if (-not $dest.StartsWith($newFull, [StringComparison]::OrdinalIgnoreCase)) { continue }
      New-Item -ItemType Directory -Force -Path (Split-Path $dest) | Out-Null
      [IO.Compression.ZipFileExtensions]::ExtractToFile($e, $dest, $true)
      $count++
    }
  } finally { $archive.Dispose() }
  Remove-Item -LiteralPath $zip -Force -ErrorAction SilentlyContinue

  if (-not (Test-Path -LiteralPath (Join-Path $new "index.html")) -or -not (Test-Path -LiteralPath (Join-Path $new "serve.mjs"))) {
    throw "the download did not hold the terminal ($count files)"
  }
  $latest | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $new "pwe-version.json") -Encoding UTF8

  # Swap it in: app -> old, new -> app, then remove old. A folder that a window
  # has open can't be renamed for a moment, so try a few times.
  $moved = $false
  for ($i = 0; $i -lt 10 -and -not $moved; $i++) {
    try {
      if (Test-Path -LiteralPath $App) { Rename-Item -LiteralPath $App -NewName "old" -ErrorAction Stop }
      $moved = $true
    } catch { Start-Sleep -Milliseconds 700 }
  }
  if (-not $moved) { throw "the folder $App is open in another window" }
  try {
    Rename-Item -LiteralPath $new -NewName "app" -ErrorAction Stop
  } catch {
    if (Test-Path -LiteralPath $old) { Rename-Item -LiteralPath $old -NewName "app" -ErrorAction SilentlyContinue }
    throw
  }
  if (Test-Path -LiteralPath $old) { Remove-Item -LiteralPath $old -Recurse -Force -ErrorAction SilentlyContinue }
}

# ---- Run ---------------------------------------------------------------------
Write-Host ""
Say "PWE Terminal" "Cyan"
Say "Checking GitHub for the newest version..."

$note = ""
$have = Read-Version
try {
  $latest = Get-Latest
  if ($have -and "$($have.sha)" -eq $latest.sha -and (Test-Path -LiteralPath (Join-Path $App "index.html"))) {
    Say "You already have the newest version." "Green"
  } else {
    Install-Version $latest
    Say "Updated to the newest version." "Green"
  }
} catch {
  $why = $_.Exception.Message
  if (Test-Path -LiteralPath (Join-Path $App "index.html")) {
    $note = "Couldn't get the newest version ($why). Starting the last copy you had."
  } elseif ($SourceDir -and (Test-Path -LiteralPath (Join-Path $SourceDir "index.html"))) {
    # First run with no internet: use the folder this start file came from.
    New-Item -ItemType Directory -Force -Path $Base | Out-Null
    Copy-Item -LiteralPath $SourceDir -Destination $App -Recurse -Force
    [pscustomobject]@{ sha = "local"; date = ""; message = "copy from $SourceDir" } | ConvertTo-Json | Set-Content -LiteralPath $VersionFile -Encoding UTF8
    $note = "Couldn't get the newest version ($why). Starting the copy from $SourceDir."
  } else {
    Say "Couldn't get PWE Terminal from GitHub ($why), and there is no copy on this PC yet." "Red"
    Say "Check the internet connection and double-click the start file again."
    Read-Host "  Press Enter to close"
    exit 1
  }
}
if ($note) { Say $note "Yellow" }

# Close any older copy only now, so it keeps running while the download runs.
$portFree = Stop-OldTerminal

$running = Read-Version
$desc = Describe $running
$Host.UI.RawUI.WindowTitle = "PWE Terminal $desc - close this window to stop it"
Write-Host ""
Say "Running $desc" "Cyan"
Say "Open at $Url  (keep this window open; close it to stop)"
Say "Files: $App"
Write-Host ""

if (-not $portFree) {
  Say "Port $Port is still in use by another program, so the terminal may not start." "Red"
  Say "Close that program, or restart the PC, and double-click the start file again."
}

# Open Chrome (or the default browser) once the server is up.
Start-Process powershell -WindowStyle Hidden -ArgumentList "-NoProfile -Command `"Start-Sleep -Seconds 2; try { Start-Process chrome '$Url' -ErrorAction Stop } catch { Start-Process '$Url' }`"" | Out-Null

# Run from the parent folder, so the app folder is never held open and the
# next update can replace it.
Set-Location -LiteralPath $Base
function Has([string]$name) {
  $c = Get-Command $name -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
  # Skip the Microsoft Store placeholder that only opens the Store.
  return ($c -and "$($c.Source)" -notmatch "\\WindowsApps\\")
}
if (Has "node") {
  & node (Join-Path $App "serve.mjs") $Port
} elseif (Has "py") {
  & py -m http.server $Port --bind 127.0.0.1 --directory $App
} elseif (Has "python") {
  & python -m http.server $Port --bind 127.0.0.1 --directory $App
} else {
  & (Join-Path $App "tools\local-server.ps1") -Port $Port
}

Write-Host ""
Say "PWE Terminal stopped."
Read-Host "  Press Enter to close"
