<#
.SYNOPSIS
  【已退役】把音频抽进 client/public/ielts-audio（安装包内置音频的老做法）。

.DESCRIPTION
  ⚠️ 2026-11-28 起安装包不再携带整册音频（APK 123 MB → 约 61 MB）：
  播放顺序变成「按册下载到应用私有目录 → 本地导入（IndexedDB） → CDN 流」，
  可下载册清单的唯一来源是 client/src/lib/audioConfig.ts，
  CDN 物料由 scripts/pack-audio-zip.ps1 产出。

  所以本脚本生成的 client/public/ielts-audio/ 不再进入安装包，正常流程用不到它。
  仍然保留的原因只有一个：本地调试「网页版 + 内置音频」这条老路径时，
  它能快速造出一份 /ielts-audio（含 index.json），不必连 CDN。

  原用法（历史）：
    .\scripts\prepare-ielts-audio.ps1 -Book 4,5,6 -Test 1
    .\scripts\prepare-ielts-audio.ps1 -All              # 18 册 × 4 套，一次抽完
    .\scripts\prepare-ielts-audio.ps1 -All -Transcode   # 顺便统一转 m4a 64k 单声道

  素材里有三种格式：16 册 mp3、第 05 册 m4a、第 08 册 wma。
  WebView 播不了 wma，所以第 08 册必须加 -Transcode（需要 ffmpeg）。

.PARAMETER Book
  剑桥雅思的册号（与「英语雅思听力」目录下的 zip 编号一致），默认 4。

.PARAMETER Test
  第几套（1–4），默认 1。

.PARAMETER Clean
  先清空 client/public/ielts-audio 再抽。
