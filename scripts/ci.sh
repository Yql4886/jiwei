#!/usr/bin/env bash
# 本地一键复现 CI 门禁（与 .github/workflows/ci.yml 的步骤一一对应）
#
# 用法：
#   bash scripts/ci.sh
#
# 说明：
# - 需要 PowerShell 执行 scripts/smoke.ps1：Linux/macOS 用 pwsh，Windows（Git Bash / WSL 调 powershell.exe）用 powershell.exe
# - 双端 rebuild 是本脚本的硬性步骤：只重建一端会让冒烟跑在旧产物上，出现假绿/假红（此前已踩过）
# - 任何一步失败立即退出（set -e），退出时一定停掉后台服务（trap）
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if command -v pwsh >/dev/null 2>&1; then
  PS="pwsh"
elif command -v powershell.exe >/dev/null 2>&1; then
  PS="powershell.exe"
else
  echo "找不到 PowerShell（pwsh 或 powershell.exe），无法执行 scripts/smoke.ps1" >&2
  exit 1
fi

SERVER_PID=""
cleanup() {
  if [ -n "$SERVER_PID" ]; then
    kill "$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
    echo "-- 已停止生产服务（PID $SERVER_PID）"
  fi
}
trap cleanup EXIT

echo "== 1) 安装依赖（根目录无 lockfile，只在 server / client 执行）=="
npm ci --prefix server
npm ci --prefix client

echo "== 2) 双端构建（先 server 后 client）=="
npm --prefix server run build
npm --prefix client run build

echo "== 2b) 双端类型检查 =="
npm run typecheck

echo "== 3) 服务端单测 =="
npm --prefix server test

echo "== 4) 启动生产服务并等待健康检查（最长 30 秒）=="
mkdir -p .ci
node server/dist/index.js > .ci/server.log 2>&1 &
SERVER_PID=$!
healthy=0
for i in $(seq 1 30); do
  if curl -fsS http://127.0.0.1:3000/api/healthz >/dev/null 2>&1; then
    healthy=1
    echo "健康检查通过"
    break
  fi
  sleep 1
done
if [ "$healthy" -ne 1 ]; then
  echo "健康检查超时（30 秒）"
  cat .ci/server.log 2>/dev/null || true
  cat .ci/server.err 2>/dev/null || true
  exit 1
fi

echo "== 5) 生产模式冒烟（期望 14/14，退出码 0）=="
# 只传 -Port，不传 -BaseUrl：Git Bash / MSYS 会把 http://… 这类参数当路径改写（MSYS_NO_PATHCONV 再兜一层）
export MSYS_NO_PATHCONV=1
"$PS" -NoProfile -File scripts/smoke.ps1 -Port 3000

echo "== 6) 收尾 =="
echo "-- .ci/server.log 末尾 --"
tail -n 20 .ci/server.log 2>/dev/null || true
echo "CI 门禁全部通过 ✅"
