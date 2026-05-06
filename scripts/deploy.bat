@echo off
REM Windows 部署脚本

echo ==========================================
echo   多Agent协作小说创作平台 - 部署脚本
echo ==========================================

cd /d "%~dp0.."

REM 检查 Docker
docker --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] Docker 未安装或未运行
    exit /b 1
)

docker-compose --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] Docker Compose 未安装
    exit /b 1
)

REM 检查 .env 文件
if not exist ".env" (
    echo [警告] .env 文件不存在，正在创建...
    copy .env.example .env
    echo [提示] 请编辑 .env 文件并填入你的 API Key
    pause
    exit /b 1
)

echo [信息] 停止现有容器...
docker-compose down

echo [信息] 构建并启动服务...
docker-compose up -d --build

echo.
echo [成功] 部署完成！
echo.
echo 服务访问地址:
echo   前端: http://localhost:3000
echo   后端: http://localhost:8000
echo   API 文档: http://localhost:8000/docs
echo.
echo 查看日志: docker-compose logs -f
echo 停止服务: docker-compose down
echo.
pause
