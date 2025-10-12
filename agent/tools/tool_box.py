from tools.RAGtool import SearchTool
from vec_extact import vectorstore

TOOL_LIST = [SearchTool(vectorstore, k_default=3)]