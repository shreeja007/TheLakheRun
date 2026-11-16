$ErrorActionPreference = 'Stop'
$taskRoot = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$env:UI_TEST_URL = 'http://127.0.0.1:4191'
$suiteResults = @()
Push-Location $PSScriptRoot
try {
  foreach ($entry in @(@('HUD','hud'), @('UI_TEST','ui'), @('MOVEMENT','movement'), @('OBSTACLE','obstacles'), @('SETTINGS','settings'), @('SENSORY','sensory'), @('BLESSINGS','blessings'), @('RACE','race'), @('ESCAPE_RACE','escape'))) {
    Set-Item -Path "Env:$($entry[0])_EVIDENCE_DIR" -Value (Join-Path $PSScriptRoot "verification/$($entry[1])")
  }
  foreach ($suiteName in @('first-minute','hud','ui','movement','obstacles','settings','sensory','blessings','race','escape')) {
    & npm --prefix $taskRoot run "test:$suiteName" *> (Join-Path $PSScriptRoot "test-$suiteName.log")
    $suiteResults += @{ suite = $suiteName; exitCode = $LASTEXITCODE; origin = $env:UI_TEST_URL }
    $suiteResults | ConvertTo-Json | Set-Content (Join-Path $PSScriptRoot 'suite-exits.json')
    Write-Output "$suiteName exit $LASTEXITCODE"
  }
  & node ../../../scripts/test-polish.mjs *> test-polish.log
  $suiteResults += @{ suite = 'polish'; exitCode = $LASTEXITCODE; origin = $env:UI_TEST_URL }
  $suiteResults | ConvertTo-Json | Set-Content (Join-Path $PSScriptRoot 'suite-exits.json')
  Write-Output "polish exit $LASTEXITCODE"
} finally { Pop-Location }
