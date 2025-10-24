# Monitor FAISS index build progress

$faissDir = "C:\Users\Damocles Sisyphus\Desktop\AI_academic_advisor_mvp\capstone-project-25t3-9900-f12a-cake-agent_update\faiss_idx"
$indexFile = Join-Path $faissDir "index.faiss"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Monitoring FAISS Index Build" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$count = 0
while ($true) {
    $count++
    
    # Check if Python process is running
    $pythonProcs = Get-Process -Name python -ErrorAction SilentlyContinue
    
    if ($pythonProcs) {
        Write-Host "[$([DateTime]::Now.ToString('HH:mm:ss'))] Build in progress... (Check $count)" -ForegroundColor Yellow
        
        # Check if index file exists and show size
        if (Test-Path $indexFile) {
            $size = (Get-Item $indexFile).Length
            $sizeMB = [math]::Round($size / 1MB, 2)
            Write-Host "  Index file size: $sizeMB MB" -ForegroundColor Cyan
        } else {
            Write-Host "  Index file not yet created" -ForegroundColor Gray
        }
    } else {
        Write-Host ""
        Write-Host "========================================" -ForegroundColor Green
        if (Test-Path $indexFile) {
            $size = (Get-Item $indexFile).Length
            $sizeMB = [math]::Round($size / 1MB, 2)
            Write-Host "BUILD COMPLETE!" -ForegroundColor Green
            Write-Host "  Index file: $indexFile" -ForegroundColor White
            Write-Host "  Size: $sizeMB MB" -ForegroundColor White
        } else {
            Write-Host "BUILD FAILED!" -ForegroundColor Red
            Write-Host "  Index file not found" -ForegroundColor Red
        }
        Write-Host "========================================" -ForegroundColor Green
        break
    }
    
    Start-Sleep -Seconds 30
}

Write-Host ""
Write-Host "Monitoring stopped." -ForegroundColor White

