(() => {
  if (!document.body.classList.contains("page-foods")) return;

  const KEY = "lightbalance-cart";
  const load = () => {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "{}") || {};
    } catch {
      return {};
    }
  };
  const save = (cart) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(cart));
    } catch (_) {}
  };

  let cart = load();

  const bar = document.createElement("div");
  bar.className = "cart-bar";
  bar.innerHTML =
    '<div class="wrap cart-bar__inner">' +
    '<span class="cart-bar__count" id="cartCount">已选 0 项</span>' +
    '<div class="cart-bar__actions">' +
    '<button type="button" class="btn btn--ghost" id="cartCopy">复制清单</button>' +
    '<button type="button" class="btn btn--ghost" id="cartClear">清空</button>' +
    "</div></div>";
  document.body.appendChild(bar);

  const countEl = document.getElementById("cartCount");
  const copyBtn = document.getElementById("cartCopy");
  const clearBtn = document.getElementById("cartClear");

  function itemKey(text) {
    return text.replace(/（.*?）/g, "").replace(/\(.*?\)/g, "").trim();
  }

  function groupOf(li) {
    const h = li.closest(".food")?.querySelector("h4");
    if (!h) return "其他";
    return h.childNodes[0]?.textContent?.trim() || h.textContent.trim();
  }

  function refreshCount() {
    const n = Object.keys(cart).filter((k) => cart[k]).length;
    countEl.textContent = "已选 " + n + " 项";
    bar.classList.toggle("is-active", n > 0);
    copyBtn.disabled = n === 0;
    clearBtn.disabled = n === 0;
  }

  document.querySelectorAll(".food ul li").forEach((li) => {
    const raw = li.textContent.trim();
    if (!raw || li.querySelector("input[type=checkbox]")) return;
    const key = itemKey(raw);
    const group = groupOf(li);
    const avoid = li.closest(".food--avoid");

    const label = document.createElement("label");
    label.className = "cart-check" + (avoid ? " cart-check--avoid" : "");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.dataset.item = key;
    input.dataset.group = group;
    input.dataset.full = raw;
    input.checked = !!cart[key];
    const span = document.createElement("span");
    span.textContent = raw;
    label.append(input, span);
    li.textContent = "";
    li.appendChild(label);

    label.addEventListener("click", (e) => e.stopPropagation());
    input.addEventListener("change", () => {
      if (input.checked) cart[key] = { group, full: raw };
      else delete cart[key];
      save(cart);
      refreshCount();
    });
  });

  copyBtn.addEventListener("click", async () => {
    const buy = {};
    const skip = {};
    Object.values(cart).forEach((v) => {
      if (!v) return;
      const bucket = /液体热量|高油加工|伪健康/.test(v.group) ? skip : buy;
      (bucket[v.group] || (bucket[v.group] = [])).push(v.full);
    });
    const lines = ["【轻衡采购清单】"];
    Object.keys(buy).forEach((g) => {
      lines.push(g + "：" + buy[g].join("、"));
    });
    if (Object.keys(skip).length) {
      lines.push("—— 尽量少买 ——");
      Object.keys(skip).forEach((g) => {
        lines.push(g + "：" + skip[g].join("、"));
      });
    }
    const text = lines.join("\n");
    try {
      await navigator.clipboard.writeText(text);
      copyBtn.textContent = "已复制";
      setTimeout(() => (copyBtn.textContent = "复制清单"), 1600);
    } catch {
      window.prompt("复制下面的清单：", text);
    }
  });

  clearBtn.addEventListener("click", () => {
    cart = {};
    save(cart);
    document.querySelectorAll(".cart-check input").forEach((input) => {
      input.checked = false;
    });
    refreshCount();
  });

  refreshCount();
})();
