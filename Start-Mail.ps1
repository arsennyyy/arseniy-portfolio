param([switch]$VerifyOnly, [switch]$WithPreview, [string]$SmtpSettingsFile = 'D:\+Vibe_site\backend\appsettings.json')
$ErrorActionPreference = 'Stop'
$variables = @{}
$googleConfig = Join-Path $PSScriptRoot '.env.mail'
if (-not (Test-Path -LiteralPath $googleConfig -PathType Leaf) -and -not $env:PORTFOLIO_GOOGLE_MAIL_URL) {
  if (-not (Test-Path -LiteralPath $SmtpSettingsFile -PathType Leaf)) {
    throw 'SMTP settings file is missing.'
  }
  $settings = (Get-Content -Raw -LiteralPath $SmtpSettingsFile | ConvertFrom-Json).SmtpSettings
  if (-not ($settings.Username -and $settings.Password -and $settings.Host)) {
    throw 'SMTP host, username or password was not found.'
  }
  $variables = @{
    PORTFOLIO_SMTP_USER = $settings.Username
    PORTFOLIO_SMTP_PASSWORD = ([string]$settings.Password) -replace '\s', ''
    PORTFOLIO_MAIL_TO = $settings.Username
    PORTFOLIO_SMTP_HOST = $settings.Host
    PORTFOLIO_SMTP_PORT = [string]$settings.Port
  }
}
$previous = @{}
Push-Location -LiteralPath $PSScriptRoot
try {
  foreach ($key in $variables.Keys) {
    $previous[$key] = [Environment]::GetEnvironmentVariable($key)
    [Environment]::SetEnvironmentVariable($key, $variables[$key])
  }
  $serverPath = Join-Path $PSScriptRoot 'scripts\contact-server.mjs'
  if ($VerifyOnly) {
    & node $serverPath --verify
  } elseif ($WithPreview) {
    & node .\scripts\local.mjs
  } else {
    & node $serverPath
  }
  exit $LASTEXITCODE
} finally {
  foreach ($key in $previous.Keys) { [Environment]::SetEnvironmentVariable($key, $previous[$key]) }
  Pop-Location
}
