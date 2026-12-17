# -----------------------------------------------------------------------------
# build.ps1 : assemble les pages du site a partir de layout.html + pages/*.html
# Usage (depuis le dossier du projet) :  powershell -ExecutionPolicy Bypass -File _build\build.ps1
# Les fichiers generes (index.html, profil.html, ...) sont ecrits a la racine.
# -----------------------------------------------------------------------------
$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = Split-Path -Parent $here
$utf8 = New-Object System.Text.UTF8Encoding $false

$layout = [IO.File]::ReadAllText((Join-Path $here "layout.html"), $utf8)
$pages = [IO.File]::ReadAllText((Join-Path $here "pages.json"), $utf8) | ConvertFrom-Json
$navKeys = @("profil", "competences", "e5", "e6", "veille", "certifications")
$order = @($pages | Where-Object { $_.pager })

foreach ($p in $pages) {
  $bodyPath = Join-Path $here ("pages\" + $p.file + ".html")
  $body = [IO.File]::ReadAllText($bodyPath, $utf8).TrimEnd()

  # Pagination precedent / suivant
  $pager = ""
  if ($p.pager) {
    $i = [Array]::IndexOf(($order | ForEach-Object { $_.file }), $p.file)
    $prev = if ($i -gt 0) { $order[$i - 1] } else { $null }
    $next = if ($i -lt $order.Count - 1) { $order[$i + 1] } else { $null }
    $pager = "    <nav class=""pager container"" aria-label=""Pages voisines"">`n"
    if ($prev) { $pager += "      <a class=""pager__link pager__link--prev"" href=""/$($prev.file)""><span class=""pager__dir"">&larr; Pr&eacute;c&eacute;dent</span><span class=""pager__label"">$($prev.label)</span></a>`n" }
    else { $pager += "      <a class=""pager__link pager__link--prev"" href=""/""><span class=""pager__dir"">&larr; Pr&eacute;c&eacute;dent</span><span class=""pager__label"">Accueil</span></a>`n" }
    if ($next) { $pager += "      <a class=""pager__link pager__link--next"" href=""/$($next.file)""><span class=""pager__dir"">Suivant &rarr;</span><span class=""pager__label"">$($next.label)</span></a>`n" }
    else { $pager += "      <a class=""pager__link pager__link--next"" href=""/""><span class=""pager__dir"">Suivant &rarr;</span><span class=""pager__label"">Retour &agrave; l'accueil</span></a>`n" }
    $pager += "    </nav>"
  }

  $out = $layout
  $out = $out.Replace("{{TITLE}}", $p.title)
  $out = $out.Replace("{{DESC}}", $p.desc)
  $out = $out.Replace("{{ROBOTS}}", $(if ($p.robots) { $p.robots } else { "index, follow" }))
  $out = $out.Replace("{{PAGE}}", $(if ($p.nav) { $p.nav } else { $p.file }))
  $out = $out.Replace("{{CWD}}", $p.cwd)
  $out = $out.Replace("{{BODY}}", $body)
  $out = $out.Replace("{{PAGER}}", $pager)
  foreach ($k in $navKeys) {
    $out = $out.Replace("{{CUR:$k}}", $(if ($p.nav -eq $k) { ' aria-current="page"' } else { "" }))
  }
  if ($out -match "\{\{[A-Z:a-z]+\}\}") { throw "Marqueur non remplace dans $($p.file) : $($Matches[0])" }

  $dest = Join-Path $root ($p.file + ".html")
  [IO.File]::WriteAllText($dest, ($out -replace "`r`n", "`n"), $utf8)
  Write-Output ("OK  " + $p.file + ".html")
}
