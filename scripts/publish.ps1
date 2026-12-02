# 把本地仓库发布到远程（建仓仍需你在 GitHub 网页上完成一次）
#
# 用法：
#   powershell -ExecutionPolicy Bypass -File scripts\publish.ps1 -RemoteUrl https://github.com/<you>/jiwei.git
#   powershell -ExecutionPolicy Bypass -File scripts\publish.ps1 -RemoteUrl git@github.com:<you>/jiwei.git -SkipTests
#
# 做的事：检查工作区与版权素材 -> 跑测试（可跳过）-> 设置 origin -> push 分支与 tag -> 打印后续清单

[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][string]$RemoteUrl,
  [string]$Branch = 'main',
  [switch]$SkipTests
)

# 注意：不要设 Stop。git 把进度写到 stderr，PS 5.1 会把它包装成 error record，
# 设 Stop 会让正常输出变成终止错误（实测踩过）。统一用 $LASTEXITCODE 判断。
$ErrorActionPreference = 'Continue'

function Step([string]$text) { Write-Host "`n== $text ==" -ForegroundColor Cyan }
function Fail([string]$text) { Write-Host "错误：$text" -ForegroundColor Red; exit 1 }

# 0) 必须在仓库根目录
if (-not (Test-Path '.git')) { Fail '请在仓库根目录运行（找不到 .git）' }

Step '1/5 检查工作区'
$dirty = @(git status --porcelain)
if ($dirty.Count -gt 0) {
  $dirty | ForEach-Object { Write-Host $_ }
  Fail '工作区不干净：先提交或 stash（本脚本不做自动提交）'
}
Write-Host '工作区干净'

Step '2/5 检查版权素材与大文件'
$bad = @(git ls-files | Select-String -Pattern 'ielts-papers/.+\.jpg$|^英语雅思听力/|\.docx$|\.apk$')
if ($bad.Count -gt 0) {
  $bad | ForEach-Object { Write-Host $_.Line }
  Fail '仓库里出现了不应提交的素材（见 .gitignore），先移除再发布'
}
Write-Host '未发现版权素材 / 安装包 / Word 产物'

if ($SkipTests) {
  Step '3/5 跳过测试（-SkipTests）'
}
else {
  Step '3/5 跑单测（140 例）'
  npm --prefix server test
  if ($LASTEXITCODE -ne 0) { Fail '测试未通过，已中止发布' }
}

Step "4/5 设置 origin 并推送 $Branch"
$remotes = @(git remote)
if ($remotes -contains 'origin') {
  $existing = (git remote get-url origin)
  if ($existing -ne $RemoteUrl) {
    Write-Host "origin 已存在且不同：$existing"
    git remote set-url origin $RemoteUrl
    if ($LASTEXITCODE -ne 0) { Fail '设置 origin 失败' }
    Write-Host "已改为：$RemoteUrl"
  }
  else {
    Write-Host "origin 已是：$RemoteUrl"
  }
}
else {
  git remote add origin $RemoteUrl
  if ($LASTEXITCODE -ne 0) { Fail '添加 origin 失败' }
  Write-Host "已添加 origin：$RemoteUrl"
}

git push -u origin $Branch
if ($LASTEXITCODE -ne 0) { Fail 'push 失败（检查账号权限 / 网络 / 仓库是否已存在）' }

Step '5/5 推送 tag'
git push origin --tags
if ($LASTEXITCODE -ne 0) { Write-Host 'tag 推送失败：可能远程已有同名 tag，检查后重试' -ForegroundColor Yellow }

Write-Host @"

完成。接下来手动做四件事（见 docs/发布清单.md）：
  1. Actions -> CI -> Run workflow，确认变绿，再把 README 的 CI 徽章换成真徽章
  2. 仓库 Description / Topics（react, typescript, capacitor, pglite, offline-first）
  3. 用 v1.0.0 tag 建 Release，正文用 docs/release-notes-v1.0.0.md
  4. 个人主页 Pinned 里置顶这个仓库

"@ -ForegroundColor Green
