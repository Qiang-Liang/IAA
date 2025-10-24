@echo off
echo ========================================
echo   FAISS索引重建脚本
echo ========================================
echo.

cd /d "%~dp0agent"

echo [1/2] 当前目录: %CD%
echo.

echo [2/2] 开始构建FAISS索引（预计10-15分钟）...
echo.

python build_faiss_local.py

echo.
echo ========================================
echo 构建完成！按任意键继续...
pause


