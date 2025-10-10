import json
import requests  # HTTP client (超文本传输客户端)

OPENROUTER_API_KEY = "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"  # <-- keep this out of git!

url = "https://openrouter.ai/api/v1/models"
headers = {
    "Authorization": f"Bearer {OPENROUTER_API_KEY}",
}

resp = requests.get(url, headers=headers, timeout=30)
resp.raise_for_status()  # raises if 4xx/5xx

data = resp.json()
# Pretty-print model IDs (模型 ID)
print("Models available to this key:")
for m in data.get("data", []):
    print("-", m.get("id"))

# Or dump full JSON if you like:
# print(json.dumps(data, indent=2, ensure_ascii=False))
