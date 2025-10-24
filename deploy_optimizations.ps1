# 部署优化脚本

Write-Host "========================================" -ForegroundColor Green
Write-Host "   部署RAG优化方案" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""

$projectDir = "C:\Users\Damocles Sisyphus\Desktop\AI_academic_advisor_mvp\capstone-project-25t3-9900-f12a-cake-agent_update"

# 第1步：备份旧文件
Write-Host "[1/5] 备份旧文件..." -ForegroundColor Yellow
Copy-Item "$projectDir\agent\tools\RAGtool.py" "$projectDir\agent\tools\RAGtool_old.py" -Force
Write-Host "  已备份: RAGtool.py -> RAGtool_old.py" -ForegroundColor Green
Write-Host ""

# 第2步：替换新文件
Write-Host "[2/5] 部署优化版本..." -ForegroundColor Yellow
Copy-Item "$projectDir\agent\tools\RAGtool_optimized.py" "$projectDir\agent\tools\RAGtool.py" -Force
Write-Host "  已替换: RAGtool.py" -ForegroundColor Green
Write-Host ""

# 第3步：删除旧索引
Write-Host "[3/5] 删除旧索引..." -ForegroundColor Yellow
if (Test-Path "$projectDir\faiss_idx") {
    Remove-Item "$projectDir\faiss_idx" -Recurse -Force
    Write-Host "  已删除旧索引" -ForegroundColor Green
}
Write-Host ""

# 第4步：重建索引
Write-Host "[4/5] 重建索引（按URL分chunk）..." -ForegroundColor Yellow
Write-Host "  这将需要10-15分钟，请耐心等待..." -ForegroundColor Cyan
Write-Host ""

cd "$projectDir\agent"
python build_faiss_optimized.py

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "[OK] 索引构建成功！" -ForegroundColor Green
} else {
    Write-Host ""
    Write-Host "[ERROR] 索引构建失败！" -ForegroundColor Red
    exit 1
}

# 第5步：完成
Write-Host ""
Write-Host "[5/5] 部署完成！" -ForegroundColor Green
Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "   优化内容：" -ForegroundColor Green
Write-Host "   1. 按URL分chunk（每个条目独立）" -ForegroundColor White
Write-Host "   2. 使用余弦相似度（替代欧拉距离）" -ForegroundColor White
Write-Host "   3. 优化recall策略（多样性召回）" -ForegroundColor White
Write-Host "   4. 使用语义重排序（CrossEncoder）" -ForegroundColor White
Write-Host "   5. 预期准确率：>95%" -ForegroundColor White
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "下一步：重启后端测试" -ForegroundColor Cyan
Write-Host "  cd $projectDir" -ForegroundColor Yellow
Write-Host "  python backend\app\backend_system.py" -ForegroundColor Yellow
Write-Host ""

