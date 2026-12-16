# Đăng ký lịch trên Windows. Chỉ chạy sau khi đã nghiệm thu (tạo ops\READY).
$root = (Resolve-Path "$PSScriptRoot\..\..").Path
New-Item -ItemType Directory -Force "$root\logs" | Out-Null
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -WakeToRun -ExecutionTimeLimit (New-TimeSpan -Hours 1) -MultipleInstances IgnoreNew
function Add-Job($name, $exe, $arg, $trigger) {
  $action = New-ScheduledTaskAction -Execute $exe -Argument $arg -WorkingDirectory $root
  Register-ScheduledTask -TaskName "Nhacualand-$name" -Action $action -Trigger $trigger -Settings $settings -Force | Out-Null
}
$run = "-NoProfile -ExecutionPolicy Bypass -File `"$root\ops\automation\run-cycle.ps1`" -Skill"
Add-Job "daily"   "powershell.exe" "$run daily-cycle"  (New-ScheduledTaskTrigger -Daily -At 06:30)
foreach ($t in '09:00','13:00','17:00','21:00') { Add-Job "community-$($t.Replace(':',''))" "powershell.exe" "$run community" (New-ScheduledTaskTrigger -Daily -At $t) }
Add-Job "retro"   "powershell.exe" "$run weekly-retro" (New-ScheduledTaskTrigger -Weekly -DaysOfWeek Sunday -At 20:00)
# Đăng bài: chỉ chạy Node, không tốn lượt AI
foreach ($t in '08:30','19:45') { Add-Job "publish-$($t.Replace(':',''))" "cmd.exe" "/c npm run publish:approved >> logs\publish.log 2>&1" (New-ScheduledTaskTrigger -Daily -At $t) }
Get-ScheduledTask -TaskName "Nhacualand-*" | Select-Object TaskName, State
