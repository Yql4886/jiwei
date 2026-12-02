# 安装 Android 构建工具链（Windows / 免管理员）
#
# 为什么需要：本机当前 java / gradle / ANDROID_HOME / Android Studio / adb 全部不存在，
# 而「打包成手机软件」的任何一条路线（Capacitor / Tauri / React Native）都依赖 JDK + Android SDK。
#
# 特点：
# - 全部落在用户目录（默认 %LOCALAPPDATA%\jiwei-toolchain），**不需要管理员权限**、不写注册表、不污染仓库
# - 幂等：已装好的部分自动跳过；-Reinstall 可强制重装
# - cmdline-tools 的下载地址从 Google 官方仓库索引动态解析，避免写死会过期的文件名
#
# 用法：
#   powershell -ExecutionPolicy Bypass -File scripts\install-android-toolchain.ps1
#   powershell -ExecutionPolicy Bypass -File scripts\install-android-toolchain.ps1 -ApiLevel 36 -BuildTools 36.0.0
#
# 装完后会在最后打印需要设置的环境变量（JAVA_HOME / ANDROID_HOME / PATH）。

param(
  [string]$Root = (Join-Path $env:LOCALAPPDATA 'jiwei-toolchain'),
  # Capacitor 8.5.3 的 Android 模板要求 compileSdk/targetSdk = 36（见 client/android/variables.gradle）
  [string]$ApiLevel = '36',
  [string]$BuildTools = '36.0.0',
  # AGP 8.13 + Gradle 8.14 接受 JDK 17；若将来模板要求 21，用 -JdkMajor 21 重跑即可
  [string]$JdkMajor = '17',
  [switch]$Reinstall
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

function Info($msg) { Write-Host "[toolchain] $msg" -ForegroundColor Cyan }
function Warn($msg) { Write-Host "[toolchain] $msg" -ForegroundColor Yellow }
function Die($msg) { Write-Host "[toolchain] 失败：$msg" -ForegroundColor Red; exit 1 }

# Windows PowerShell 5.1 里 `curl` 是 Invoke-WebRequest 的别名，必须用真实的 curl.exe
if (Get-Command 'curl.exe' -ErrorAction SilentlyContinue) { $curl = 'curl.exe' } else { $curl = 'curl' }

function Get-File($url, $dest, [switch]$Soft) {
  Info "下载 $url"
  $dir = Split-Path -Parent $dest
  if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
  # -sS：静默进度（避免后台日志被进度条刷屏），但保留错误输出
  & $curl -sS -L --fail --retry 2 --retry-delay 3 -o $dest $url
  if ($LASTEXITCODE -ne 0) {
    $msg = "下载失败（curl 退出码 $LASTEXITCODE）：$url"
    # -Soft 用于「多源降级」场景：抛异常交给调用方换下一个源，而不是直接终止整个脚本
    if ($Soft) { throw $msg }
    Die $msg
  }
  if (-not (Test-Path $dest)) {
    if ($Soft) { throw "下载后文件不存在：$dest" }
    Die "下载后文件不存在：$dest"
  }
  $size = [Math]::Round((Get-Item $dest).Length / 1MB, 1)
  Info "已下载 $size MB -> $dest"
}

function Expand-Zip($zip, $dest) {
  if (Test-Path $dest) { Remove-Item $dest -Recurse -Force }
  New-Item -ItemType Directory -Force -Path $dest | Out-Null
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  [System.IO.Compression.ZipFile]::ExtractToDirectory($zip, $dest)
}

# 运行原生程序并同时拿到「输出」与「退出码」。
# 注意：原生程序常把正常信息写到 stderr（最典型的是 `java -version`），
# 而 $ErrorActionPreference='Stop' 会把原生 stderr 当成终止错误 —— 这里临时放行。
function Run-Native {
  param([string]$Exe, [string[]]$Arguments = @(), [string[]]$InputLines)
  $prev = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    if ($InputLines) { $output = $InputLines | & $Exe @Arguments 2>&1 | Out-String }
    else { $output = & $Exe @Arguments 2>&1 | Out-String }
    $code = $LASTEXITCODE
  } finally {
    $ErrorActionPreference = $prev
  }
  return [pscustomobject]@{ Code = $code; Output = $output.Trim() }
}

function First-Line([string]$text) {
  if (-not $text) { return '' }
  return ($text -split "`r?`n")[0].Trim()
}

# ---------- 目录准备 ----------
New-Item -ItemType Directory -Force -Path $Root | Out-Null
$dl = Join-Path $Root 'dl'
New-Item -ItemType Directory -Force -Path $dl | Out-Null
Info "安装根目录：$Root"

