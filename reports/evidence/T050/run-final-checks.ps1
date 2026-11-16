$ErrorActionPreference = 'Stop'
$taskRoot = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
Push-Location $taskRoot
try {
  $env:UI_TEST_URL = 'http://127.0.0.1:4191'
  $env:HUD_EVIDENCE_DIR = $PSScriptRoot
  & npm run test:hud *> (Join-Path $PSScriptRoot 'test-hud-final.log')
  $hudExit = $LASTEXITCODE
  Move-Item -LiteralPath (Join-Path $PSScriptRoot 'test-ui.log') -Destination (Join-Path $PSScriptRoot 'test-ui-initial-failure.log')
  $env:UI_TEST_EVIDENCE_DIR = Join-Path $env:LOCALAPPDATA 'Temp/lakhey-t050-regressions/ui'
  & npm run test:ui *> (Join-Path $PSScriptRoot 'test-ui.log')
  $uiExit = $LASTEXITCODE
  @(@{ suite = 'hud'; exitCode = $hudExit }, @{ suite = 'ui'; exitCode = $uiExit }) |
    ConvertTo-Json | Set-Content (Join-Path $PSScriptRoot 'final-check-exits.json')
  Write-Output "HUD exit $hudExit; UI rerun exit $uiExit"
} finally { Pop-Location }
