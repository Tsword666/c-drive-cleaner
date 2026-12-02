# clean.ps1 - Safe-junk clean for DISK HUD. Outputs ONE line of JSON only.
# Deletes ONLY the 5 safe categories from Cleaner.ps1 v1.9 + Recycle Bin.
# Never deletes user files, chat records, documents, downloads, system files.
# The UI must show the candidate list with sizes and get user confirmation
# BEFORE calling this script.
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
  $items = @(
    [PSCustomObject]@{ key = 'temp'; name = 'Temp'; path = $env:TEMP },
    [PSCustomObject]@{ key = 'winTemp'; name = 'Windows Temp'; path = 'C:\Windows\Temp' },
    [PSCustomObject]@{ key = 'update'; name = 'Update residue'; path = 'C:\Windows\SoftwareDistribution\Download' },
    [PSCustomObject]@{ key = 'chrome'; name = 'Chrome cache'; path = "$env:LOCALAPPDATA\Google\Chrome\User Data\Default\Cache" },
    [PSCustomObject]@{ key = 'edge'; name = 'Edge cache'; path = "$env:LOCALAPPDATA\Microsoft\Edge\User Data\Default\Cache" }
  )
  $results = @()
  $freedTotal = 0
  foreach ($it in $items) {
    $sz = 0
    if (Test-Path $it.path) { $sz = Get-FolderSize $it.path }
    $done = $false
    if ($sz -gt 0) {
      try {
        Remove-Item -Path $it.path -Recurse -Force -ErrorAction SilentlyContinue
        New-Item -Path $it.path -ItemType Directory -Force | Out-Null
        $done = $true
      } catch { $done = $false }
    } else { $done = $true }
    if ($done) { $freedTotal = $freedTotal + $sz }
    $results += [PSCustomObject]@{ key = $it.key; name = $it.name; size = $sz; cleaned = $done }
  }

  # Empty Recycle Bin (same method as Cleaner.ps1)
  $rbCleaned = $false
  try {
    $shell = New-Object -ComObject Shell.Application
    $shell.Namespace(10).Items() | ForEach-Object { Remove-Item $_.Path -Recurse -Force -ErrorAction SilentlyContinue }
    $rbCleaned = $true
  } catch { $rbCleaned = $false }

  $c = Get-PSDrive C
  $result = [PSCustomObject]@{
    ok = $true
    items = $results
    freed = $freedTotal
    recycleBinCleaned = $rbCleaned
    freeAfter = $c.Free
    total = $c.Used + $c.Free
  }
  [Console]::Out.WriteLine(($result | ConvertTo-Json -Depth 4 -Compress))
} catch {
  $err = [PSCustomObject]@{ ok = $false; error = 'CLEAN_FAILED'; detail = $_.Exception.Message }
  [Console]::Out.WriteLine(($err | ConvertTo-Json -Compress))
}
