# Startet die echte Game.exe stumm (chromium-args), prueft nach einigen Sekunden Prozess und Fenstertitel und beendet sie wieder (kein Bildschirmfoto).
param([string]$Dir, [string]$Out)
$pkgF = Join-Path $Dir 'package.json'
$orig = Get-Content $pkgF -Raw
$pkg = $orig | ConvertFrom-Json
$pkg | Add-Member -NotePropertyName 'chromium-args' -NotePropertyValue '--mute-audio' -Force
[System.IO.File]::WriteAllText($pkgF, ($pkg | ConvertTo-Json -Depth 5))
try {
  $p = Start-Process -FilePath (Join-Path $Dir 'Game.exe') -WorkingDirectory $Dir -PassThru
  Start-Sleep -Seconds 12
  $p.Refresh()
  "Prozess laeuft: $(-not $p.HasExited)  Fenster: $($p.MainWindowTitle)"
} finally {
  Get-Process -Name Game -ErrorAction SilentlyContinue | Stop-Process -Force
  [System.IO.File]::WriteAllText($pkgF, $orig)
}
