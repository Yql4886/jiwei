# 一键出 Android APK（Windows / 用用户目录里的工具链，不需要 Android Studio）
#
# 前置：先跑过 scripts\install-android-toolchain.ps1（装 JDK + Android SDK）
#
# 本脚本解决本机网络下的两个真实坑（都已在注释里标出根因）：
# 1) services.gradle.org 的分发 zip 是 307 跳转，跳过去被重置 → 从国内镜像下 Gradle（版本按 wrapper 文件对齐）
# 2) JDK 自带的 cacerts 在这条链路上验证失败（PKIX path building failed）→ 用 JDK 支持的 WINDOWS-ROOT 信任库
#
# 用法：
#   powershell -ExecutionPolicy Bypass -File scripts\build-apk.ps1
#   powershell -ExecutionPolicy Bypass -File scripts\build-apk.ps1 -Release     # 出 release（需先配签名）
#   powershell -ExecutionPolicy Bypass -File scripts\build-apk.ps1 -AudioBase https://cdn.example.com/ielts-audio
#
# 雅思音频：安装包不再携带整册音频，所以必须知道 CDN 基址（否则装得上、听不了）。
# 取值优先级：-AudioBase > 环境变量 VITE_IELTS_AUDIO_BASE > client\.env > client\.env.app

param(
  [string]$Root = (Join-Path $env:LOCALAPPDATA 'jiwei-toolchain'),
  [switch]$Release,
  [switch]$SkipWebBuild,
  [string]$AudioBase = '',
  # 只在明确知道「这个包没有音频」时用：跳过基址校验，出一个只能靠导入 zip 的包
  [switch]$AllowMissingAudioBase
)

$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
function Info($m) { Write-Host "[apk] $m" -ForegroundColor Cyan }
function Die($m) { Write-Host "[apk] 失败：$m" -ForegroundColor Red; exit 1 }

# ---------- 工具链路径 ----------
# Capacitor 8 的 Android 模块把 Java 源级别设为 21，用 JDK 17 会报「无效的源发行版：21」，
# 所以这里自动挑工具链里**版本最高**的 jdk-*（有 jdk-21 就用 21，只有 17 会给出明确断言）。
$jdkDirs = Get-ChildItem $Root -Directory -Filter 'jdk-*' -ErrorAction SilentlyContinue |
  Sort-Object { [int]($_.Name -replace '^jdk-', '') } -Descending
if (-not $jdkDirs) { Die "没找到 JDK（$Root\jdk-*）。请先运行 scripts\install-android-toolchain.ps1 -JdkMajor 21" }
$jdkHome = $jdkDirs[0].FullName
$jdkMajor = [int]($jdkDirs[0].Name -replace '^jdk-', '')
if ($jdkMajor -lt 21) {
  Die "当前最高 JDK 是 $jdkMajor，但 Capacitor 8 需要 21。请运行：scripts\install-android-toolchain.ps1 -JdkMajor 21"
}

$sdk = Join-Path $Root 'android-sdk'
if (-not (Test-Path (Join-Path $jdkHome 'bin\java.exe'))) { Die "没找到 JDK：$jdkHome。请先运行 scripts\install-android-toolchain.ps1" }
$sdkManager = Join-Path $sdk 'cmdline-tools\latest\bin\sdkmanager.bat'
if (-not (Test-Path $sdkManager)) { Die "没找到 Android SDK：$sdk。请先运行 scripts\install-android-toolchain.ps1" }

$androidDir = Join-Path $repo 'client\android'
$wrapperProps = Join-Path $androidDir 'gradle\wrapper\gradle-wrapper.properties'
if (-not (Test-Path $wrapperProps)) {
  Die "没找到 Android 工程（$androidDir）。请在 client 目录执行：npx cap add android"
}

# ---------- Gradle：版本与 wrapper 对齐，从国内镜像下载 ----------
$props = Get-Content $wrapperProps -Raw
$m = [regex]::Match($props, 'gradle-(\d+\.\d+(?:\.\d+)?)-(?:all|bin)\.zip')
if (-not $m.Success) { Die "无法从 gradle-wrapper.properties 解析 Gradle 版本" }
$gradleVersion = $m.Groups[1].Value
$gradleDir = Join-Path $Root "gradle-$gradleVersion"
$gradleExe = Join-Path $gradleDir 'bin\gradle.bat'

