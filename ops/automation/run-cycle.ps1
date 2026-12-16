# Chạy 1 skill không cần người. Dùng: powershell -File run-cycle.ps1 -Skill daily-cycle
param([Parameter(Mandatory)][ValidateSet('daily-cycle','community','weekly-retro')][string]$Skill)
$root = Resolve-Path "$PSScriptRoot\..\.."
Set-Location $root
if (Test-Path "ops\PAUSE") { exit 0 }
if (-not (Test-Path "ops\READY")) { Write-Output "Chua co ops\READY - chua nghiem thu Giai doan 0-1."; exit 1 }
New-Item -ItemType Directory -Force "logs" | Out-Null
$log = "logs\$Skill-$(Get-Date -Format yyyyMMdd-HHmm).log"
claude -p "/$Skill" --settings "ops\automation\unattended.settings.json" --permission-mode dontAsk --output-format json *>> $log
$code = $LASTEXITCODE
if ($code -ne 0) {
  "Phien $Skill loi (exit $code). Xem $log" | Set-Content "ops\queue\$(Get-Date -Format yyyyMMdd-HHmm)-loi-$Skill.md" -Encoding UTF8
}
exit $code
