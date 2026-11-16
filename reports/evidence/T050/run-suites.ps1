$ErrorActionPreference = 'Stop'
$taskRoot = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$suiteOutput = Join-Path $env:LOCALAPPDATA 'Temp/lakhey-t050-regressions'
$suiteResults = @()
Push-Location $taskRoot
try {
  $env:UI_TEST_EVIDENCE_DIR = Join-Path $suiteOutput 'ui'
  $env:MOVEMENT_EVIDENCE_DIR = Join-Path $suiteOutput 'movement'
  $env:OBSTACLE_EVIDENCE_DIR = Join-Path $suiteOutput 'obstacles'
  $env:SETTINGS_EVIDENCE_DIR = Join-Path $suiteOutput 'settings'
  $env:SENSORY_EVIDENCE_DIR = Join-Path $suiteOutput 'sensory'
  $env:BLESSINGS_EVIDENCE_DIR = Join-Path $suiteOutput 'blessings'
  $env:RACE_EVIDENCE_DIR = Join-Path $suiteOutput 'race'
  $env:ESCAPE_RACE_EVIDENCE_DIR = Join-Path $suiteOutput 'escape'
  foreach ($suiteName in @('ui','movement','obstacles','settings','sensory','blessings','race','escape')) {
    $env:UI_TEST_URL = if ($suiteName -in @('race','escape')) { 'http://127.0.0.1:4192' } else { 'http://127.0.0.1:4191' }
    & npm run "test:$suiteName" *> (Join-Path $PSScriptRoot "test-$suiteName.log")
    $suiteExit = $LASTEXITCODE
    $suiteResults += @{ suite = $suiteName; exitCode = $suiteExit; origin = $env:UI_TEST_URL }
    $suiteResults | ConvertTo-Json | Set-Content (Join-Path $PSScriptRoot 'suite-exits.json')
    Write-Output "$suiteName exit $suiteExit"
  }
  $env:UI_TEST_URL = 'http://127.0.0.1:4191'
  Push-Location $PSScriptRoot
  try {
    & node ../../../scripts/test-polish.mjs *> test-polish.log
    $suiteResults += @{ suite = 'polish'; exitCode = $LASTEXITCODE; origin = $env:UI_TEST_URL }
  } finally { Pop-Location }
  $suiteResults | ConvertTo-Json | Set-Content (Join-Path $PSScriptRoot 'suite-exits.json')
  Write-Output ($suiteResults | ConvertTo-Json)
} finally { Pop-Location }
