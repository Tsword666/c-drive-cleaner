# scan.ps1 - Real disk scan for DISK HUD. Outputs ONE line of JSON only.
# Safety: read-only. Never deletes, never moves, never writes to C:.
# ASCII-only script (no Chinese literals) so it runs cleanly under
# Windows PowerShell 5.1 regardless of file encoding.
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

function Get-SoftwareLabel {
  param($leaf)
  $s = $leaf.ToLower()
  if ($s -like '*netease*' -or $s -like '*mumu*') { return 'MuMu' }
  if ($s -like '*office*') { return 'Office' }
  if ($s -like '*tencent*') { return 'Tencent' }
  if ($s -like '*windows kits*') { return 'WinKits' }
  if ($s -like '*steam*') { return 'Steam' }
  if ($s -like '*adobe*') { return 'Adobe' }
  if ($s -like '*google*' -or $s -like '*chrome*') { return 'Google' }
  if ($s -like '*microsoft*') { return 'Microsoft' }
  return 'Software'
}

try {
  $c = Get-PSDrive C
  $total = $c.Used + $c.Free
  $used = $c.Used
  $free = $c.Free
  $hasD = Test-Path 'D:\'
  $dFree = 0
  if ($hasD) { $dFree = (Get-PSDrive D).Free }

  # Admin check (clean/move may need it)
  $id = [Security.Principal.WindowsIdentity]::GetCurrent()
  $pr = New-Object Security.Principal.WindowsPrincipal($id)
  $isAdmin = $pr.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

  # Top-level folders on C: over 100 MB, top 10
  $rows = @()
  $top = Get-ChildItem -Path 'C:\' -Directory -ErrorAction SilentlyContinue
  foreach ($d in $top) {
    $s = Get-FolderSize $d.FullName
    if ($s -gt 100MB) { $rows += [PSCustomObject]@{ size = $s; path = $d.FullName } }
  }
  $homeDir = $env:USERPROFILE
  $extra = @("$homeDir\Documents\WeChat Files", "$homeDir\Downloads", "$homeDir\Desktop")
  foreach ($p in $extra) {
    if (Test-Path $p) {
      $s = Get-FolderSize $p
      if ($s -gt 100MB) {
        $dup = $false
        foreach ($r in $rows) { if ($r.path -eq $p) { $dup = $true } }
        if (-not $dup) { $rows += [PSCustomObject]@{ size = $s; path = $p } }
      }
    }
  }
  $rows = @($rows | Sort-Object size -Descending | Select-Object -First 10)

  # Program Files drill-down: subfolders over 500 MB, top 8
  $pfRows = @()
  foreach ($pf in @('C:\Program Files', 'C:\Program Files (x86)')) {
    if (Test-Path $pf) {
      $subs = Get-ChildItem -Path $pf -Directory -ErrorAction SilentlyContinue
      foreach ($sub in $subs) {
        $sz = Get-FolderSize $sub.FullName
        if ($sz -gt 500MB) {
          $pfRows += [PSCustomObject]@{ size = $sz; path = $sub.FullName; label = (Get-SoftwareLabel $sub.Name) }
        }
      }
    }
  }
  $pfRows = @($pfRows | Sort-Object size -Descending | Select-Object -First 8)

  # Move candidates: WeChat Files / Downloads / Desktop (data folders only, never software)
  $moveCandidates = @()
  $names = @(
    [PSCustomObject]@{ key = 'wechat'; name = 'WeChat Files'; path = "$homeDir\Documents\WeChat Files" },
    [PSCustomObject]@{ key = 'downloads'; name = 'Downloads'; path = "$homeDir\Downloads" },
    [PSCustomObject]@{ key = 'desktop'; name = 'Desktop'; path = "$homeDir\Desktop" }
  )
  foreach ($n in $names) {
    $sz = 0
    if (Test-Path $n.path) { $sz = Get-FolderSize $n.path }
    $moveCandidates += [PSCustomObject]@{ key = $n.key; name = $n.name; path = $n.path; size = $sz; eligible = ($sz -gt 100MB) }
  }

  # Clean candidates: safe junk only (same 5 categories as Cleaner.ps1 v1.9)
  $cleanCandidates = @()
  $items = @(
    [PSCustomObject]@{ key = 'temp'; name = 'Temp'; path = $env:TEMP },
    [PSCustomObject]@{ key = 'winTemp'; name = 'Windows Temp'; path = 'C:\Windows\Temp' },
    [PSCustomObject]@{ key = 'update'; name = 'Update residue'; path = 'C:\Windows\SoftwareDistribution\Download' },
    [PSCustomObject]@{ key = 'chrome'; name = 'Chrome cache'; path = "$env:LOCALAPPDATA\Google\Chrome\User Data\Default\Cache" },
    [PSCustomObject]@{ key = 'edge'; name = 'Edge cache'; path = "$env:LOCALAPPDATA\Microsoft\Edge\User Data\Default\Cache" }
  )
  foreach ($it in $items) {
    $sz = 0
    if (Test-Path $it.path) { $sz = Get-FolderSize $it.path }
    $cleanCandidates += [PSCustomObject]@{ key = $it.key; name = $it.name; path = $it.path; size = $sz }
  }

  # Recycle Bin: count + total size + top 20 items by size (list before emptying)
  $rbItems = @()
  $rbTotal = 0
  try {
    $shellRb = New-Object -ComObject Shell.Application
    $rbList = $shellRb.Namespace(10).Items()
    foreach ($rb in $rbList) {
      $rbItems += [PSCustomObject]@{ name = $rb.Name; size = $rb.Size; path = $rb.Path }
      $rbTotal = $rbTotal + $rb.Size
    }
  } catch { }
  $rbItems = @($rbItems | Sort-Object size -Descending | Select-Object -First 20)

  $result = [PSCustomObject]@{
    ok = $true
    total = $total; used = $used; free = $free
    hasD = $hasD; dFree = $dFree; isAdmin = $isAdmin
    folders = $rows
    programFiles = $pfRows
    moveCandidates = $moveCandidates
    cleanCandidates = $cleanCandidates
    recycleBin = [PSCustomObject]@{ count = $rbItems.Count; total = $rbTotal; items = $rbItems }
  }
  [Console]::Out.WriteLine(($result | ConvertTo-Json -Depth 4 -Compress))
} catch {
  $err = [PSCustomObject]@{ ok = $false; error = 'SCAN_FAILED'; detail = $_.Exception.Message }
  [Console]::Out.WriteLine(($err | ConvertTo-Json -Compress))
}
