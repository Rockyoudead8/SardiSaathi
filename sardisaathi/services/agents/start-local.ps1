# Run in a normal PowerShell terminal. Existing environment variables take precedence.
# Never echo credentials or add them to this file.
$ErrorActionPreference = 'Stop'
$workerDirectory = Split-Path -Parent $MyInvocation.MyCommand.Path
$defaultEnvFile = Join-Path $workerDirectory '..\..\apps\web\.env.local'
$required = @('LIVEKIT_URL', 'LIVEKIT_API_KEY', 'LIVEKIT_API_SECRET', 'GNANI_API_KEY')

if (Test-Path $defaultEnvFile -PathType Leaf) {
  foreach ($line in Get-Content $defaultEnvFile) {
    if ($line -notmatch '^\s*(LIVEKIT_URL|LIVEKIT_API_KEY|LIVEKIT_API_SECRET|GNANI_API_KEY|GEMINI_API_KEY|VOICE_GEMINI_MODEL)\s*=') { continue }
    $pair = $line -split '=', 2
    $name = $pair[0].Trim()
    $value = $pair[1].Trim()
    if ($value.Length -ge 2 -and
        (($value.StartsWith('"') -and $value.EndsWith('"')) -or
        ($value.StartsWith("'") -and $value.EndsWith("'")))) {
      $value = $value.Substring(1, $value.Length - 2)
    }
    if ([string]::IsNullOrWhiteSpace((Get-Item "Env:$name" -ErrorAction SilentlyContinue).Value)) {
      [Environment]::SetEnvironmentVariable($name, $value, 'Process')
    }
  }
}

if ($env:VOICE_GEMINI_MODEL -and !$env:GEMINI_API_KEY) { throw 'Set GEMINI_API_KEY for Gemini reasoning.' }
if ($required.Where({ $_ -ne 'GNANI_API_KEY' -and [string]::IsNullOrWhiteSpace((Get-Item "Env:$_" -ErrorAction SilentlyContinue).Value) }).Count) {
  throw 'Configure the LiveKit environment variables before starting the worker.'
}
if ([string]::IsNullOrWhiteSpace($env:GNANI_API_KEY)) {
  $secure = $null
  try {
    $secure = Read-Host 'Gnani API key (input hidden)' -AsSecureString
    $env:GNANI_API_KEY = [System.Net.NetworkCredential]::new('', $secure).Password
  } finally {
    if ($null -ne $secure) { $secure.Dispose() }
  }
}
if ([string]::IsNullOrWhiteSpace($env:GNANI_API_KEY)) { throw 'A Gnani API key is required for live voice.' }

$python = Join-Path $workerDirectory '.venv\Scripts\python.exe'
if (-not (Test-Path $python -PathType Leaf)) {
  throw 'Create .venv and install requirements-live.txt first, as described in docs/ai-agents.md.'
}
Push-Location $workerDirectory
try {
  & $python live_voice.py dev
} finally {
  Pop-Location
}
