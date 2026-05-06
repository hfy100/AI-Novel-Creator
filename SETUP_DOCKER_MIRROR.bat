@echo off
REM Docker 镜像加速器配置脚本

echo ==========================================
echo   配置 Docker 镜像加速器
echo ==========================================
echo.

REM 检查 Docker Desktop 是否运行
echo [信息] 检查 Docker Desktop 状态...
docker version >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] Docker Desktop 未运行或未正确安装
    echo [提示] 请先启动 Docker Desktop 后再运行此脚本
    pause
    exit /b 1
)

REM 获取 Docker 配置目录
echo [信息] 配置 Docker 镜像加速器...

REM Windows Docker Desktop 配置路径
set DOCKER_CONFIG=%USERPROFILE%\.docker

REM 创建配置目录（如果不存在）
if not exist "%DOCKER_CONFIG%" mkdir "%DOCKER_CONFIG%"

REM 复制 daemon.json 到配置目录
copy /Y "%~dp0daemon.json" "%DOCKER_CONFIG%\daemon.json"

echo.
echo [成功] 镜像加速器配置完成！
echo.
echo [提示] 请重启 Docker Desktop 使配置生效
echo.
echo 重启命令：
echo   net stop com.docker.service
echo   net start com.docker.service
echo.
echo 或者手动重启 Docker Desktop
echo.
pause
