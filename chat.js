(() => {
  // 请求格式与 DeepSeek /chat/completions 对齐：{ messages, profile }
  // 后端负责加系统提示词和 API Key，并把 DeepSeek 的 SSE 流原样转发回来
  const ENDPOINT = "/api/chat";
  const MAX_HISTORY = 12;
  const pageMode = document.body.dataset.page === "chat";

  const panel = document.getElementById("chatPanel");
  const log = document.getElementById("chatLog");
  const form = document.getElementById("chatForm");
  const input = document.getElementById("chatInput");
  const sendBtn = document.getElementById("chatSend");
  const chips = document.getElementById("chatChips");
  const contextEl = document.getElementById("chatContext");
  const fab = document.getElementById("chatFab");
  const closeBtn = document.getElementById("chatClose");
  if (!panel || !log || !form || !input || !sendBtn || !chips || !contextEl) return;
  if (!pageMode && (!fab || !closeBtn)) return;

  const history = [];
  let busy = false;
  let greeted = false;
  let controller = null;

  const profile = () => {
    if (window.dietPlan) return window.dietPlan;
    try {
      const plan = JSON.parse(localStorage.getItem("lightbalance-plan") || "null");
      if (plan && Number.isFinite(plan.targetKcal)) {
        window.dietPlan = plan;
        return plan;
      }
    } catch (_) {}
    return null;
  };

  function contextLine() {
    const p = profile();
    return p
      ? "已带上你的目标：" + p.targetKcal + " 千卡 · 蛋白质 " + p.proteinG + " g"
      : "轻衡助手 · 通用饮食问答";
  }

  function scrollToEnd() {
    log.scrollTop = log.scrollHeight;
  }

  function addMessage(role, text) {
    const bubble = document.createElement("div");
    bubble.className = "chat__msg chat__msg--" + role;
    bubble.textContent = text;
    log.appendChild(bubble);
    scrollToEnd();
    return bubble;
  }

  function greet() {
    if (greeted) return;
    greeted = true;
    const p = profile();
    addMessage(
      "assistant",
      p
        ? "你好！我是轻衡助手。秤盘上你的每日目标是 " + p.targetKcal + " 千卡，蛋白质 " +
          p.proteinG + " g、碳水 " + p.carbG + " g、脂肪 " + p.fatG + " g。想问什么都可以，比如怎么搭配三餐、外卖怎么点。"
        : "你好！我是轻衡助手，减脂饮食相关的问题都可以问我。"
    );
  }

  function setOpen(open) {
    if (pageMode) return;
    fab.setAttribute("aria-expanded", String(open));
    fab.classList.toggle("is-hidden", open);
    if (open) {
      contextEl.textContent = contextLine();
      panel.hidden = false;
      requestAnimationFrame(() => panel.classList.add("is-open"));
      greet();
      input.focus();
    } else {
      panel.classList.remove("is-open");
      setTimeout(() => {
        if (!panel.classList.contains("is-open")) panel.hidden = true;
      }, 340);
      fab.focus();
    }
  }

  window.openLightChat = setOpen;

  function setBusy(state) {
    busy = state;
    sendBtn.disabled = state;
    chips.querySelectorAll("button").forEach((b) => (b.disabled = state));
  }

  function noticeFor(status) {
    if (status === 0 || status === 404 || status === 405 || status === 501) {
      return "AI 服务还没接入：后端接口 /api/chat 尚未部署。接好 DeepSeek 后端后，这里就能直接对话。";
    }
    if (status === 503) return "AI 服务还没配置 API Key：在项目根目录的 .env 里填好 DEEPSEEK_API_KEY，然后重启 server.py。";
    if (status === 401 || status === 403) return "DeepSeek API Key 无效，请检查 .env 里的 DEEPSEEK_API_KEY。";
    if (status === 402) return "DeepSeek 账户余额不足，请到 DeepSeek 开放平台充值。";
    if (status === 429) return "提问有点太频繁了，稍等几秒再试。";
    if (status === 502) return "暂时连不上 DeepSeek，请检查网络后再试。";
    return "AI 暂时没有回应（错误码 " + status + "），请稍后再试。";
  }

  async function readReply(res, onText) {
    const type = res.headers.get("content-type") || "";
    if (!type.includes("text/event-stream")) {
      const data = await res.json();
      const text = data.reply ?? data.choices?.[0]?.message?.content ?? "";
      onText(text);
      return text;
    }

    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    let text = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      const lines = buffer.split("\n");
      buffer = lines.pop();
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (data === "[DONE]") return text;
        try {
          const delta = JSON.parse(data).choices?.[0]?.delta?.content;
          if (delta) {
            text += delta;
            onText(text);
          }
        } catch {
          // 忽略心跳等非 JSON 行
        }
      }
    }
    return text;
  }

  async function send(raw) {
    const text = raw.trim();
    if (!text || busy) return;

    setBusy(true);
    input.value = "";
    autosize();
    chips.hidden = true;

    addMessage("user", text);
    history.push({ role: "user", content: text });

    const bubble = addMessage("assistant", "");
    bubble.classList.add("is-typing");
    controller = new AbortController();

    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.slice(-MAX_HISTORY), profile: profile() }),
        signal: controller.signal,
      });
      if (!res.ok) throw Object.assign(new Error("http"), { status: res.status });

      const reply = await readReply(res, (t) => {
        bubble.classList.remove("is-typing");
        bubble.textContent = t;
        scrollToEnd();
      });
      if (!reply) throw Object.assign(new Error("empty"), { status: 502 });
      history.push({ role: "assistant", content: reply });
    } catch (err) {
      if (err.name === "AbortError") {
        bubble.remove();
      } else {
        bubble.classList.add("chat__msg--notice");
        bubble.textContent = noticeFor(err.status ?? 0);
      }
      history.pop();
      chips.hidden = history.length > 0;
    } finally {
      bubble.classList.remove("is-typing");
      controller = null;
      setBusy(false);
      scrollToEnd();
    }
  }

  function autosize() {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 120) + "px";
  }

  if (fab) fab.addEventListener("click", () => setOpen(true));
  if (closeBtn) closeBtn.addEventListener("click", () => setOpen(false));

  panel.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !pageMode) {
      controller?.abort();
      setOpen(false);
    }
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    send(input.value);
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      send(input.value);
    }
  });
  input.addEventListener("input", autosize);

  chips.addEventListener("click", (e) => {
    const chip = e.target.closest("button");
    if (chip) send(chip.textContent);
  });

  if (pageMode) {
    panel.hidden = false;
    panel.classList.add("is-open");
    contextEl.textContent = contextLine();
    greet();
  }
})();
