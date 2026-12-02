# 积微 生产模式冒烟脚本（Windows PowerShell 5.1 兼容）
#
# 用法：
#   powershell -ExecutionPolicy Bypass -File scripts\smoke.ps1
#   powershell -ExecutionPolicy Bypass -File scripts\smoke.ps1 -KeepRunning   # 跑完不停服务
#
# 覆盖：健康检查 / 首页 / 词典搜索与 LIKE 转义 / 请求体上限 / 词表导入上限 /
#       习惯 CRUD 与提醒校验 / 跑步保存与删除 / 试卷防泄露 / 404 兜底
# 退出码 = 失败项数（0 = 全部通过）

param(
  [int]$Port = 3000,
  [string]$BaseUrl,
  [switch]$KeepRunning
)

$ErrorActionPreference = 'Continue'
if (-not $BaseUrl) { $BaseUrl = "http://localhost:$Port" }
$root = Split-Path -Parent $PSScriptRoot
# Windows PowerShell 5.1 里 `curl` 是 Invoke-WebRequest 的别名，必须显式用 curl.exe；
# Linux/macOS 的 pwsh 上没有这个别名，二进制就叫 curl
$script:CurlExe = if (Get-Command 'curl.exe' -ErrorAction SilentlyContinue) { 'curl.exe' } else { 'curl' }
# Linux 上没有 $env:TEMP，用 .NET 的临时目录（Windows / Linux 都可用）
$script:TmpDir = [System.IO.Path]::GetTempPath()
$outFile = Join-Path $script:TmpDir 'jiwei-smoke-out.txt'
$results = New-Object System.Collections.ArrayList
$createdHabitIds = New-Object System.Collections.ArrayList
$createdRunIds = New-Object System.Collections.ArrayList

function Invoke-Curl {
  param([string[]]$CurlArgs)
  if (Test-Path $outFile) { Remove-Item $outFile -Force -ErrorAction SilentlyContinue }
  $code = & $script:CurlExe -s -o $outFile -w '%{http_code}' @CurlArgs
  $body = ''
  if (Test-Path $outFile) {
    # 必须显式按 UTF-8 读：PS 5.1 的 Get-Content 默认按系统 ANSI(GBK) 解码，
    # 服务端返回的中文会变乱码，导致后面 `Contains('中文')` 的断言假失败。
    $body = [string](Get-Content -LiteralPath $outFile -Raw -Encoding UTF8)
    if ($null -eq $body) { $body = '' }
  }
  return [pscustomobject]@{ Code = [string]$code; Body = $body.Trim() }
}

function Check {
  param(
    [string]$Name,
    [string[]]$CurlArgs,
    [string]$Expect = '200',
    [string]$Contains = '',
    [string]$NotContains = ''
  )
  $r = Invoke-Curl -CurlArgs $CurlArgs
  $ok = ($r.Code -eq $Expect)
  # 用 .Contains 而不是 -like：JSON 里的 [] % 都是 PowerShell 通配符元字符
  if ($ok -and $Contains -and (-not $r.Body.Contains($Contains))) { $ok = $false }
  if ($ok -and $NotContains -and $r.Body.Contains($NotContains)) { $ok = $false }
  $preview = $r.Body
  if ($preview.Length -gt 90) { $preview = $preview.Substring(0, 90) }
  [void]$results.Add([pscustomobject]@{
      Result = $(if ($ok) { 'PASS' } else { 'FAIL' })
      Name   = $Name
      Code   = $r.Code
      Expect = $Expect
      Detail = $preview
    })
  return $r
}

# 把请求体写进临时文件再交给 curl：
# PowerShell 5.1 直接把含 {} 的内联 JSON 作为原生命令参数传递时会被截断
function New-JsonArgs {
  param([string]$Json, [string]$FileName)
  $path = Join-Path $script:TmpDir $FileName
  [System.IO.File]::WriteAllText($path, $Json, (New-Object System.Text.UTF8Encoding($false)))
  return @('-H', 'Content-Type: application/json', '--data-binary', "@$path")
}

# ---------- 服务生命周期 ----------
$started = $null
$alreadyUp = $false
try {
  $probe = Invoke-Curl -CurlArgs @("$BaseUrl/api/healthz")
  if ($probe.Code -eq '200') { $alreadyUp = $true }
} catch { }
if (-not $alreadyUp) {
  Write-Host "启动生产服务 $BaseUrl ..." -ForegroundColor Cyan
  $log = Join-Path $script:TmpDir 'jiwei-smoke-server.log'
  Remove-Item $log, "$log.err" -ErrorAction SilentlyContinue
  $started = Start-Process -FilePath 'node' -ArgumentList 'dist/index.js' `
    -WorkingDirectory (Join-Path $root 'server') `
    -RedirectStandardOutput $log -RedirectStandardError "$log.err" -PassThru
  $ready = $false
  for ($i = 0; $i -lt 40; $i++) {
    $p = Invoke-Curl -CurlArgs @("$BaseUrl/api/healthz")
    if ($p.Code -eq '200') { $ready = $true; break }
    Start-Sleep -Milliseconds 700
  }
  if (-not $ready) {
    Write-Host '服务未就绪，冒烟终止' -ForegroundColor Red
    if (Test-Path "$log.err") { Get-Content "$log.err" -Tail 20 }
    if ($started) { Stop-Process -Id $started.Id -Force -ErrorAction SilentlyContinue }
    exit 99
  }
} else {
  Write-Host "复用已在运行的服务 $BaseUrl" -ForegroundColor Cyan
}

