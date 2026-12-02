<#
.SYNOPSIS
  把某一册（或某几套）的音频打成「可直接导入 App」的 zip。

.DESCRIPTION
  决定 2 定的是：第 14 册随安装包内置，**第二本开始走导入**。
  导入需要一个 zip，里面按 App 认识的目录结构放音频：

    book-05/test-1/section-1.mp3
    book-05/test-1/section-2.mp3
    ...

  这个脚本从「英语雅思听力」的压缩包里抽出来、按上面的结构落到临时目录、再打包成
  dist-bundles/ielts-<册>-audio.zip。把这个 zip 传到手机，在
  设置 → 雅思音频库 → 导入 zip 里选它即可（网页版也能用）。

  为什么不在 App 里直接支持"选原始压缩包"：原始包是 18 册混在一起的大包，
  先按册切好再导入，手机上只存需要的这一册。

  用法：
    powershell -ExecutionPolicy Bypass -File scripts\pack-audio-zip.ps1 -Book 5
    powershell -ExecutionPolicy Bypass -File scripts\pack-audio-zip.ps1 -Book 5 -Test 1,2
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][int]$Book,
  [int[]]$Test = @(),
  [switch]$Transcode
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem

$repo = Split-Path -Parent $PSScriptRoot
$source = Join-Path $repo '英语雅思听力'
$work = Join-Path $env:TEMP ("jiwei-audio-pack-{0:D2}" -f $Book)
$outDir = Join-Path $repo 'dist-bundles'

$zipPath = Join-Path $source ("Cambridge-IELTS---Listening-{0:D2}.zip" -f $Book)
if (-not (Test-Path $zipPath)) { throw "找不到第 $Book 册的压缩包：$zipPath" }

if (Test-Path $work) { Remove-Item $work -Recurse -Force }
New-Item -ItemType Directory -Force -Path $work | Out-Null

$ffmpeg = (Get-Command ffmpeg -ErrorAction SilentlyContinue).Source
if ($Transcode -and -not $ffmpeg) {
  Write-Warning '没找到 ffmpeg，跳过转码（wma 无法转，WebView 也播不了）。'
}

$zip = [System.IO.Compression.ZipFile]::OpenRead($zipPath)

# 不传 -Test 时从压缩包里自动识别套号：剑桥 12 的套号是 5–8，不是 1–4，
# 写死 1–4 会一段都抽不到（踩过一次）。
if ($Test.Count -eq 0) {
  $Test = @($zip.Entries |
      Where-Object { $_.FullName -match '\.(mp3|m4a|wma)$' } |
      ForEach-Object { if ($_.FullName -match 'Test\s*(\d)') { [int]$Matches[1] } } |
      Sort-Object -Unique)
  if ($Test.Count -eq 0) { throw "压缩包里认不出套号，请用 -Test 手动指定" }
  Write-Host ("自动识别套号：" + ($Test -join ", "))
}
$count = 0
try {
  foreach ($t in $Test) {
    $entries = $zip.Entries | Where-Object {
      $_.FullName -match "Test\s+$t\b" -and $_.FullName -match '\.(mp3|m4a|wma)$'
    } | Sort-Object FullName
    if ($entries.Count -eq 0) { Write-Warning "第 $Book 册第 $t 套没有音频"; continue }

    $testDir = Join-Path $work ("book-{0:D2}\test-{1}" -f $Book, $t)
    New-Item -ItemType Directory -Force -Path $testDir | Out-Null

    foreach ($entry in $entries) {
      $sectionNo = 0
      if ($entry.Name -match 'Section\s*(\d)') { $sectionNo = [int]$Matches[1] }
      if ($sectionNo -eq 0) { continue }

      $ext = [System.IO.Path]::GetExtension($entry.Name).ToLowerInvariant()
      $needTranscode = $ffmpeg -and ($Transcode -or $ext -eq '.wma')
      $outName = if ($needTranscode) { "section-$sectionNo.m4a" } else { "section-$sectionNo$ext" }
      $outPath = Join-Path $testDir $outName

      if ($needTranscode) {
        $tmp = Join-Path $testDir ("tmp-$sectionNo$ext")
        [System.IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $tmp, $true)
        & $ffmpeg -y -loglevel error -i $tmp -ac 1 -c:a aac -b:a 64k -movflags +faststart $outPath
        Remove-Item $tmp -Force -ErrorAction SilentlyContinue
      }
      else {
        [System.IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $outPath, $true)
      }
      if (Test-Path $outPath) {
        $count += 1
        Write-Host ("  book-{0:D2}/test-{1}/{2}" -f $Book, $t, $outName)
      }
    }
  }
}
finally { $zip.Dispose() }