if (-not (Test-Path $gradleExe)) {
  Info "下载 Gradle $gradleVersion（bin 版即可，all 版只多源码文档）"
  $zip = Join-Path $Root "dl\gradle-$gradleVersion-bin.zip"
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $zip) | Out-Null
  # 国内镜像优先；官方 downloads.gradle.org 在本机被重置（307 跳转后 0 字节）
  $mirrors = @(
    "https://mirrors.huaweicloud.com/gradle/gradle-$gradleVersion-bin.zip",
    "https://mirrors.cloud.tencent.com/gradle/gradle-$gradleVersion-bin.zip",
    "https://downloads.gradle.org/distributions/gradle-$gradleVersion-bin.zip"
  )
  $ok = $false
  foreach ($url in $mirrors) {
    Info "尝试 $url"
    & curl.exe -sS -L --fail -o $zip $url
    if ($LASTEXITCODE -eq 0 -and (Test-Path $zip)) {
      $mb = (Get-Item $zip).Length / 1MB
      if ($mb -gt 50) { Info "已下载 $([Math]::Round($mb,1)) MB"; $ok = $true; break }
      Write-Host "  只拿到 $([Math]::Round($mb,1)) MB，换下一个源" -ForegroundColor Yellow
    }
  }
  if (-not $ok) { Die "Gradle 下载失败（所有镜像都不可用）" }
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $tmp = Join-Path $Root 'gradle-tmp'
  if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
  [System.IO.Compression.ZipFile]::ExtractToDirectory($zip, $tmp)
  $inner = Get-ChildItem $tmp -Directory | Select-Object -First 1
  if (-not $inner) { Die 'Gradle 解压结构异常' }
  if (Test-Path $gradleDir) { Remove-Item $gradleDir -Recurse -Force }
  Move-Item $inner.FullName $gradleDir
  Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
  Remove-Item $zip -Force -ErrorAction SilentlyContinue
  if (-not (Test-Path $gradleExe)) { Die "Gradle 安装后找不到 $gradleExe" }
}

# ---------- 环境变量 ----------
$env:JAVA_HOME = $jdkHome
$env:ANDROID_HOME = $sdk
$env:ANDROID_SDK_ROOT = $sdk
$env:PATH = "$jdkHome\bin;$sdk\platform-tools;$sdk\cmdline-tools\latest\bin;$gradleDir\bin;$env:PATH"
# 关键：JDK 自带 cacerts 在本机链路会 PKIX 失败，改用 Windows 证书store
$env:JAVA_TOOL_OPTIONS = '-Djavax.net.ssl.trustStoreType=WINDOWS-ROOT'
Info "JAVA_HOME=$jdkHome"
Info "ANDROID_HOME=$sdk"
Info "Gradle=$gradleVersion"

# ---------- 雅思音频 CDN 基址（构建期必填，否则出个「装得上、听不了」的包） ----------
# 读 .env 里某个键（Vite 也会读 client\.env，这里只是为了脚本能提前校验并给出中文原因）
function Read-EnvValue([string]$path, [string]$key) {
  if (-not (Test-Path $path)) { return '' }
  foreach ($line in Get-Content $path) {
    if ($line -match '^\s*#' -or $line -notmatch '=') { continue }
    $name, $value = $line.Split('=', 2)
    if ($name.Trim() -eq $key) { return $value.Trim().Trim('"').Trim("'") }
  }
  return ''
}

$audioBase = $AudioBase
if (-not $audioBase) { $audioBase = $env:VITE_IELTS_AUDIO_BASE }
if (-not $audioBase) { $audioBase = Read-EnvValue (Join-Path $repo 'client\.env') 'VITE_IELTS_AUDIO_BASE' }
if (-not $audioBase) { $audioBase = Read-EnvValue (Join-Path $repo 'client\.env.app') 'VITE_IELTS_AUDIO_BASE' }
$audioBase = "$audioBase".Trim().TrimEnd('/')

if (-not $audioBase) {
  if (-not $AllowMissingAudioBase) {
    Die @'
没配 VITE_IELTS_AUDIO_BASE：安装包里已经没有整册音频，这个包会「装得上、听不了」。
  推荐：把基址写进 client\.env（参考 client\.env.example 的说明）
        VITE_IELTS_AUDIO_BASE=https://cdn.example.com/ielts-audio
  或者：scripts\build-apk.ps1 -AudioBase https://cdn.example.com/ielts-audio
  确实要先出个没音频的包（只能导入 zip）：加 -AllowMissingAudioBase
'@
  }
  Write-Host '[apk] 警告：没有 VITE_IELTS_AUDIO_BASE，音频只能靠用户手动导入 zip' -ForegroundColor Yellow
} else {
  if ($audioBase -notmatch '^https?://') {
    Die "VITE_IELTS_AUDIO_BASE 必须是 http(s):// 开头的绝对地址，当前：$audioBase"
  }
  if ($audioBase -match '^http://' -and -not $Release) {
    Write-Host '[apk] 提示：CDN 是 http://，靠 src/debug/AndroidManifest.xml 的 usesCleartextTraffic 放行；release 包会拒绝明文请求' -ForegroundColor Yellow
  }
  if ($audioBase -match '^http://' -and $Release) {
    Write-Host '[apk] 警告：release 包 + http:// CDN，targetSdk 36 会拒绝明文请求（下载与在线播放都会失败）' -ForegroundColor Yellow
  }
  $env:VITE_IELTS_AUDIO_BASE = $audioBase
  Info "雅思音频基址：$audioBase"
}

