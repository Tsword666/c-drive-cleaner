# move.ps1 - Safe move for DISK HUD. Outputs ONE line of JSON only.
# Moves ONLY data folders: WeChat Files / Downloads / Desktop.
# NEVER moves installed software (Program Files, etc.).
# Method (same as Cleaner.ps1 v1.5/v1.9, minimum risk):
#  1. Abort if no D: drive, or D: free space is not enough, or WeChat is running.
#  2. Copy to D:\<folder>, verify copied size >= 95% of source.
#  3. Only then delete the C: source, then create a junction link at the old path.
#  4. If the link fails, move the folder back to C: automatically.
#  5. Write a move record to D:\move\move-log.txt.
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

function Get-FolderSize {
  param($path)
  $total = 0
  try {
    $files = Get-ChildItem -Path $path -Recurse -File -ErrorAction SilentlyContinue
    foreach ($f in $files) { $total = $total + $f.Length }
  } catch { }
  return $total
}

try {
  if (-not (Test-Path 'D:\')) {
    $err = [PSCustomObject]@{ ok = $false; error = 'NO_D_DRIVE'; detail = 'No D: drive found.' }
    [Console]::Out.WriteLine(($err | ConvertTo-Json -Compress))
    exit
  }
  $homeDir = $env:USERPROFILE
  $names = @(
    [PSCustomObject]@{ key = 'wechat'; name = 'WeChat Files'; path = "$homeDir\Documents\WeChat Files" },
    [PSCustomObject]@{ key = 'downloads'; name = 'Downloads'; path = "$homeDir\Downloads" },
    [PSCustomObject]@{ key = 'desktop'; name = 'Desktop'; path = "$homeDir\Desktop" }
  )
  $rows = @()
  foreach ($n in $names) {
    if (Test-Path $n.path) {
      $s = Get-FolderSize $n.path
      if ($s -gt 100MB) { $rows += [PSCustomObject]@{ key = $n.key; name = $n.name; path = $n.path; size = $s } }
    }
  }
  if ($rows.Count -eq 0) {
    $r = [PSCustomObject]@{ ok = $true; items = @(); moved = 0; note = 'NOTHING_TO_MOVE' }
    [Console]::Out.WriteLine(($r | ConvertTo-Json -Depth 4 -Compress))
    exit
  }

  # WeChat must be fully closed before moving (its files may be in use)
  $wechatRunning = Get-Process -Name 'WeChat' -ErrorAction SilentlyContinue
  if ($wechatRunning) {
    $err = [PSCustomObject]@{ ok = $false; error = 'WECHAT_RUNNING'; detail = 'WeChat is still running. Close WeChat completely and try again.' }
    [Console]::Out.WriteLine(($err | ConvertTo-Json -Compress))
    exit
  }
  $dFree = (Get-PSDrive D).Free
  $totalMove = 0
  foreach ($r in $rows) { $totalMove = $totalMove + $r.size }
  if ($dFree -lt $totalMove) {
    $err = [PSCustomObject]@{ ok = $false; error = 'D_FULL'; detail = 'Not enough free space on D:.' }
    [Console]::Out.WriteLine(($err | ConvertTo-Json -Compress))
    exit
  }

  New-Item -Path 'D:\move' -ItemType Directory -Force | Out-Null
  $logFile = 'D:\move\move-log.txt'
  ('Move log - ' + (Get-Date)) | Out-File -FilePath $logFile -Encoding UTF8

  $results = @()
  $movedTotal = 0
  foreach ($r in $rows) {
    $leaf = Split-Path $r.path -Leaf
    $dest = 'D:\move\' + $leaf
    $status = 'failed'
    $note = ''
    if (Test-Path $dest) {
      $status = 'skipped'; $note = 'Destination already exists, skipped to avoid overwriting.'
    } else {
      try {
        Copy-Item -Path $r.path -Destination $dest -Recurse -Force -ErrorAction Stop
        $copiedSize = Get-FolderSize $dest
        if ($copiedSize -lt ($r.size * 0.95)) {
          $status = 'failed'; $note = 'Copied size did not match source, source was NOT deleted.'
        } else {
          Remove-Item -Path $r.path -Recurse -Force -ErrorAction Stop
          $link = cmd /c mklink /J $r.path $dest 2>&1
          if ($LASTEXITCODE -ne 0) {
            Move-Item -Path $dest -Destination $r.path -Force
            $status = 'failed'; $note = 'Link failed, files were moved back to C:.'
          } else {
            ('Moved: ' + $r.name + ' from ' + $r.path + ' to ' + $dest) | Out-File -FilePath $logFile -Append -Encoding UTF8
            $status = 'moved'; $movedTotal = $movedTotal + $r.size
          }
        }
      } catch {
        $status = 'failed'; $note = $_.Exception.Message
      }
    }
    $results += [PSCustomObject]@{ key = $r.key; name = $r.name; path = $r.path; dest = $dest; size = $r.size; status = $status; note = $note }
  }

  $c = Get-PSDrive C
  $result = [PSCustomObject]@{ ok = $true; items = $results; moved = $movedTotal; freeAfter = $c.Free; total = $c.Used + $c.Free }
  [Console]::Out.WriteLine(($result | ConvertTo-Json -Depth 4 -Compress))
} catch {
  $err = [PSCustomObject]@{ ok = $false; error = 'MOVE_FAILED'; detail = $_.Exception.Message }
  [Console]::Out.WriteLine(($err | ConvertTo-Json -Compress))
}
