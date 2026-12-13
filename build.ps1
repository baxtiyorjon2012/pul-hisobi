# Pul hisobi — bitta faylli (standalone) versiyani yig'adi.
# Natija: dist/index.html — tashqi fayl va CDN talab qilmaydi.

$root = $PSScriptRoot
$dist = Join-Path $root 'dist'
if (-not (Test-Path $dist)) { New-Item -ItemType Directory -Path $dist -Force | Out-Null }

$read = { param($name) [IO.File]::ReadAllText((Join-Path $root $name), [Text.Encoding]::UTF8) }
$html = & $read 'index.html'
$css  = & $read 'style.css'
$cfg  = & $read 'config.js'
$app  = & $read 'app.js'

$chartPath = Join-Path $env:TEMP 'chart.umd.min.js'
if (-not (Test-Path $chartPath)) {
  Write-Host 'Chart.js yuklanmoqda…'
  $chartRes = Invoke-WebRequest -Uri 'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js' -TimeoutSec 60
  [IO.File]::WriteAllText($chartPath, $chartRes.Content, [Text.Encoding]::UTF8)
}
$chart = [IO.File]::ReadAllText($chartPath, [Text.Encoding]::UTF8)

function Inline-Script([string]$code) {
  return [regex]::Replace($code, '</script', '<\\/script', 'IgnoreCase')
}

$html = $html.Replace('<link rel="stylesheet" href="style.css" />', "`n  <style>`n$css`n  </style>")
$html = $html.Replace('<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js"></script>', "<script>`n" + (Inline-Script $chart) + "`n</script>")
$html = $html.Replace('<script src="config.js"></script>', "<script>`n" + (Inline-Script $cfg) + "`n</script>")
$html = $html.Replace('<script src="app.js"></script>', "<script>`n" + (Inline-Script $app) + "`n</script>")

$out = Join-Path $dist 'index.html'
$utf8NoBom = New-Object Text.UTF8Encoding($false)
[IO.File]::WriteAllText($out, $html, $utf8NoBom)

# GitHub Pages uchun nusxa: docs/index.html (sayt ildizida ochiladi)
$docs = Join-Path $root 'docs'
if (-not (Test-Path $docs)) { New-Item -ItemType Directory -Path $docs -Force | Out-Null }
[IO.File]::WriteAllText((Join-Path $docs 'index.html'), $html, $utf8NoBom)

Write-Host ("Tayyor: {0} ({1:N1} KB)" -f $out, ((Get-Item $out).Length / 1KB))
