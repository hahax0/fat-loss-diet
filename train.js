import { createTrainBody } from "./train-body.js";

const CYCLE = 8;
const STORAGE_KEY = "lightbalance-train-v1";
const GENDER_KEY = "lightbalance-train-gender";

const PARTS = [
  { id: "chest", name: "胸", tip: "卧推 · 飞鸟 · 俯卧撑", color: "var(--blue)" },
  { id: "legs", name: "腿", tip: "深蹲 · 硬拉 · 弓步", color: "var(--mint)" },
  { id: "arms", name: "手臂", tip: "弯举 · 臂屈伸 · 绳索", color: "var(--sun)" },
  { id: "back", name: "背", tip: "划船 · 引体 · 面拉", color: "var(--violet)" },
  { id: "waist", name: "腰腹", tip: "卷腹 · 侧屈 · 平板", color: "var(--ember)" },
];

const board = document.getElementById("trainBoard");
const legend = document.getElementById("trainLegend");
const totalFilledEl = document.getElementById("totalFilled");
const cycleProgressEl = document.getElementById("cycleProgress");
const activePartEl = document.getElementById("activePart");
const figureHint = document.getElementById("figureHint");
const resetBtn = document.getElementById("resetTrain");
const bodyMount = document.getElementById("bodyMount");
const genderSwitch = document.getElementById("genderSwitch");
if (!board || !bodyMount) throw new Error("训练页节点缺失");

function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    const filled = {};
    PARTS.forEach((p) => {
      const n = Number(raw[p.id]);
      filled[p.id] = Number.isFinite(n) ? Math.max(0, Math.min(CYCLE, Math.floor(n))) : 0;
    });
    return filled;
  } catch {
    return Object.fromEntries(PARTS.map((p) => [p.id, 0]));
  }
}

let filled = loadState();
let activeId = PARTS[0].id;

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filled));
}

function totalFilled() {
  return PARTS.reduce((sum, p) => sum + filled[p.id], 0);
}

function minCycle() {
  return Math.min(...PARTS.map((p) => filled[p.id]));
}

const savedGender = localStorage.getItem(GENDER_KEY) === "female" ? "female" : "male";

const body = createTrainBody(bodyMount, {
  getState: () => ({ filled, activeId, cycle: CYCLE }),
  initialGender: savedGender,
});

function setActive(partId, { react = true } = {}) {
  activeId = partId;
  const part = PARTS.find((p) => p.id === partId);
  activePartEl.textContent = part ? part.name : "—";
  figureHint.textContent = part
    ? `练「${part.name}」：${part.tip}`
    : "在左侧点部位或涂格子，右侧模型会跟着高亮";

  board.querySelectorAll(".part-card").forEach((card) => {
    card.classList.toggle("is-active", card.dataset.part === partId);
  });

  if (react) body.reactToLeft();
  else body.syncFromState();
}

function paintCell(partId, index) {
  const current = filled[partId];
  if (index === current && current < CYCLE) {
    filled[partId] = current + 1;
  } else if (index < current) {
    filled[partId] = index;
  } else {
    return;
  }
  save();
  renderBoard();
  setActive(partId);
  updateStats();
}

function checkIn(partId) {
  if (filled[partId] >= CYCLE) {
    setActive(partId);
    return;
  }
  filled[partId] += 1;
  save();
  renderBoard();
  setActive(partId);
  updateStats();
}

function updateStats() {
  totalFilledEl.textContent = String(totalFilled());
  cycleProgressEl.textContent = minCycle() + "/" + CYCLE;
}

function renderLegend() {
  legend.innerHTML = PARTS.map(
    (p) =>
      `<li><i style="background:${p.color}"></i>${p.name} ${filled[p.id]}/${CYCLE}</li>`
  ).join("");
}

function renderBoard() {
  board.innerHTML = PARTS.map((p) => {
    const n = filled[p.id];
    const cells = Array.from({ length: CYCLE }, (_, i) => {
      const filledCls = i < n ? " is-filled" : "";
      const nextCls = i === n ? " is-next" : "";
      return `<button type="button" class="part-cell${filledCls}${nextCls}" data-part="${p.id}" data-index="${i}" aria-label="${p.name} 第 ${i + 1} 格${i < n ? "（已涂）" : ""}"></button>`;
    }).join("");

    return `
      <article class="part-card" data-part="${p.id}">
        <div class="part-card__head">
          <span class="part-card__swatch" data-part="${p.id}" aria-hidden="true"></span>
          <div class="part-card__meta">
            <h2>${p.name}</h2>
            <p>${p.tip} · 已涂 ${n}/${CYCLE}</p>
          </div>
          <button type="button" class="part-card__check" data-check="${p.id}" ${n >= CYCLE ? "disabled" : ""}>
            ${n >= CYCLE ? "本周期已满" : "今日打卡"}
          </button>
        </div>
        <div class="part-cells" role="group" aria-label="${p.name} 周期格子">
          ${cells}
        </div>
      </article>
    `;
  }).join("");

  board.querySelectorAll(".part-card").forEach((card) => {
    card.addEventListener("mouseenter", () => setActive(card.dataset.part));
    card.addEventListener("focusin", () => setActive(card.dataset.part));
  });
  board.querySelectorAll(".part-cell").forEach((btn) => {
    btn.addEventListener("click", () => paintCell(btn.dataset.part, Number(btn.dataset.index)));
  });
  board.querySelectorAll("[data-check]").forEach((btn) => {
    btn.addEventListener("click", () => checkIn(btn.dataset.check));
  });
  board.querySelectorAll(".part-card").forEach((card) => {
    card.classList.toggle("is-active", card.dataset.part === activeId);
  });

  renderLegend();
  body.syncFromState();
}

function applyGender(gender, { persist = true } = {}) {
  body.setGender(gender);
  genderSwitch?.querySelectorAll("[data-gender]").forEach((btn) => {
    const on = btn.dataset.gender === gender;
    btn.classList.toggle("is-active", on);
    btn.setAttribute("aria-pressed", String(on));
  });
  if (persist) localStorage.setItem(GENDER_KEY, gender);
}

genderSwitch?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-gender]");
  if (!btn) return;
  applyGender(btn.dataset.gender);
});

resetBtn?.addEventListener("click", () => {
  if (!confirm("确定清空所有部位的本周期格子？")) return;
  PARTS.forEach((p) => { filled[p.id] = 0; });
  save();
  renderBoard();
  setActive(activeId);
  updateStats();
});

renderBoard();
setActive(activeId, { react: false });
updateStats();
applyGender(savedGender, { persist: false });