# ---------- 1) JDK（多源自动降级：官方 API 在部分网络会被重置）----------
$jdkDir = Join-Path $Root "jdk-$JdkMajor"
$javaExe = Join-Path $jdkDir 'bin\java.exe'
if ((Test-Path $javaExe) -and -not $Reinstall) {
  Info "JDK 已存在，跳过：$jdkDir"
} else {
  $candidates = New-Object System.Collections.ArrayList

  # 1) 清华 TUNA 的 Adoptium 镜像：先从目录列表解析出真实的 zip 文件名（不写死版本号）
  try {
    $mirrorDir = "https://mirrors.tuna.tsinghua.edu.cn/Adoptium/$JdkMajor/jdk/x64/windows/"
    $listing = (Invoke-WebRequest $mirrorDir -UseBasicParsing -TimeoutSec 20).Content
    $pattern = "OpenJDK${JdkMajor}U-jdk_x64_windows_hotspot_[0-9._]+\.zip"
    $names = [regex]::Matches($listing, $pattern) | ForEach-Object { $_.Value } | Select-Object -Unique
    foreach ($n in $names) { [void]$candidates.Add("$mirrorDir$n") }
    if ($names) { Info "清华镜像解析到 $($names.Count) 个 JDK 包" }
  } catch {
    Warn "清华镜像目录读取失败：$($_.Exception.Message)"
  }

  # 2) 华为云 OpenJDK（Oracle 构建）
  [void]$candidates.Add('https://mirrors.huaweicloud.com/openjdk/17.0.2/openjdk-17.0.2_windows-x64_bin.zip')

  # 3) 官方 Adoptium API：国内常被重置，放最后兜底
  [void]$candidates.Add('https://api.adoptium.net/v3/binary/latest/17/ga/windows/x64/jdk/hotspot/normal/eclipse')

  if (-not $candidates.Count) { Die '没有可用的 JDK 下载源' }

  $jdkZip = Join-Path $dl "jdk$JdkMajor.zip"
  $got = $false
  foreach ($url in $candidates) {
    try {
      Get-File $url $jdkZip -Soft
      $mb = (Get-Item $jdkZip).Length / 1MB
      # 真包 150MB+；小于 50MB 视为错误响应/被截断
      if ($mb -lt 50) { Warn "该源只拿到 $([Math]::Round($mb,1)) MB，判为无效，换下一个源"; continue }
      Info "JDK 包获取成功：$([Math]::Round($mb,1)) MB（源：$url）"
      $got = $true
      break
    } catch {
      Warn "该源失败：$($_.Exception.Message)"
    }
  }
  if (-not $got) { Die "所有 JDK 源都失败。可手动下载 JDK 17 (Windows x64 zip) 后放到 $jdkZip 再重跑本脚本" }

  $tmp = Join-Path $Root 'jdk-tmp'
  Expand-Zip $jdkZip $tmp
  $inner = Get-ChildItem $tmp -Directory | Select-Object -First 1
  if (-not $inner) { Die 'JDK 解压后找不到目录' }
  if (Test-Path $jdkDir) { Remove-Item $jdkDir -Recurse -Force }
  Move-Item $inner.FullName $jdkDir
  Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
  Remove-Item $jdkZip -Force -ErrorAction SilentlyContinue
  if (-not (Test-Path $javaExe)) { Die 'JDK 安装后找不到 bin\java.exe' }
}
$env:JAVA_HOME = $jdkDir
$javaVersion = Run-Native $javaExe @('-version')
if ($javaVersion.Code -ne 0) { Die "JDK 不可用：`n$($javaVersion.Output)" }
Info ("JDK: " + (First-Line $javaVersion.Output))

# ---------- 2) Android cmdline-tools ----------
$sdk = Join-Path $Root 'android-sdk'
$cmdlineLatest = Join-Path $sdk 'cmdline-tools\latest'
$sdkManager = Join-Path $cmdlineLatest 'bin\sdkmanager.bat'
if ((Test-Path $sdkManager) -and -not $Reinstall) {
  Info "cmdline-tools 已存在，跳过：$cmdlineLatest"
} else {
  # 从 Google 官方仓库索引动态解析当前可用的 cmdline-tools 文件名（不写死会过期的版本号）
  $indexXml = Join-Path $dl 'repository2-3.xml'
  Get-File 'https://dl.google.com/android/repository/repository2-3.xml' $indexXml
  $xml = Get-Content $indexXml -Raw
  $names = [regex]::Matches($xml, 'commandlinetools-win-\d+_latest\.zip') | ForEach-Object { $_.Value } | Select-Object -Unique
  if (-not $names) { Die "无法从官方索引解析 cmdline-tools 文件名" }
  $pick = $names |
    Sort-Object { [int]([regex]::Match($_, '(\d+)_latest').Groups[1].Value) } -Descending |
    Select-Object -First 1
  Info "官方索引解析到 $($names.Count) 个版本；选用最新的 $pick"
  $toolsZip = Join-Path $dl $pick
  Get-File "https://dl.google.com/android/repository/$pick" $toolsZip
  $tmp = Join-Path $Root 'cmdline-tmp'
  Expand-Zip $toolsZip $tmp
  # 新版 zip 解压出 cmdline-tools/，2020 年前后的老包解压出 tools/
  $src = Join-Path $tmp 'cmdline-tools'
  if (-not (Test-Path $src)) { $src = Join-Path $tmp 'tools' }
  if (-not (Test-Path $src)) { Die 'cmdline-tools 解压结构异常（既没有 cmdline-tools 也没有 tools 目录）' }
  if (Test-Path (Join-Path $sdk 'cmdline-tools')) { Remove-Item (Join-Path $sdk 'cmdline-tools') -Recurse -Force }
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $cmdlineLatest) | Out-Null
  Move-Item $src $cmdlineLatest
  Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
  Remove-Item $toolsZip -Force -ErrorAction SilentlyContinue
  if (-not (Test-Path $sdkManager)) { Die "cmdline-tools 安装后找不到 sdkmanager.bat" }
}