#>
[CmdletBinding()]
param(
  [int[]]$Book = @(4),
  [int[]]$Test = @(1),
  [switch]$All,
  [switch]$Transcode,
  [switch]$Clean
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem

Write-Host '[退役提示] 本脚本生成的 client/public/ielts-audio 已不再打进安装包；' -ForegroundColor Yellow
Write-Host '           正式分发请用 scripts\pack-audio-zip.ps1 出 zip + 配 VITE_IELTS_AUDIO_BASE。' -ForegroundColor Yellow

if ($All) {
  $Book = 4..21
  $Test = 1..4
}

$repoRoot = Split-Path -Parent $PSScriptRoot
$sourceDir = Join-Path $repoRoot '英语雅思听力'
$targetRoot = Join-Path $repoRoot 'client\public\ielts-audio'

if (-not (Test-Path $sourceDir)) {
  throw "找不到音频源目录：$sourceDir"
}

if ($Clean -and (Test-Path $targetRoot)) {
  Write-Host "清空 $targetRoot"
  Remove-Item $targetRoot -Recurse -Force
}
$ffmpeg = $null
if ($Transcode) {
  $ffmpegCmd = Get-Command ffmpeg -ErrorAction SilentlyContinue
  if (-not $ffmpegCmd) {
    Write-Warning '没找到 ffmpeg：无法转码。第 08 册是 wma，WebView 播不了；请先安装 ffmpeg（winget install Gyan.FFmpeg）再重跑。'
  }
  else {
    $ffmpeg = $ffmpegCmd.Source
  }
}

New-Item -ItemType Directory -Force -Path $targetRoot | Out-Null

# 增量合并：每次只抽一两套时，不要把上一次抽的从清单里删掉
$indexPath = Join-Path $targetRoot 'index.json'
$existing = @()
if ((Test-Path $indexPath) -and -not $Clean) {
  try { $existing = (Get-Content $indexPath -Raw | ConvertFrom-Json).books } catch { $existing = @() }
}

$manifest = [ordered]@{ generatedAt = (Get-Date).ToString('s'); books = @() }
$totalBytes = 0

foreach ($b in $Book) {
  $zipPath = Join-Path $sourceDir ("Cambridge-IELTS---Listening-{0:D2}.zip" -f $b)
  if (-not (Test-Path $zipPath)) {
    Write-Warning "跳过第 $b 册：找不到 $zipPath"
    continue
  }

  $zip = [System.IO.Compression.ZipFile]::OpenRead($zipPath)
  try {
    $bookEntry = [ordered]@{ book = $b; tests = @() }

    foreach ($t in $Test) {
      $testEntries = $zip.Entries | Where-Object {
        $_.FullName -match "Test\s+$t" -and $_.FullName -match '\.(mp3|m4a|wma)$'
      } | Sort-Object FullName

      if ($testEntries.Count -eq 0) {
        Write-Warning "第 $b 册第 $t 套：压缩包里没有音频"
        continue
      }

      $testDir = Join-Path $targetRoot ("book-{0:D2}\test-{1}" -f $b, $t)
      New-Item -ItemType Directory -Force -Path $testDir | Out-Null

      $sections = @()
      foreach ($entry in $testEntries) {
        # 文件名形如 "IELTS04-Test 1-Section 2.mp3"
        $sectionNo = 0
        if ($entry.Name -match 'Section\s*(\d)') { $sectionNo = [int]$Matches[1] }
        if ($sectionNo -eq 0) { continue }

        $sourceExt = [System.IO.Path]::GetExtension($entry.Name).ToLowerInvariant()
        # wma 一定要转；m4a 已经是 WebView 友好格式；mp3 只在显式 -Transcode 时才转
        $needTranscode = $ffmpeg -and ($Transcode -or $sourceExt -eq '.wma')
        $outName = if ($needTranscode) { "section-$sectionNo.m4a" } else { "section-$sectionNo$sourceExt" }
        $outPath = Join-Path $testDir $outName

        if ($needTranscode) {
          $tempPath = Join-Path $testDir ("tmp-$sectionNo$sourceExt")
          [System.IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $tempPath, $true)
          & $ffmpeg -y -loglevel error -i $tempPath -ac 1 -c:a aac -b:a 64k -movflags +faststart $outPath
          Remove-Item $tempPath -Force -ErrorAction SilentlyContinue
          if (-not (Test-Path $outPath)) {
            Write-Warning ("转码失败：book-{0:D2}/test-{1}/section-{2}" -f $b, $t, $sectionNo)
            continue
          }
        }
        else {
          [System.IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $outPath, $true)
        }

        $size = (Get-Item $outPath).Length
        $totalBytes += $size

        $sections += [ordered]@{
          section = $sectionNo
          file    = "book-{0:D2}/test-{1}/{2}" -f $b, $t, $outName
          bytes   = $size
        }
        Write-Host ("  抽出 book-{0:D2}/test-{1}/{2}  {3:N1} MB" -f $b, $t, $outName, ($size / 1MB))
      }

      $bookEntry.tests += [ordered]@{ test = $t; sections = $sections }
    }

    $manifest.books += $bookEntry
  }
  finally {
    $zip.Dispose()
  }
}

# ---------- 清单：由目录内容推导，而不是"本次抽了什么" ----------
# 分批抽取时（今天第 1 套、明天第 5 套）如果每次覆盖写，前面抽的就会从清单里消失。
# 统一交给 build-audio-index.py 扫描目录生成，幂等且不会丢。
$python = Get-Command python -ErrorAction SilentlyContinue
if ($python) {
  & $python.Source (Join-Path $PSScriptRoot 'build-audio-index.py')
}
else {
  Write-Warning '没找到 python：请手动运行 python scripts\build-audio-index.py 生成 index.json（否则页面读不到音频清单）。'
}

Write-Host ''
Write-Host ("完成：{0:N1} MB 音频 → {1}" -f ($totalBytes / 1MB), $targetRoot)
Write-Host ''
Write-Host '注意：这些音频受版权保护，仅限本机个人练习使用，不要随安装包公开分发。'
