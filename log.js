(() => {
  const root = document.getElementById("dailyLog");
  if (!root) return;

  const KEY = "lightbalance-log";
  const dateEl = document.getElementById("logDate");
  const weightEl = document.getElementById("logWeight");
  const intakeEl = document.getElementById("logIntake");
  const saveBtn = document.getElementById("logSave");
  const fillMenuBtn = document.getElementById("logFillMenu");
  const noteEl = document.getElementById("logNote");
  const chartEl = document.getElementById("logChart");

  const today = new Date().toISOString().slice(0, 10);
  if (dateEl) dateEl.value = today;

  function load() {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "[]") || [];
    } catch {
      return [];
    }
  }
  function save(rows) {
    try {
      localStorage.setItem(KEY, JSON.stringify(rows));
    } catch (_) {}
  }

  function upsert(row) {
    const rows = load();
    const i = rows.findIndex((r) => r.date === row.date);
    if (i >= 0) rows[i] = { ...rows[i], ...row };
    else rows.push(row);
    rows.sort((a, b) => a.date.localeCompare(b.date));
    save(rows);
    return rows;
  }

  function loadDay(date) {
    const row = load().find((r) => r.date === date);
    weightEl.value = row?.weight != null ? row.weight : "";
    intakeEl.value = row?.intake != null ? row.intake : "";
  }

  function planTarget() {
    try {
      const plan = JSON.parse(localStorage.getItem("lightbalance-plan") || "null");
      return plan?.targetKcal || null;
    } catch {
      return null;
    }
  }

  function drawChart(rows) {
    if (!chartEl) return;
    const slice = rows.slice(-14);
    const w = 560;
    const h = 160;
    const pad = 28;
    if (!slice.length) {
      chartEl.innerHTML =
        '<p class="log-chart__empty">还没有记录。先填今天的体重或摄入，点保存。</p>';
      return;
    }

    const weights = slice.map((r) => r.weight).filter((v) => v != null && Number.isFinite(v));
    const intakes = slice.map((r) => r.intake).filter((v) => v != null && Number.isFinite(v));
    const wMin = weights.length ? Math.min(...weights) - 0.5 : 0;
    const wMax = weights.length ? Math.max(...weights) + 0.5 : 1;
    const iMin = intakes.length ? Math.min(...intakes, planTarget() || Infinity) * 0.92 : 0;
    const iMax = intakes.length ? Math.max(...intakes, planTarget() || 0) * 1.08 : 1;

    const xAt = (idx) => pad + (idx / Math.max(slice.length - 1, 1)) * (w - pad * 2);
    const yW = (v) => h - pad - ((v - wMin) / (wMax - wMin || 1)) * (h - pad * 2);
    const yI = (v) => h - pad - ((v - iMin) / (iMax - iMin || 1)) * (h - pad * 2);

    const poly = (vals, yFn, stroke) => {
      const pts = [];
      slice.forEach((r, idx) => {
        const v = vals === "weight" ? r.weight : r.intake;
        if (v == null || !Number.isFinite(v)) return;
        pts.push(xAt(idx) + "," + yFn(v));
      });
      if (pts.length < 2) return "";
      return '<polyline fill="none" stroke="' + stroke + '" stroke-width="2.5" points="' + pts.join(" ") + '" />';
    };

    let targetLine = "";
    const target = planTarget();
    if (target != null && intakes.length) {
      const y = yI(target);
      targetLine =
        '<line x1="' +
        pad +
        '" y1="' +
        y +
        '" x2="' +
        (w - pad) +
        '" y2="' +
        y +
        '" stroke="currentColor" stroke-dasharray="4 4" opacity=".35" />' +
        '<text x="' +
        (w - pad) +
        '" y="' +
        (y - 4) +
        '" text-anchor="end" font-size="11" fill="currentColor" opacity=".55">目标 ' +
        target +
        "</text>";
    }

    chartEl.innerHTML =
      '<svg class="log-chart__svg" viewBox="0 0 ' +
      w +
      " " +
      h +
      '" role="img" aria-label="近 14 天体重与摄入趋势">' +
      targetLine +
      poly("intake", yI, "var(--blue)") +
      poly("weight", yW, "var(--ember)") +
      "</svg>" +
      '<div class="log-chart__legend"><span><i style="background:var(--ember)"></i>体重</span>' +
      "<span><i style=\"background:var(--blue)\"></i>摄入</span></div>";

    const lastW = [...slice].reverse().find((r) => r.weight != null);
    const firstW = slice.find((r) => r.weight != null);
    const avgI = intakes.length
      ? Math.round(intakes.reduce((a, b) => a + b, 0) / intakes.length)
      : null;
    let note = "近 " + slice.length + " 天";
    if (avgI != null) note += " · 均摄入 " + avgI + " 千卡";
    if (firstW && lastW && firstW !== lastW) {
      const d = (lastW.weight - firstW.weight).toFixed(1);
      note += " · 体重 " + (d > 0 ? "+" : "") + d + " kg";
    }
    if (target != null) note += " · 目标 " + target + " 千卡";
    noteEl.textContent = note;
  }

  dateEl?.addEventListener("change", () => loadDay(dateEl.value));
  loadDay(dateEl.value);
  drawChart(load());

  saveBtn?.addEventListener("click", () => {
    const date = dateEl.value || today;
    const weight = weightEl.value === "" ? null : parseFloat(weightEl.value);
    const intake = intakeEl.value === "" ? null : parseFloat(intakeEl.value);
    if (weight == null && intake == null) {
      noteEl.textContent = "请至少填写体重或摄入之一。";
      return;
    }
    const rows = upsert({
      date,
      weight: Number.isFinite(weight) ? weight : null,
      intake: Number.isFinite(intake) ? Math.round(intake) : null,
    });
    drawChart(rows);
    noteEl.textContent = "已保存 " + date + " 的记录。";
  });

  fillMenuBtn?.addEventListener("click", () => {
    // 若刚从餐单页记过，直接读今日 log；否则提示去餐单
    const row = load().find((r) => r.date === (dateEl.value || today));
    if (row?.intake != null) {
      intakeEl.value = row.intake;
      noteEl.textContent = "已填入今日已记录的餐单合计 " + row.intake + " 千卡。可再点保存。";
      return;
    }
    noteEl.innerHTML =
      '还没有餐单合计。去 <a href="menu.html">一日餐单</a> 点「记为今日摄入」，再回来。';
  });
})();