# ---------- Web 产物 → Android 工程 ----------
if (-not $SkipWebBuild) {
  # 关键：APK 里必须是 **App 形态**的产物 —— 数据层在 App 内（PGlite + express-shim），
  # 不走 HTTP。不设这个变量会打成网页版（相对 /api 请求在 App 里无处可去）。
  $env:VITE_INAPP = 'true'
  Info '构建 Web 产物（client/dist，VITE_INAPP=true → App 内数据层）'
  Push-Location $repo
  & npm --prefix client run build
  $webExit = $LASTEXITCODE
  Pop-Location
  if ($webExit -ne 0) { Die 'web 构建失败' }
} else {
  $env:VITE_INAPP = 'true'
  Info '跳过 Web 构建（-SkipWebBuild）'
}

# 自检（两条路径都要过）：产物里必须带 PGlite 的 wasm/data，否则是把网页版塞进了 APK，
# 那句「跳过 Web 构建」就成了最隐蔽的坑 —— 装到手机上打开全是接口错误。
$wasm = Get-ChildItem (Join-Path $repo 'client\dist') -Recurse -File -Include '*.wasm','*.data' -ErrorAction SilentlyContinue
if (-not $wasm) {
  Die @'
产物里没有 PGlite 的 wasm/data → 这次会把「网页版」打进 APK（数据层不会工作）。
  · 正常出包：去掉 -SkipWebBuild，让脚本自己用 VITE_INAPP=true 构建
  · 确实要跳过构建：先手动执行  $env:VITE_INAPP='true'; npm --prefix client run build
'@
}
Info ('内嵌数据库资源: ' + (($wasm | ForEach-Object { $_.Name + ' ' + [Math]::Round($_.Length / 1MB, 1) + 'MB' }) -join ', '))

Info '同步 Web 产物与插件到 Android 工程（cap sync）'
Push-Location (Join-Path $repo 'client')
& npx cap sync android
$syncExit = $LASTEXITCODE
Pop-Location
if ($syncExit -ne 0) { Die 'cap sync 失败' }

# ---------- 编译 ----------
$task = if ($Release) { 'assembleRelease' } else { 'assembleDebug' }
$variant = if ($Release) { 'release' } else { 'debug' }
$apkDir = Join-Path $androidDir "app\build\outputs\apk\$variant"

# ⚠️ 实测坑（2026-11-28）：Gradle 增量打包会复用上一次 APK 里的字节偏移。
# 删掉大资源（比如 62 MB 内置音频）之后，新 APK 里会留下一块与删除体积等大的「空洞」——
# 包里明明只有 65 MB 资源，APK 却是 122 MB，用 zip 工具看还看不出所以然。
# 每次出包前先删掉旧 APK 文件，强制整包重写（只删产物，不动 build/intermediates 缓存，仍然快）。
if (Test-Path $apkDir) {
  $stale = Get-ChildItem $apkDir -Filter '*.apk' -ErrorAction SilentlyContinue
  if ($stale) {
    Info ('删除旧 APK（避免增量打包留空洞）: ' + (($stale | ForEach-Object { $_.Name }) -join ', '))
    $stale | Remove-Item -Force
  }
}

Info "运行 gradle $task（首次会下 AGP 与 AndroidX 依赖，较慢）"
Push-Location $androidDir
& $gradleExe $task --no-daemon --console=plain
$code = $LASTEXITCODE
Pop-Location
if ($code -ne 0) { Die "gradle $task 失败（退出码 $code）" }

# ---------- 结果 ----------
$apk = Get-ChildItem $apkDir -Filter '*.apk' -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $apk) { Die "没找到 APK（$apkDir）" }

Info ("APK: " + $apk.FullName + "  " + [Math]::Round($apk.Length / 1MB, 1) + " MB")
Write-Host ''
Write-Host '安装到手机（USB 调试打开后）：' -ForegroundColor Green
Write-Host "  `$env:ANDROID_HOME='$sdk'; & `"$sdk\platform-tools\adb.exe`" install -r `"$($apk.FullName)`""