# ---------- 3) 接受许可 + 安装平台/构建工具 ----------
$env:ANDROID_HOME = $sdk
$env:ANDROID_SDK_ROOT = $sdk
Info '接受 SDK 许可（自动回复 y）'
$yes = ("y`r`n" * 40)
$lic = Run-Native $sdkManager @("--sdk_root=$sdk", '--licenses') @($yes)
if ($lic.Code -ne 0) { Warn "sdkmanager --licenses 退出码 $($lic.Code)（通常可继续）" }

$packages = @('platform-tools', "platforms;android-$ApiLevel", "build-tools;$BuildTools")
foreach ($pkg in $packages) {
  Info "安装组件 $pkg"
  # 关键坑：sdkmanager.bat 是批处理文件，而 cmd 把 `;` 当参数分隔符，
  # 于是 "platforms;android-36" 会被拆成 platforms 与 android-36 两个包名，
  # 报错形式是 "Package platforms not found. Package android-36 not found."，**且退出码仍是 0**。
  # 解决：把包名连引号一起传进去，让 cmd 看到单个参数。
  $r = Run-Native $sdkManager @("--sdk_root=$sdk", '--install', "`"$pkg`"") @($yes)
  if ($r.Code -ne 0) {
    Warn $r.Output
    Die "安装 $pkg 失败（sdkmanager 退出码 $($r.Code)）"
  }
  if ($r.Output -match 'not found') {
    Warn $r.Output
    Die "sdkmanager 不认这个包名：$pkg（注意 --sdk_root 与引号）"
  }
}

# ---------- 4) 验证 ----------
Info '已安装组件：'
$installed = Run-Native $sdkManager @("--sdk_root=$sdk", '--list_installed')
$installed.Output -split "`r?`n" | Where-Object { $_.Trim() } | ForEach-Object { "    $_" }

$adb = Join-Path $sdk 'platform-tools\adb.exe'
if (Test-Path $adb) {
  $adbVer = Run-Native $adb @('version')
  Info ("adb: " + (First-Line $adbVer.Output))
} else {
  Warn 'adb: 缺失'
}
Info ("platforms: " + ((Get-ChildItem (Join-Path $sdk 'platforms') -Directory -ErrorAction SilentlyContinue | ForEach-Object { $_.Name }) -join ', '))
Info ("build-tools: " + ((Get-ChildItem (Join-Path $sdk 'build-tools') -Directory -ErrorAction SilentlyContinue | ForEach-Object { $_.Name }) -join ', '))

Write-Host ''
Write-Host '===== 环境变量（当前会话/写入用户级都给出）=====' -ForegroundColor Green
Write-Host "JAVA_HOME    = $jdkDir"
Write-Host "ANDROID_HOME = $sdk"
Write-Host "PATH 追加     = $jdkDir\bin;$sdk\platform-tools;$sdk\cmdline-tools\latest\bin"
Write-Host ''
Write-Host '想永久写入用户级环境变量（不需要管理员）：' -ForegroundColor Green
Write-Host "  [Environment]::SetEnvironmentVariable('JAVA_HOME','$jdkDir','User')"
Write-Host "  [Environment]::SetEnvironmentVariable('ANDROID_HOME','$sdk','User')"
Write-Host "  [Environment]::SetEnvironmentVariable('ANDROID_SDK_ROOT','$sdk','User')"
Write-Host ''
Write-Host '本次会话立即可用：' -ForegroundColor Green
Write-Host "  `$env:JAVA_HOME='$jdkDir'; `$env:ANDROID_HOME='$sdk'; `$env:PATH=`"$jdkDir\bin;$sdk\platform-tools;$sdk\cmdline-tools\latest\bin;`$env:PATH`""