# ---------- 检查项 ----------
Check '健康检查可用' @("$BaseUrl/api/healthz") '200' '"ok":true'
Check '首页可访问' @("$BaseUrl/") '200' '<div id="root">'
Check '词典 LIKE % 不匹配全库' @('-G', "$BaseUrl/api/dict/search", '--data-urlencode', 'q=%') '200' '"results":[]'
Check '词典 LIKE _ 不匹配全库' @('-G', "$BaseUrl/api/dict/search", '--data-urlencode', 'q=_') '200' '"results":[]'
Check '词典正常搜索可用' @('-G', "$BaseUrl/api/dict/search", '--data-urlencode', 'q=a') '200' '"term"'
Check '试卷接口不下发答案' @("$BaseUrl/api/exams/cet4-paper-1") '200' '' '"answer"'
Check '不存在的跑步记录返回 404' @("$BaseUrl/api/runs/999999") '404' ''

# 请求体上限：非导入接口应被 256kb 拦住
$bigTerm = '{"term":"' + ('x' * 400000) + '"}'
$bigFile = Join-Path $script:TmpDir 'jiwei-big.json'
[System.IO.File]::WriteAllText($bigFile, $bigTerm, (New-Object System.Text.UTF8Encoding($false)))
Check '非导入接口限制请求体（413）' @('-X', 'POST', "$BaseUrl/api/dict/book", '-H', 'Content-Type: application/json', '--data-binary', "@$bigFile") '413' 'PAYLOAD_TOO_LARGE'

# 导入接口放宽：300KB 应走到业务校验而不是 413
$importBody = '{"format":"json","text":"not-valid-' + ('x' * 300000) + '"}'
$importFile = Join-Path $script:TmpDir 'jiwei-import.json'
[System.IO.File]::WriteAllText($importFile, $importBody, (New-Object System.Text.UTF8Encoding($false)))
Check '导入接口放宽到 >256kb' @('-X', 'POST', "$BaseUrl/api/dict/import", '-H', 'Content-Type: application/json', '--data-binary', "@$importFile") '400' '没有解析到有效词条'

# 提醒联动校验
$noTimeArgs = @('-X', 'POST', "$BaseUrl/api/habits") + (New-JsonArgs '{"name":"冒烟-可删","reminderEnabled":true}' 'jiwei-habit-bad.json')
Check '开启提醒未给时间被拒' $noTimeArgs '400' '提醒时间'

# 习惯创建 → 删除
$habitName = "冒烟-可删-$([int](Get-Date -UFormat %s))"
$habitJson = '{"name":"' + $habitName + '","reminderEnabled":true,"reminderTime":"09:00"}'
$habitArgs = @('-X', 'POST', "$BaseUrl/api/habits") + (New-JsonArgs $habitJson 'jiwei-habit.json')
$habit = Check '新建习惯成功' $habitArgs '201' '"habit"'
try {
  $habitJson = $habit.Body | ConvertFrom-Json
  if ($habitJson.habit.id) {
    [void]$createdHabitIds.Add($habitJson.habit.id)
    Check '删除习惯成功' @('-X', 'DELETE', "$BaseUrl/api/habits/$($habitJson.habit.id)") '200' '已删除'
  }
} catch {
  [void]$results.Add([pscustomobject]@{ Result = 'FAIL'; Name = '习惯 id 解析'; Code = '-'; Expect = '-'; Detail = $_.Exception.Message })
}

# 跑步保存 → 删除（注意 points[].t 是 ISO 字符串）
$runBody = '{"kind":"outdoor","planId":"free","startedAt":"2026-10-05T06:00:00.000Z","endedAt":"2026-10-05T06:30:00.000Z","durationSeconds":1800,"distanceMeters":5000,"calories":320,"habitId":null,"points":[{"lat":31.2,"lon":121.4,"t":"2026-10-05T06:00:00.000Z"}],"splits":[{"seq":1,"distanceMeters":1000,"durationSeconds":360}]}'
$runFile = Join-Path $script:TmpDir 'jiwei-run.json'
[System.IO.File]::WriteAllText($runFile, $runBody, (New-Object System.Text.UTF8Encoding($false)))
$run = Check '保存跑步成功（暂存重试所依赖的接口）' @('-X', 'POST', "$BaseUrl/api/runs", '-H', 'Content-Type: application/json', '--data-binary', "@$runFile") '201' '"run"'
try {
  $runJson = $run.Body | ConvertFrom-Json
  if ($runJson.run.id) {
    [void]$createdRunIds.Add($runJson.run.id)
    Check '删除跑步记录成功' @('-X', 'DELETE', "$BaseUrl/api/runs/$($runJson.run.id)") '200' ''
  }
} catch {
  [void]$results.Add([pscustomobject]@{ Result = 'FAIL'; Name = '跑步 id 解析'; Code = '-'; Expect = '-'; Detail = $_.Exception.Message })
}

# ---------- 清理与汇总 ----------
foreach ($id in $createdRunIds) { Invoke-Curl -CurlArgs @('-X', 'DELETE', "$BaseUrl/api/runs/$id") | Out-Null }
foreach ($id in $createdHabitIds) { Invoke-Curl -CurlArgs @('-X', 'DELETE', "$BaseUrl/api/habits/$id") | Out-Null }

Write-Host ''
Write-Host '===== 冒烟结果 =====' -ForegroundColor Cyan
$results | Format-Table -AutoSize | Out-String | Write-Host
$failed = @($results | Where-Object { $_.Result -eq 'FAIL' })
$passed = @($results | Where-Object { $_.Result -eq 'PASS' })
Write-Host ("通过 {0} / 失败 {1}" -f $passed.Count, $failed.Count) -ForegroundColor $(if ($failed.Count -eq 0) { 'Green' } else { 'Red' })

if ($started -and -not $KeepRunning) {
  Stop-Process -Id $started.Id -Force -ErrorAction SilentlyContinue
  Write-Host '已停止冒烟服务'
}
exit $failed.Count
