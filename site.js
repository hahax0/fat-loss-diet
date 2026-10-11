(() => {
  function activateTab(tab) {
    if (!tab) return;
    const group = tab.closest("[data-tabs]");
    if (!group) return;
    group.querySelectorAll(".tab").forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on));
      const panel = document.getElementById(t.dataset.panel);
      if (panel) panel.hidden = !on;
    });
  }

  document.querySelectorAll("[data-tabs]").forEach((group) => {
    group.addEventListener("click", (e) => {
      const tab = e.target.closest(".tab");
      if (!tab) return;
      activateTab(tab);
    });
  });

  // 支持 foods.html?tab=f1 / menu.html?tab=m2 从下拉菜单直达
  const tabId = new URLSearchParams(location.search).get("tab");
  if (tabId) {
    activateTab(document.querySelector('.tab[data-panel="' + tabId + '"]'));
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12 }
  );
  document.querySelectorAll(".reveal").forEach((n) => observer.observe(n));

  // 食材 / 餐单：点击翻转看图
  document.querySelectorAll(".flip").forEach((card) => {
    const back = card.querySelector(".flip__face--back");
    const setFlipped = (on) => {
      card.classList.toggle("is-flipped", on);
      card.setAttribute("aria-pressed", String(on));
      if (back) back.setAttribute("aria-hidden", String(!on));
    };
    card.addEventListener("click", (e) => {
      if (e.target.closest("label, input, button, a")) return;
      setFlipped(!card.classList.contains("is-flipped"));
    });
    card.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      if (e.target.closest("label, input, button, a")) return;
      e.preventDefault();
      setFlipped(!card.classList.contains("is-flipped"));
    });
  });

  // 切换标签时收起已翻开的卡片，避免隐藏面板里状态乱掉
  document.querySelectorAll("[data-tabs]").forEach((group) => {
    group.addEventListener("click", (e) => {
      if (!e.target.closest(".tab")) return;
      document.querySelectorAll(".flip.is-flipped").forEach((card) => {
        card.classList.remove("is-flipped");
        card.setAttribute("aria-pressed", "false");
        const back = card.querySelector(".flip__face--back");
        if (back) back.setAttribute("aria-hidden", "true");
      });
    });
  });
})();
