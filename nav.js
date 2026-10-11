(() => {
  // ---------- 顶部菜单滑动高亮 ----------
  const navLinks = document.getElementById("navLinks");
  const navHighlight = document.getElementById("navHighlight");
  if (!navLinks || !navHighlight) return;

  const navAnchors = Array.from(navLinks.querySelectorAll("a"));
  const onThisPage = (a) => a.pathname === location.pathname;
  const sectionLinks = navAnchors.filter(
    (a) => a.hash && onThisPage(a) && document.querySelector(a.hash)
  );
  const sections = sectionLinks.map((a) => document.querySelector(a.hash));
  const pageLink = navAnchors.find((a) => !a.hash && onThisPage(a));

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let navActiveLink = null;
  let navAnim = null;

  function boxOf(el) {
    const r = el.getBoundingClientRect();
    const w = navLinks.getBoundingClientRect();
    return { x: r.left - w.left, y: r.top - w.top, w: r.width, h: r.height };
  }

  function frameOf(b) {
    return {
      transform: "translate(" + b.x + "px, " + b.y + "px)",
      width: b.w + "px",
      height: b.h + "px",
    };
  }

  function moveNavHighlight(link, animate = true) {
    if (!link) return;
    const to = boxOf(link);
    const sameLink = link === navActiveLink;
    navActiveLink = link;
    navAnchors.forEach((a) => a.classList.toggle("is-active", a === link));

    if (sameLink && navAnim) return;
    const from = boxOf(navHighlight);
    if (navAnim) navAnim.cancel();
    navAnim = null;
    Object.assign(navHighlight.style, frameOf(to));

    if (!animate || sameLink || reduceMotion.matches || !from.w) return;

    // 拉伸阶段：前沿先冲到目标，同时包住两项之间的空间，并略微长高
    const left = Math.min(from.x, to.x);
    const right = Math.max(from.x + from.w, to.x + to.w);
    const grow = Math.max(from.h, to.h) * 0.16;
    const top = Math.min(from.y, to.y) - grow / 2;
    const stretch = { x: left, y: top, w: right - left, h: Math.max(from.h, to.h) + grow };

    navAnim = navHighlight.animate(
      [
        { ...frameOf(from), offset: 0, easing: "cubic-bezier(0.5, 0, 0.3, 1)" },
        { ...frameOf(stretch), offset: 0.42, easing: "cubic-bezier(0.35, 1.3, 0.5, 1)" },
        { ...frameOf(to), offset: 1 },
      ],
      { duration: 680 }
    );
    navAnim.onfinish = () => { navAnim = null; };
  }

  function currentLink() {
    if (pageLink) return pageLink;
    if (!sectionLinks.length) return navAnchors[0];
    const pos = window.scrollY + 140;
    let current = sectionLinks[0];
    sections.forEach((s, i) => {
      if (s.offsetTop <= pos) current = sectionLinks[i];
    });
    // 滚到页底时强制选最后一个区块
    if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 4) {
      current = sectionLinks[sectionLinks.length - 1];
    }
    return current;
  }

  // ---------- 下拉通览面板 ----------
  const megaPairs = Array.from(navLinks.querySelectorAll("[data-mega]"))
    .map((trigger) => ({ trigger, panel: document.getElementById(trigger.dataset.mega) }))
    .filter((pair) => pair.panel);
  const pairOf = (node) =>
    node && megaPairs.find((pair) => pair.trigger.contains(node) || pair.panel.contains(node));

  let openPair = null;
  let openTimer;
  let closeTimer;
  let refocusing = false;
  let navScrollTimer;
  let navClickLockUntil = 0;

  function syncHighlight(animate = true) {
    if (openPair) return;
    moveNavHighlight(currentLink(), animate);
  }

  function hidePanel(pair, instant) {
    pair.panel.classList.toggle("is-instant", instant);
    pair.panel.classList.remove("is-open");
    pair.trigger.setAttribute("aria-expanded", "false");
  }

  // 已有面板展开时切到别的菜单项，直接原地换内容，不再收起又落下
  function openMega(pair) {
    clearTimeout(openTimer);
    clearTimeout(closeTimer);
    if (openPair === pair) return;
    const switching = Boolean(openPair);
    if (openPair) hidePanel(openPair, true);
    openPair = pair;
    pair.panel.classList.toggle("is-instant", switching);
    pair.panel.classList.add("is-open");
    pair.trigger.setAttribute("aria-expanded", "true");
    moveNavHighlight(pair.trigger);
  }

  function closeMega(sync = true) {
    clearTimeout(openTimer);
    clearTimeout(closeTimer);
    if (!openPair) return;
    hidePanel(openPair, false);
    openPair = null;
    if (sync) syncHighlight();
  }

  // 鼠标从菜单项移到面板要穿过导航栏下沿，留一点关闭延迟
  function scheduleOpen(pair) {
    clearTimeout(closeTimer);
    clearTimeout(openTimer);
    openTimer = setTimeout(() => openMega(pair), openPair ? 0 : 60);
  }

  function scheduleClose() {
    clearTimeout(openTimer);
    clearTimeout(closeTimer);
    closeTimer = setTimeout(closeMega, 220);
  }

  function pulse(el) {
    el.classList.remove("is-pulse");
    void el.offsetWidth;
    el.classList.add("is-pulse");
    el.addEventListener("animationend", () => el.classList.remove("is-pulse"), { once: true });
  }

  megaPairs.forEach((pair) => {
    [pair.trigger, pair.panel].forEach((el) => {
      el.addEventListener("mouseenter", () => scheduleOpen(pair));
      el.addEventListener("mouseleave", scheduleClose);
      el.addEventListener("focusin", () => { if (!refocusing) openMega(pair); });
      el.addEventListener("focusout", (e) => { if (!pairOf(e.relatedTarget)) closeMega(); });
    });

    // 点了面板里的条目：收起面板、切到对应标签页，并让目标闪一下
    pair.panel.addEventListener("click", (e) => {
      const item = e.target.closest("a");
      if (!item) return;
      navClickLockUntil = performance.now() + 900;
      closeMega(false);
      moveNavHighlight(pair.trigger);
      if (item.dataset.tab) {
        const tab = document.querySelector('.tab[data-panel="' + item.dataset.tab + '"]');
        if (tab) { tab.click(); pulse(tab); }
      } else {
        const target = item.hash && document.querySelector(item.hash);
        if (target && !target.matches("section")) pulse(target);
      }
      if (pair.panel.contains(document.activeElement)) document.activeElement.blur();
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !openPair) return;
    const { trigger, panel } = openPair;
    const hadFocus = panel.contains(document.activeElement);
    closeMega();
    if (!hadFocus) return;
    refocusing = true;
    trigger.focus();
    refocusing = false;
  });

  // 点击菜单后平滑滚动途中会经过其它区块，期间不让滚动位置抢走高亮
  window.addEventListener("scroll", () => {
    clearTimeout(navScrollTimer);
    const wait = Math.max(60, navClickLockUntil - performance.now());
    navScrollTimer = setTimeout(syncHighlight, wait);
  }, { passive: true });

  window.addEventListener("resize", () => {
    navActiveLink = null;
    if (openPair) moveNavHighlight(openPair.trigger, false);
    else syncHighlight(false);
  });

  navLinks.addEventListener("click", (e) => {
    const link = e.target.closest("a");
    if (!link || !sectionLinks.includes(link)) return;
    navClickLockUntil = performance.now() + 900;
    closeMega(false);
    moveNavHighlight(link);
  });

  moveNavHighlight(currentLink(), false);
  navHighlight.classList.add("is-ready");
})();

