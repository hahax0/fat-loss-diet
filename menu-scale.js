(() => {
  if (!document.body.classList.contains("page-menu")) return;

  const SCALE_KEY = "lightbalance-menu-scale";
  let preferScale = localStorage.getItem(SCALE_KEY) !== "0";

  function readPlan() {
    try {
      const plan = JSON.parse(localStorage.getItem("lightbalance-plan") || "null");
      if (plan && Number.isFinite(plan.targetKcal)) return plan;
    } catch (_) {}
    return null;
  }

  function parseLine(text) {
    let m = text.match(/^(.+?)\s+(\d+(?:\.\d+)?)\s*(g|ml|个|片|根)$/);
    if (m) {
      return {
        name: m[1].trim(),
        amount: parseFloat(m[2]),
        unit: m[3],
        kind: m[3] === "g" || m[3] === "ml" ? "mass" : "count",
      };
    }
    m = text.match(/^(.+?)\s+半个$/);
    if (m) return { name: m[1].trim(), amount: 0.5, unit: "个", kind: "half" };
    m = text.match(/^(.+?)\s+适量$/);
    if (m) return { name: m[1].trim(), amount: null, unit: "适量", kind: "free" };
    return { name: text.trim(), amount: null, unit: "", kind: "free" };
  }

  function formatAmount(amount, unit, kind) {
    if (kind === "free") return unit === "适量" ? "适量" : "";
    if (kind === "half") return amount >= 0.75 ? "1 个" : "半个";
    if (kind === "count") {
      const n = Math.max(1, Math.round(amount));
      return n + " " + unit;
    }
    let next = Math.round(amount);
    // 仅 ≥50 g/ml 凑到 5，避免 42 被抹成 40
    if (next >= 50) next = Math.round(next / 5) * 5;
    return Math.max(next, 1) + " " + unit;
  }

  function scaleAmount(parsed, factor) {
    if (parsed.kind === "free" || parsed.kind === "half" || parsed.kind === "count") {
      return parsed.amount;
    }
    if (parsed.unit === "g" && parsed.amount <= 5) return parsed.amount;
    return parsed.amount * factor;
  }

  function kcalFactorFor(parsed, factor, on) {
    if (!on) return 1;
    if (parsed.kind === "count" || parsed.kind === "half") return 1;
    if (parsed.kind === "mass" && parsed.amount != null && parsed.amount <= 5) return 1;
    return factor;
  }

  // 预处理：给每行挂原始数据
  document.querySelectorAll(".meal--receipt ul li").forEach((li) => {
    const item = li.querySelector(".meal__item");
    const kcalEl = item?.nextElementSibling?.nextElementSibling;
    if (!item || !kcalEl) return;
    const parsed = parseLine(item.textContent.trim());
    const baseKcal = parseFloat(kcalEl.textContent.trim());
    item.dataset.baseText = item.textContent.trim();
    item.dataset.name = parsed.name;
    item.dataset.kind = parsed.kind;
    item.dataset.unit = parsed.unit;
    if (parsed.amount != null) item.dataset.amount = String(parsed.amount);
    kcalEl.classList.add("meal__kcal");
    if (Number.isFinite(baseKcal)) kcalEl.dataset.baseKcal = String(baseKcal);
  });

  document.querySelectorAll(".meal__total em").forEach((em) => {
    const m = em.textContent.match(/(\d+)/);
    if (m) em.dataset.baseTotal = m[1];
  });

  // 顶栏
  const tabs = document.querySelector('[data-tabs="menu"]');
  const bar = document.createElement("div");
  bar.className = "scale-bar";
  bar.innerHTML =
    '<p class="scale-bar__text" id="scaleText">称量后可按你的目标热量自动缩放份量</p>' +
    '<label class="scale-bar__toggle">' +
    '<input type="checkbox" id="scaleToggle" />' +
    "<span>按我的目标缩放</span></label>" +
    '<button type="button" class="btn btn--ghost scale-bar__fill" id="scaleFillLog">记为今日摄入</button>';
  tabs?.insertAdjacentElement("afterend", bar);

  const scaleText = document.getElementById("scaleText");
  const scaleToggle = document.getElementById("scaleToggle");
  const fillBtn = document.getElementById("scaleFillLog");
  scaleToggle.checked = preferScale;

  function activeBaseKcal() {
    const tab = document.querySelector('[data-tabs="menu"] .tab[aria-selected="true"]');
    return tab ? Number(tab.dataset.kcal) : 1400;
  }

  function activePanel() {
    const tab = document.querySelector('[data-tabs="menu"] .tab[aria-selected="true"]');
    return tab ? document.getElementById(tab.dataset.panel) : null;
  }

  function applyScale() {
    const plan = readPlan();
    const base = activeBaseKcal();
    const target = plan?.targetKcal;
    const on = preferScale && target != null && Number.isFinite(target) && base > 0;
    const factor = on ? target / base : 1;

    if (!plan) {
      scaleText.innerHTML =
        '还没称过热量？先去 <a href="index.html#calc">热量计算</a>，回来可按你的目标缩放份量。';
      scaleToggle.disabled = true;
      fillBtn.disabled = true;
    } else if (!on) {
      scaleText.textContent =
        "当前显示 " + base + " 千卡示例原份量。打开开关可按你的 " + target + " 千卡缩放。";
      scaleToggle.disabled = false;
      fillBtn.disabled = false;
    } else {
      scaleText.textContent =
        "已按你的 " + target + " 千卡缩放（基准档 " + base + " · 系数 " + factor.toFixed(2) + "）";
      scaleToggle.disabled = false;
      fillBtn.disabled = false;
    }

    document.querySelectorAll(".meal--receipt ul li").forEach((li) => {
      const item = li.querySelector(".meal__item");
      const kcalEl = li.querySelector(".meal__kcal");
      if (!item || !kcalEl) return;
      const kind = item.dataset.kind;
      const unit = item.dataset.unit;
      const amount = item.dataset.amount != null ? parseFloat(item.dataset.amount) : null;
      const baseKcal = parseFloat(kcalEl.dataset.baseKcal || "0");
      const parsed = { name: item.dataset.name, amount, unit, kind };
      const nextAmt = on ? scaleAmount(parsed, factor) : amount;
      const labelAmt =
        kind === "free"
          ? unit === "适量"
            ? "适量"
            : ""
          : formatAmount(nextAmt, unit, kind);
      item.textContent = labelAmt ? item.dataset.name + " " + labelAmt : item.dataset.baseText;
      const kcalFactor = kcalFactorFor(parsed, factor, on);
      kcalEl.textContent = String(Math.round(baseKcal * kcalFactor));
    });

    document.querySelectorAll(".meal__total em").forEach((em) => {
      const meal = em.closest(".meal");
      let sum = 0;
      meal?.querySelectorAll(".meal__kcal").forEach((k) => {
        sum += parseFloat(k.textContent) || 0;
      });
      em.textContent = Math.round(sum) + " 千卡";
      em.dataset.scaledTotal = String(Math.round(sum));
    });

    window.menuDayTotal = () => {
      const panel = activePanel();
      if (!panel) return 0;
      let sum = 0;
      panel.querySelectorAll(".meal__total em").forEach((em) => {
        sum += parseFloat(em.dataset.scaledTotal || em.dataset.baseTotal || "0") || 0;
      });
      return Math.round(sum);
    };
  }

  scaleToggle.addEventListener("change", () => {
    preferScale = scaleToggle.checked;
    localStorage.setItem(SCALE_KEY, preferScale ? "1" : "0");
    applyScale();
  });

  document.querySelector('[data-tabs="menu"]')?.addEventListener("click", (e) => {
    if (e.target.closest(".tab")) {
      requestAnimationFrame(applyScale);
    }
  });

  fillBtn.addEventListener("click", () => {
    const total = typeof window.menuDayTotal === "function" ? window.menuDayTotal() : 0;
    if (!total) return;
    const today = new Date().toISOString().slice(0, 10);
    let log = [];
    try {
      log = JSON.parse(localStorage.getItem("lightbalance-log") || "[]") || [];
    } catch {
      log = [];
    }
    const idx = log.findIndex((r) => r.date === today);
    const row = { date: today, weight: idx >= 0 ? log[idx].weight : null, intake: total };
    if (idx >= 0) log[idx] = { ...log[idx], ...row };
    else log.push(row);
    log.sort((a, b) => a.date.localeCompare(b.date));
    try {
      localStorage.setItem("lightbalance-log", JSON.stringify(log));
    } catch (_) {}
    fillBtn.textContent = "已记入 " + total + " 千卡";
    setTimeout(() => (fillBtn.textContent = "记为今日摄入"), 1800);
  });

  applyScale();
})();
