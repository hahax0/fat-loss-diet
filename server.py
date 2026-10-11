"""轻衡 LightBalance · 本地服务

托管静态网页，并把 /api/chat 转发给 DeepSeek（API Key 只保存在服务端）。
只用 Python 标准库，无需安装依赖：

    python server.py

然后打开 http://127.0.0.1:8765/
"""

import json
import os
import time
import urllib.error
import urllib.request
from collections import defaultdict, deque
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
HOST = "127.0.0.1"
PORT = 8765

MAX_MESSAGES = 12
MAX_CHARS = 2000
RATE_LIMIT = 20  # 每个 IP 每分钟最多请求次数


def load_env(path: Path) -> None:
    if not path.exists():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        # .env 优先于系统环境变量，避免被系统里其它平台的同名 Key 覆盖
        os.environ[key.strip()] = value.strip().strip('"').strip("'")


load_env(ROOT / ".env")
API_KEY = os.environ.get("DEEPSEEK_API_KEY", "")
MODEL = os.environ.get("DEEPSEEK_MODEL", "deepseek-chat")
# 任何 OpenAI 兼容的服务都可以，例如魔搭 https://api-inference.modelscope.cn/v1
BASE_URL = os.environ.get("DEEPSEEK_BASE_URL", "https://api.deepseek.com").rstrip("/")
CHAT_URL = BASE_URL + "/chat/completions"
# 智谱 GLM 等混合推理模型可设为 disabled，跳过思考过程以更快开始回答
THINKING = os.environ.get("MODEL_THINKING", "").strip().lower()

# 默认直连：系统代理（VPN 工具）常会掐断到 DeepSeek 的 TLS 连接；确需代理时设置 DEEPSEEK_PROXY
_proxy = os.environ.get("DEEPSEEK_PROXY", "")
opener = urllib.request.build_opener(
    urllib.request.ProxyHandler({"http": _proxy, "https": _proxy} if _proxy else {})
)

_hits: dict[str, deque] = defaultdict(deque)


def rate_limited(ip: str) -> bool:
    now = time.monotonic()
    hits = _hits[ip]
    while hits and now - hits[0] > 60:
        hits.popleft()
    if len(hits) >= RATE_LIMIT:
        return True
    hits.append(now)
    return False


def system_prompt(profile: dict | None) -> str:
    prompt = (
        "你是「轻衡 LightBalance」网站的 AI 饮食助手（轻衡助手），专注于科学减脂饮食。"
        "回答用简体中文，简洁实用，多给具体的食物、份量和热量估算；"
        "不推荐极端节食、催吐、药物或保健品。"
        "遇到孕期哺乳期、青少年、慢性病或进食障碍等情况，提醒用户咨询医生或注册营养师。"
        "与饮食、运动、作息无关的问题，礼貌地把话题带回减脂饮食。"
    )
    if isinstance(profile, dict):
        def field(key: str) -> str:
            return str(profile.get(key, "未知"))[:40]

        prompt += (
            "\n\n用户在网页计算器里的数据："
            f"{field('sex')}，{field('age')} 岁，身高 {field('height')} cm，体重 {field('weight')} kg；"
            f"活动量：{field('activity')}；减脂强度：{field('pace')}。"
            f"每日总消耗约 {field('tdee')} 千卡，目标摄入 {field('targetKcal')} 千卡，"
            f"蛋白质 {field('proteinG')} g、碳水 {field('carbG')} g、脂肪 {field('fatG')} g。"
            "给建议时以这些目标为准。"
        )
    return prompt


def clean_messages(raw) -> list[dict]:
    if not isinstance(raw, list):
        return []
    messages = []
    for m in raw[-MAX_MESSAGES:]:
        if not isinstance(m, dict):
            continue
        role, content = m.get("role"), m.get("content")
        if role in ("user", "assistant") and isinstance(content, str) and content.strip():
            messages.append({"role": role, "content": content[:MAX_CHARS]})
    return messages


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_json(self, status: int, data: dict) -> None:
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def translate_path(self, path):
        # 不对外暴露 .env 等隐藏文件和服务端代码
        resolved = Path(super().translate_path(path))
        if resolved.name.startswith(".") or resolved.suffix == ".py" or "__pycache__" in resolved.parts:
            return str(ROOT / "__not_found__")
        return str(resolved)

    def do_POST(self):
        if self.path != "/api/chat":
            self.send_error(404)
            return
        if not API_KEY:
            self.send_json(503, {"error": "未配置 DEEPSEEK_API_KEY"})
            return
        if rate_limited(self.client_address[0]):
            self.send_json(429, {"error": "请求太频繁"})
            return

        try:
            length = int(self.headers.get("Content-Length", 0))
            if length > 64_000:
                raise ValueError("too large")
            payload = json.loads(self.rfile.read(length) or b"{}")
        except (ValueError, json.JSONDecodeError):
            self.send_json(400, {"error": "请求格式不正确"})
            return

        messages = clean_messages(payload.get("messages"))
        if not messages or messages[-1]["role"] != "user":
            self.send_json(400, {"error": "缺少用户消息"})
            return

        body = {
            "model": MODEL,
            "messages": [{"role": "system", "content": system_prompt(payload.get("profile"))}, *messages],
            "stream": True,
            "temperature": 0.7,
            "max_tokens": 1200,
        }
        if THINKING in ("enabled", "disabled"):
            body["thinking"] = {"type": THINKING}

        request = urllib.request.Request(
            CHAT_URL,
            data=json.dumps(body).encode("utf-8"),
            headers={"Content-Type": "application/json", "Authorization": f"Bearer {API_KEY}"},
            method="POST",
        )

        try:
            upstream = opener.open(request, timeout=60)
        except urllib.error.HTTPError as err:
            detail = err.read().decode("utf-8", "replace")[:300]
            self.log_message("DeepSeek HTTP %s: %s", err.code, detail)
            self.send_json(err.code, {"error": "DeepSeek 返回错误", "status": err.code})
            return
        except (urllib.error.URLError, TimeoutError) as err:
            self.log_message("DeepSeek 连接失败: %s", err)
            self.send_json(502, {"error": "无法连接 DeepSeek"})
            return

        # HTTP/1.0 下不带 Content-Length，连接关闭即表示流结束
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream; charset=utf-8")
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        try:
            with upstream:
                for line in upstream:
                    self.wfile.write(line)
                    if line.strip():
                        self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError):
            pass  # 用户关掉了对话框


if __name__ == "__main__":
    status = f"已读取 API Key（{BASE_URL} · 模型 {MODEL}）" if API_KEY else "未找到 DEEPSEEK_API_KEY，AI 对话会提示未配置"
    print(f"轻衡 LightBalance 已启动：http://{HOST}:{PORT}/  ·  {status}")
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
