#!/bin/bash
set -e

# 如果以 root 运行，修复数据目录权限后切换到 appuser
if [ "$(id -u)" = '0' ]; then
    # 确保 appuser 可以写入挂载的 volume 目录
    chown -R appuser:appuser /app/data 2>/dev/null || true
    chown -R appuser:appuser /app/logs 2>/dev/null || true
    # 使用 exec 以 gosu 切换用户，保持 PID 1
    exec gosu appuser "$@"
else
    exec "$@"
fi
