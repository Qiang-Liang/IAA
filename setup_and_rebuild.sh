#!/bin/bash
# FAISS索引重建自动化脚本（含依赖安装）

set -e  # 遇到错误立即退出

PROJECT_DIR="/Users/hzq/Desktop/new_rag_logic"
cd "$PROJECT_DIR"

echo "========================================"
echo "  FAISS索引重建自动化脚本"
echo "========================================"
echo ""

# 检查是否有虚拟环境
if [ ! -d "venv" ]; then
    echo "[1/4] 创建Python虚拟环境..."
    python3 -m venv venv
    echo "✅ 虚拟环境创建成功"
else
    echo "[1/4] 虚拟环境已存在，跳过创建"
fi

echo ""
echo "[2/4] 激活虚拟环境并安装依赖..."
source venv/bin/activate

# 升级pip
pip install --upgrade pip --quiet

# 安装依赖
echo "正在安装依赖包（可能需要几分钟）..."
pip install -r agent/requirements.txt --quiet

echo "✅ 依赖安装完成"

echo ""
echo "[3/4] 验证依赖..."
python3 -c "
import langchain_community
import sentence_transformers
import faiss
print('✅ 所有依赖已正确安装')
"

echo ""
echo "[4/4] 开始重建FAISS索引..."
echo "这可能需要10-30分钟，取决于数据大小和CPU性能"
echo "数据文件: agent/data/unsw_handbook.txt"
echo ""

cd agent
echo "y" | python3 build_faiss_optimized.py

echo ""
echo "========================================"
echo "✅  索引重建完成！"
echo "========================================"
echo ""
echo "索引位置："
ls -lh ../faiss_idx/

echo ""
echo "提示：下次可以直接运行："
echo "  source venv/bin/activate"
echo "  cd agent && python3 build_faiss_optimized.py"

deactivate