if ($count -eq 0) { throw '一段音频也没抽到，检查册号/套号' }

# 剑桥 8 的源音频是 .wma：Chrome/WebView 不解码 WMA，导入器也不收（AUDIO_EXT 只认
# mp3/m4a/aac/wav/ogg）。所以这里检出 wma 时直接转码成 mp3（64k 单声道，纯人声够用），
# 否则这本书导进去是"静默跳过"，看起来像导入成功但一段都没有。
$wma = @(Get-ChildItem $work -Recurse -Filter *.wma)
if ($wma.Count -gt 0) {
  # 注意：`(expr)?.Source` 不是合法 PowerShell 语法（?. 只接变量/成员），
  # 写成这样整个脚本连解析都过不去。用两步赋值代替。
  $ffmpegCmd = Get-Command ffmpeg -ErrorAction SilentlyContinue
  $ffmpeg = if ($ffmpegCmd) { $ffmpegCmd.Source } else { $null }
  if (-not $ffmpeg) { throw "这册的音频是 wma，需要 ffmpeg 转码，但 PATH 里没有 ffmpeg" }
  Write-Host ("wma 需要转码：" + $wma.Count + " 段 → mp3 64k 单声道")
  foreach ($f in $wma) {
    $target = [System.IO.Path]::ChangeExtension($f.FullName, '.mp3')
    & $ffmpeg -y -loglevel error -i $f.FullName -ac 1 -b:a 64k $target
    if ($LASTEXITCODE -eq 0) { Remove-Item $f.FullName -Force } else { throw "转码失败：$($f.Name)" }
  }
}

New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$target = Join-Path $outDir ("ielts-{0:D2}-audio.zip" -f $Book)
if (Test-Path $target) { Remove-Item $target -Force }
$srcRoot = Join-Path $work ("book-{0:D2}" -f $Book)
Compress-Archive -Path $srcRoot -DestinationPath $target -CompressionLevel Optimal

# ⚠️ 真机踩过（2026-11-28）：Windows PowerShell 5.1 的 Compress-Archive 会把条目名写成
# `book-06\test-1\section-1.mp3`。Android 上 `\` 不是分隔符，解压出来就是一个名字带反斜杠的
# 平铺文件——App 端按 `book-06/test-1/section-1.mp3` 找，一个都找不到。
# 所以打包后自检一遍：有反斜杠就用 ZipArchive 重写，条目名显式用 '/'。
$probe = [System.IO.Compression.ZipFile]::OpenRead($target)
$badEntries = @($probe.Entries | Where-Object { $_.FullName.Contains('\') })
$probe.Dispose()
if ($badEntries.Count -gt 0) {
  Write-Host ("条目名有反斜杠（{0} 条）→ 用 ZipArchive 重写为 / 分隔" -f $badEntries.Count)
  $fixedZip = "$target.fixed"
  if (Test-Path $fixedZip) { Remove-Item $fixedZip -Force }
  $archive = [System.IO.Compression.ZipFile]::Open($fixedZip, [System.IO.Compression.ZipArchiveMode]::Create)
  try {
    $prefixLen = $srcRoot.Length + 1
    Get-ChildItem $srcRoot -Recurse -File | ForEach-Object {
      $rel = $_.FullName.Substring($prefixLen).Replace('\', '/')
      $entry = $archive.CreateEntry($rel, [System.IO.Compression.CompressionLevel]::Optimal)
      $entryStream = $entry.Open()
      $fileStream = [System.IO.File]::OpenRead($_.FullName)
      try { $fileStream.CopyTo($entryStream) }
      finally { $fileStream.Dispose(); $entryStream.Dispose() }
    }
  }
  finally { $archive.Dispose() }
  Move-Item $fixedZip $target -Force

  # 复核：重写之后必须一条反斜杠都没有
  $verify = [System.IO.Compression.ZipFile]::OpenRead($target)
  $stillBad = @($verify.Entries | Where-Object { $_.FullName.Contains('\') }).Count
  $verify.Dispose()
  if ($stillBad -gt 0) { throw "重写后仍有 $stillBad 条反斜杠条目名，请改用 7-Zip 手工打包" }
}

$mb = [math]::Round((Get-Item $target).Length / 1MB, 1)
Write-Host ''
Write-Host ("打包完成：{0} 段 → {1}（{2} MB）" -f $count, $target, $mb)
Write-Host '传到手机后：设置 → 雅思音频库 → 导入 zip。'
