(() => {
  // ---------- 移动端抽屉导航 ----------
  const navToggle = document.getElementById("navToggle");
  const navDrawer = document.getElementById("navDrawer");
  const setDrawer = (open) => {
    if (!navToggle || !navDrawer) return;
    navDrawer.hidden = !open;
    navDrawer.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("nav-open", open);
  };
  if (navToggle && navDrawer) {
    navToggle.addEventListener("click", () => {
      setDrawer(!navDrawer.classList.contains("is-open"));
    });
    navDrawer.addEventListener("click", (e) => {
      if (e.target.closest("a")) setDrawer(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setDrawer(false);
    });
    window.addEventListener("resize", () => {
      if (window.matchMedia("(min-width: 901px)").matches) setDrawer(false);
    });
  }

  // ---------- 下拉通览面板（各页共用注入） ----------
  const navRoot = document.querySelector("header.nav");
  if (navRoot && !document.getElementById("calcMega")) {
    navRoot.insertAdjacentHTML(
      "beforeend",
      `
  <div class="mega mega--calc" id="calcMega" style="--mega-photo:url('https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&amp;fit=crop&amp;w=1600&amp;h=600&amp;q=70')">
    <div class="mega__photo" aria-hidden="true"></div>
    <div class="wrap mega__inner">
      <div class="mega__col">
        <h5 class="mega__title">填写数据</h5>
        <a class="mega__item" href="index.html#calcBody">
          <span class="icon-tile"><svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg></span>
          <span class="mega__text"><b>性别与身体数据</b><small>年龄、身高、体重决定基础代谢</small></span>
        </a>
        <a class="mega__item" href="index.html#calcActivity">
          <span class="icon-tile icon-tile--sun"><svg class="ico" viewBox="0 0 24 24"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg></span>
          <span class="mega__text"><b>日常活动量</b><small>从久坐到重体力，乘出每日总消耗</small></span>
        </a>
      </div>
      <div class="mega__col">
        <h5 class="mega__title">选择方案</h5>
        <a class="mega__item" href="index.html#calcPace">
          <span class="icon-tile"><svg class="ico" viewBox="0 0 24 24"><path d="M12 14l4-4"/><path d="M3.3 19a10 10 0 1 1 17.4 0"/></svg></span>
          <span class="mega__text"><b>减脂强度</b><small>温和、标准、较快，新手选「标准」</small></span>
        </a>
        <a class="mega__item" href="index.html#calcProtein">
          <span class="icon-tile icon-tile--sun"><svg class="ico" viewBox="0 0 24 24"><path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12"/></svg></span>
          <span class="mega__text"><b>蛋白质水平</b><small>每公斤体重 1.6–2.2 g，练力量取高值</small></span>
        </a>
      </div>
      <div class="mega__col">
        <h5 class="mega__title">查看结果</h5>
        <a class="mega__item" href="index.html#result">
          <span class="icon-tile"><svg class="ico" viewBox="0 0 24 24"><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.3 1.6 1 2.5 2 2.5 0-3 0-5.5 1-8Z"/></svg></span>
          <span class="mega__text"><b>每日目标热量</b><small>按你的数据：约 <span id="megaKcal">—</span> 千卡 / 天</small></span>
        </a>
        <a class="mega__item" href="index.html#calcMacros">
          <span class="icon-tile icon-tile--sun"><svg class="ico" viewBox="0 0 24 24"><path d="M21 12A9 9 0 1 1 12 3v9Z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15Z"/></svg></span>
          <span class="mega__text"><b>三大营养素分配</b><small id="megaMacros">蛋白质、碳水、脂肪各多少克</small></span>
        </a>
      </div>
      <a class="mega__all" href="index.html#calc">称一下我的每日目标</a>
    </div>
  </div>

  <div class="mega mega--principles" id="principlesMega" style="--mega-photo:url('https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&amp;fit=crop&amp;w=1600&amp;h=600&amp;q=70')">
    <div class="mega__photo" aria-hidden="true"></div>
    <div class="wrap mega__inner">
      <div class="mega__col">
        <h5 class="mega__title">控制总量</h5>
        <a class="mega__item" href="principles.html#pDeficit">
          <span class="icon-tile"><svg class="ico" viewBox="0 0 24 24"><path d="M3 7l6 6 4-4 8 8"/><path d="M21 11v6h-6"/></svg></span>
          <span class="mega__text"><b>缺口要小而稳</b><small>控制在总消耗的 15%–25%</small></span>
        </a>
        <a class="mega__item" href="principles.html#pLiquid">
          <span class="icon-tile icon-tile--sun"><svg class="ico" viewBox="0 0 24 24"><path d="M5 8h14l-1.5 12a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1Z"/><path d="M10 8l1-5h3"/></svg></span>
          <span class="mega__text"><b>先管液体和油</b><small>奶茶、果汁和炒菜油最容易超标</small></span>
        </a>
      </div>
      <div class="mega__col">
        <h5 class="mega__title">吃对结构</h5>
        <a class="mega__item" href="principles.html#pProtein">
          <span class="icon-tile"><svg class="ico" viewBox="0 0 24 24"><path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12"/></svg></span>
          <span class="mega__text"><b>蛋白质每餐都要有</b><small>每餐 25–40 g，最抗饿也最保肌肉</small></span>
        </a>
        <a class="mega__item" href="principles.html#pVolume">
          <span class="icon-tile icon-tile--sun"><svg class="ico" viewBox="0 0 24 24"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg></span>
          <span class="mega__text"><b>用体积换饱腹感</b><small>蔬果全谷物，同样热量吃得更多</small></span>
        </a>
      </div>
      <div class="mega__col">
        <h5 class="mega__title">生活习惯</h5>
        <a class="mega__item" href="principles.html#pSleep">
          <span class="icon-tile"><svg class="ico" viewBox="0 0 24 24"><path d="M3 19V6M3 15h18v4M21 15v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11.5" r="1.5"/></svg></span>
          <span class="mega__text"><b>睡够，别熬夜</b><small>7 小时是底线，少睡就会多吃</small></span>
        </a>
        <a class="mega__item" href="principles.html#pFlex">
          <span class="icon-tile icon-tile--sun"><svg class="ico" viewBox="0 0 24 24"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8C10.5 4.5 7 5 7.5 8M12 8c1.5-3.5 5-3 4.5 0"/></svg></span>
          <span class="mega__text"><b>留出弹性额度</b><small>每周 1–2 次计划内的放纵</small></span>
        </a>
      </div>
      <a class="mega__all" href="principles.html">查看全部原则</a>
    </div>
  </div>

  <div class="mega mega--foods" id="foodsMega" style="--mega-photo:url('https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&amp;fit=crop&amp;w=1600&amp;h=600&amp;q=70')">
    <div class="mega__photo" aria-hidden="true"></div>
    <div class="wrap mega__inner">
      <div class="mega__col">
        <h5 class="mega__title">要多吃</h5>
        <a class="mega__item" href="foods.html?tab=f1">
          <span class="icon-tile"><svg class="ico" viewBox="0 0 24 24"><path d="M2 12c3-5 9-6 14-2l5-3v10l-5-3c-5 4-11 3-14-2Z"/><path d="M7 11.5h.01"/></svg></span>
          <span class="mega__text"><b>蛋白质</b><small>禽肉瘦肉、水产、蛋奶豆</small></span>
        </a>
        <a class="mega__item" href="foods.html?tab=f2">
          <span class="icon-tile icon-tile--sun"><svg class="ico" viewBox="0 0 24 24"><path d="M12 21V9"/><path d="M12 9c-3 0-4-2-4-5 3 0 4 2 4 5Zm0 0c3 0 4-2 4-5-3 0-4 2-4 5Zm0 6c-3 0-4-2-4-5 3 0 4 2 4 5Zm0 0c3 0 4-2 4-5-3 0-4 2-4 5Z"/></svg></span>
          <span class="mega__text"><b>碳水主食</b><small>全谷物、根茎类、豆类</small></span>
        </a>
      </div>
      <div class="mega__col">
        <h5 class="mega__title">搭配着吃</h5>
        <a class="mega__item" href="foods.html?tab=f3">
          <span class="icon-tile"><svg class="ico" viewBox="0 0 24 24"><path d="M12 7c-2-2-7-1.5-7 4 0 4 3 9 5 9 1 0 1.5-.5 2-.5s1 .5 2 .5c2 0 5-5 5-9 0-5.5-5-6-7-4Z"/><path d="M12 7c0-2 1-3.5 3-4"/></svg></span>
          <span class="mega__text"><b>蔬菜水果</b><small>叶菜随便吃，水果每天 200–350 g</small></span>
        </a>
        <a class="mega__item" href="foods.html?tab=f4">
          <span class="icon-tile icon-tile--sun"><svg class="ico" viewBox="0 0 24 24"><path d="M10 3h4v3l2 3v11a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V9l2-3Z"/><path d="M8 13h8"/></svg></span>
          <span class="mega__text"><b>脂肪与调味</b><small>好脂肪控量，零卡调料解决难吃</small></span>
        </a>
      </div>
      <div class="mega__col">
        <h5 class="mega__title">尽量少买</h5>
        <a class="mega__item" href="foods.html?tab=f5">
          <span class="icon-tile icon-tile--coral"><svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/></svg></span>
          <span class="mega__text"><b>少买为妙</b><small>液体热量、高油加工、伪健康食品</small></span>
        </a>
      </div>
      <a class="mega__all" href="foods.html">查看完整采购清单</a>
    </div>
  </div>

  <div class="mega mega--menu" id="menuMega" style="--mega-photo:url('https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&amp;fit=crop&amp;w=1600&amp;h=600&amp;q=70')">
    <div class="mega__photo" aria-hidden="true"></div>
    <div class="wrap mega__inner">
      <div class="mega__col" data-kcal="1400">
        <h5 class="mega__title">约 1400 千卡 <span class="mega__badge">最接近你</span></h5>
        <a class="mega__item" href="menu.html?tab=m1">
          <span class="icon-tile icon-tile--sun"><svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></span>
          <span class="mega__text"><b>燕麦蛋碗 · 鸡胸糙米碗</b><small>早餐 338 + 午餐 391 千卡</small></span>
        </a>
        <a class="mega__item" href="menu.html?tab=m1">
          <span class="icon-tile"><svg class="ico" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/></svg></span>
          <span class="mega__text"><b>酸奶坚果 · 清蒸鱼配蔬菜</b><small>加餐 197 + 晚餐 347 千卡</small></span>
        </a>
      </div>
      <div class="mega__col" data-kcal="1600">
        <h5 class="mega__title">约 1600 千卡 <span class="mega__badge">最接近你</span></h5>
        <a class="mega__item" href="menu.html?tab=m2">
          <span class="icon-tile icon-tile--sun"><svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></span>
          <span class="mega__text"><b>全麦蛋三明治 · 牛肉藜麦沙拉</b><small>早餐 402 + 午餐 502 千卡</small></span>
        </a>
        <a class="mega__item" href="menu.html?tab=m2">
          <span class="icon-tile"><svg class="ico" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/></svg></span>
          <span class="mega__text"><b>水果酸奶杯 · 虾仁豆腐煲</b><small>加餐 224 + 晚餐 491 千卡</small></span>
        </a>
      </div>
      <div class="mega__col" data-kcal="1900">
        <h5 class="mega__title">约 1900 千卡 <span class="mega__badge">最接近你</span></h5>
        <a class="mega__item" href="menu.html?tab=m3">
          <span class="icon-tile icon-tile--sun"><svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></span>
          <span class="mega__text"><b>高蛋白燕麦碗 · 三文鱼饭</b><small>早餐 582 + 午餐 624 千卡</small></span>
        </a>
        <a class="mega__item" href="menu.html?tab=m3">
          <span class="icon-tile"><svg class="ico" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/></svg></span>
          <span class="mega__text"><b>训练前后补给 · 鸡腿肉土豆盘</b><small>加餐 301 + 晚餐 522 千卡</small></span>
        </a>
      </div>
      <a class="mega__all" href="menu.html">查看完整餐单</a>
    </div>
  </div>

  <div class="mega mega--faq" id="faqMega" style="--mega-photo:url('https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&amp;fit=crop&amp;w=1600&amp;h=600&amp;q=70')">
    <div class="mega__photo" aria-hidden="true"></div>
    <div class="wrap mega__inner">
      <div class="mega__col">
        <h5 class="mega__title">吃什么</h5>
        <a class="mega__item" href="faq.html#carbs">
          <span class="icon-tile"><svg class="ico" viewBox="0 0 24 24"><path d="M3 11h18a9 9 0 0 1-18 0Z"/><path d="M8 7c0-1.2 1-1.8 1-3M12 7c0-1.2 1-1.8 1-3M16 7c0-1.2 1-1.8 1-3"/></svg></span>
          <span class="mega__text"><b>不吃碳水才能瘦得快？</b><small>掉的多是水分，换成粗粮、控住总量就够</small></span>
        </a>
        <a class="mega__item" href="faq.html#clean">
          <span class="icon-tile icon-tile--sun"><svg class="ico" viewBox="0 0 24 24"><path d="M5 19c0-8.3 5.7-14 14-14 0 8.3-5.7 14-14 14Z"/><path d="M5 19l8-8"/></svg></span>
          <span class="mega__text"><b>只吃水煮鸡胸才够「干净」？</b><small>没有「脏」食物，好吃才坚持得下去</small></span>
        </a>
      </div>
      <div class="mega__col">
        <h5 class="mega__title">怎么吃</h5>
        <a class="mega__item" href="faq.html#night">
          <span class="icon-tile"><svg class="ico" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/></svg></span>
          <span class="mega__text"><b>晚上 8 点后吃会变胖？</b><small>胖瘦看全天总热量，不看时钟</small></span>
        </a>
        <a class="mega__item" href="faq.html#plateau">
          <span class="icon-tile icon-tile--sun"><svg class="ico" viewBox="0 0 24 24"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3h6"/></svg></span>
          <span class="mega__text"><b>体重两周没动该少吃吗？</b><small>先排查漏记、睡眠和水肿，再微调 100 千卡</small></span>
        </a>
      </div>
      <div class="mega__col">
        <h5 class="mega__title">补剂与之后</h5>
        <a class="mega__item" href="faq.html#supplements">
          <span class="icon-tile"><svg class="ico" viewBox="0 0 24 24"><path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/></svg></span>
          <span class="mega__text"><b>需要代餐、燃脂剂吗？</b><small>补剂优先级最低，蛋白粉也只是食物</small></span>
        </a>
        <a class="mega__item" href="faq.html#maintain">
          <span class="icon-tile icon-tile--sun"><svg class="ico" viewBox="0 0 24 24"><path d="M5 21V4"/><path d="M5 4h12l-2.5 4L17 12H5"/></svg></span>
          <span class="mega__text"><b>减到目标之后怎么办？</b><small>用 4–6 周「反向饮食」慢慢加回去</small></span>
        </a>
      </div>
      <a class="mega__all" href="faq.html">查看全部误区</a>
    </div>
  </div>
`
    );
  }

  // ---------- 页脚氛围底图（按当前页换图） ----------
  const footerPhotos = {
    calc: "https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=1600&h=700&q=70",
    principles: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1600&h=700&q=70",
    foods: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1600&h=700&q=70",
    menu: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1600&h=700&q=70",
    faq: "https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=1600&h=700&q=70",
    train: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1600&h=700&q=70",
    log: "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=1600&h=700&q=70",
    chat: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1600&h=700&q=70",
  };
  document.querySelectorAll("footer").forEach((footer) => {
    if (footer.querySelector(".footer__bg")) return;
    const page = document.body.dataset.page || "calc";
    const url = footerPhotos[page] || footerPhotos.calc;
    const bg = document.createElement("div");
    bg.className = "footer__bg";
    bg.setAttribute("aria-hidden", "true");
    bg.style.setProperty("--footer-photo", "url('" + url + "')");
    footer.prepend(bg);
  });

  // ---------- 底部浮动快捷菜单 ----------
  if (!document.getElementById("appDock")) {
    const dock = document.createElement("nav");
    dock.className = "dock";
    dock.id = "appDock";
    dock.setAttribute("aria-label", "快捷菜单");
    dock.innerHTML =
      '<div class="dock__bar">' +
      '<a class="dock__item" data-dock="train" href="train.html">' +
      '<span class="dock__label">训练计划</span>' +
      '<span class="dock__icon" aria-hidden="true"><svg class="ico" viewBox="0 0 24 24"><path d="M6.5 9.5v5M17.5 9.5v5M4 11v2M20 11v2M8 12h8M8.5 9.5h-2a1.5 1.5 0 0 0 0 3h2M15.5 9.5h2a1.5 1.5 0 0 1 0 3h-2"/></svg></span>' +
      '<span class="dock__dot" aria-hidden="true"></span></a>' +
      '<a class="dock__item" data-dock="chat" href="chat.html">' +
      '<span class="dock__label">问问 AI</span>' +
      '<span class="dock__icon" aria-hidden="true"><svg class="ico" viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12Z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01"/></svg></span>' +
      '<span class="dock__dot" aria-hidden="true"></span></a>' +
      '<a class="dock__item" data-dock="log" href="log.html">' +
      '<span class="dock__label">今日简记</span>' +
      '<span class="dock__icon" aria-hidden="true"><svg class="ico" viewBox="0 0 24 24"><path d="M8 3h8v18H8z"/><path d="M8 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h2M16 3h2a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-2"/><path d="M10 8h4M10 12h4M10 16h2"/></svg></span>' +
      '<span class="dock__dot" aria-hidden="true"></span></a>' +
      "</div>";
    document.body.appendChild(dock);
    document.body.classList.add("has-dock");

    const items = Array.from(dock.querySelectorAll(".dock__item"));
    const reduceDockMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function setDockScales(hotIndex) {
      items.forEach((item, i) => {
        let scale = 1;
        if (hotIndex >= 0 && !reduceDockMotion.matches) {
          const dist = Math.abs(i - hotIndex);
          if (dist === 0) scale = 1.55;
          else if (dist === 1) scale = 1.22;
        }
        item.style.setProperty("--dock-scale", String(scale));
        item.classList.toggle("is-hot", i === hotIndex);
      });
    }

    function syncDockActive() {
      const page = document.body.dataset.page;
      items.forEach((item) => {
        const on = item.dataset.dock === page;
        item.classList.toggle("is-active", on);
        item.setAttribute("aria-current", on ? "page" : "false");
      });
    }

    dock.addEventListener("pointermove", (e) => {
      const item = e.target.closest(".dock__item");
      if (!item || !dock.contains(item)) return;
      setDockScales(items.indexOf(item));
    });
    dock.addEventListener("pointerleave", () => setDockScales(-1));
    dock.addEventListener("focusin", (e) => {
      const item = e.target.closest(".dock__item");
      if (item) setDockScales(items.indexOf(item));
    });
    dock.addEventListener("focusout", (e) => {
      if (!dock.contains(e.relatedTarget)) setDockScales(-1);
    });

    syncDockActive();
    setDockScales(-1);
  }

  // ---------- 当前页高亮 + 下拉交互 ----------
  const navLinks = document.getElementById("navLinks");
  const navHighlight = document.getElementById("navHighlight");
  if (!navLinks || !navHighlight) return;

  const megaByNav = {
    calc: "calcMega",
    principles: "principlesMega",
    foods: "foodsMega",
    menu: "menuMega",
    faq: "faqMega",
  };

  const navAnchors = Array.from(navLinks.querySelectorAll("a"));
  navAnchors.forEach((a) => {
    const megaId = megaByNav[a.dataset.nav];
    if (!megaId) return;
    a.dataset.mega = megaId;
    a.setAttribute("aria-haspopup", "true");
    a.setAttribute("aria-expanded", "false");
    a.setAttribute("aria-controls", megaId);
  });

  const page = document.body.dataset.page;
  let active =
    navAnchors.find((a) => a.dataset.nav === page) ||
    navAnchors.find((a) => {
      try {
        return new URL(a.href).pathname === location.pathname;
      } catch {
        return false;
      }
    });

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let navAnim = null;
  let navActiveLink = null;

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

  const megaPairs = Array.from(navLinks.querySelectorAll("[data-mega]"))
    .map((trigger) => ({ trigger, panel: document.getElementById(trigger.dataset.mega) }))
    .filter((pair) => pair.panel);
  const pairOf = (node) =>
    node && megaPairs.find((pair) => pair.trigger.contains(node) || pair.panel.contains(node));

  let openPair = null;
  let openTimer;
  let closeTimer;
  let refocusing = false;

  function hidePanel(pair, instant) {
    pair.panel.classList.toggle("is-instant", instant);
    pair.panel.classList.remove("is-open");
    pair.trigger.setAttribute("aria-expanded", "false");
  }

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
    if (sync) moveNavHighlight(active, false);
  }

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
    if (!el) return;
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

    pair.panel.addEventListener("click", (e) => {
      const item = e.target.closest("a");
      if (!item) return;
      closeMega(false);
      moveNavHighlight(pair.trigger, false);

      // 同页锚点：闪一下目标
      try {
        const url = new URL(item.href, location.href);
        if (url.pathname === location.pathname && url.hash) {
          const target = document.querySelector(url.hash);
          if (target && !target.matches("section.block, section.page-hero")) pulse(target);
        }
      } catch (_) {}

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

  // 用本地秤盘读数填充下拉里的热量提示
  try {
    const plan = JSON.parse(localStorage.getItem("lightbalance-plan") || "null");
    if (plan && Number.isFinite(plan.targetKcal)) {
      const kcalEl = document.getElementById("megaKcal");
      const macrosEl = document.getElementById("megaMacros");
      if (kcalEl) kcalEl.textContent = plan.targetKcal;
      if (macrosEl) {
        macrosEl.textContent =
          "蛋白质 " + plan.proteinG + " g · 碳水 " + plan.carbG + " g · 脂肪 " + plan.fatG + " g";
      }
      let best = null;
      let bestDiff = Infinity;
      document.querySelectorAll("#menuMega [data-kcal]").forEach((col) => {
        const diff = Math.abs(Number(col.dataset.kcal) - plan.targetKcal);
        if (diff < bestDiff) { bestDiff = diff; best = col; }
      });
      document.querySelectorAll("#menuMega [data-kcal]").forEach((col) => {
        col.classList.toggle("is-best", col === best);
      });
    }
  } catch (_) {}

  moveNavHighlight(active, false);
  navHighlight.classList.add("is-ready");

  window.addEventListener("resize", () => {
    navActiveLink = null;
    if (openPair) moveNavHighlight(openPair.trigger, false);
    else moveNavHighlight(active, false);
  });

  // 供计算器页实时刷新下拉读数
  window.refreshMegaPlan = function (plan) {
    if (!plan) return;
    const kcalEl = document.getElementById("megaKcal");
    const macrosEl = document.getElementById("megaMacros");
    if (kcalEl) kcalEl.textContent = plan.targetKcal;
    if (macrosEl) {
      macrosEl.textContent =
        "蛋白质 " + plan.proteinG + " g · 碳水 " + plan.carbG + " g · 脂肪 " + plan.fatG + " g";
    }
    let best = null;
    let bestDiff = Infinity;
    document.querySelectorAll("#menuMega [data-kcal]").forEach((col) => {
      const diff = Math.abs(Number(col.dataset.kcal) - plan.targetKcal);
      if (diff < bestDiff) { bestDiff = diff; best = col; }
    });
    document.querySelectorAll("#menuMega [data-kcal]").forEach((col) => {
      col.classList.toggle("is-best", col === best);
    });
  };

  if (window.dietPlan) window.refreshMegaPlan(window.dietPlan);
})();
