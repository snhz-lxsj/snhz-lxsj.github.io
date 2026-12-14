// 完整图鉴页面：目录分页，详情按条读取，和攻略推荐分开维护。
(() => {
  "use strict";
  const { esc, imgTag, openModal, normalize, versionPageLinks } = window.SNVX_UI;
  const data = window.SNVX_CATALOG;
  const params = new URLSearchParams(location.search);
  const requested = params.get("category") || "hero";
  const category = Object.hasOwn(data.categories, requested) ? requested : "hero";
  const labels = { hero: "武将图鉴", mount: "超凡者图鉴", soul: "英魂图鉴", talent: "天赋图鉴" };
  const descriptions = {
    hero: "收录全部已投放武将，按品质、阵营筛选，查询基础成长、普通技能、命轮、樱花、威能、情章与同心技能。",
    mount: "查询超凡者的完整星级技能、基础属性、强化成长、突破与记忆节点。搭配建议在攻略栏目。",
    soul: "按英魂套装归类，查看套装技能及不同品质、星级、部位的属性。",
    talent: "查询龙魂天赋的技能变体及解锁等级，包含穿石、神空、大巧不工、生死彼岸、万里江河。",
  };
  // 英魂图标加圆形遮边框，统一收齐原图边缘；原始图片保留。
  const catalogIcon = (src, cls, alt) =>
    category === "soul" && src
      ? `<span class="${cls} soul-icon-frame">${imgTag(src, "soul-icon-art", alt)}</span>`
      : imgTag(src, cls, alt);
  const entries = data.categories[category];
  let query = params.get("q") || "",
    tag = params.get("tag") || "all",
    current = 1;
  const pageSize = 48,
    cache = new Map();
  const tags =
    category === "hero"
      ? ["R", "SR", "SSR", "UR", "UR+", "PUR", "MR"]
      : category === "talent"
        ? ["龙魂天赋", "第四槽天赋", "进阶天赋", "未命名配置"]
        : [];
  const $ = (s) => document.querySelector(s);
  $("#content").innerHTML = `
    <section class="page-hero catalog-page-hero" data-mark="鉴">
      <div class="eyebrow">图鉴 · 资料查询</div><h1 class="hero-title">${labels[category]}</h1>
      <p class="hero-desc">${descriptions[category]}</p>
    </section>
    <nav class="catalog-category-nav" aria-label="图鉴分类">
      ${[
        ["hero", "武将"],
        ["weapon", "专武"],
        ["mount", "超凡者"],
        ["soul", "英魂"],
        ["talent", "天赋"],
      ]
        .map(
          ([key, label]) =>
            `<a class="${key === category ? "active" : ""}" ${key === category ? 'aria-current="page"' : ""} href="${key === "weapon" ? "weapon.html" : "catalog.html?category=" + key}">${label}<small>${key === "weapon" ? window.SNVX_WEAPONS.entries.length : data.categories[key].length}</small></a>`,
        )
        .join("")}
    </nav>
    <div class="catalog-controls">
      <label class="search-box"><span class="s-icon">⌕</span><input type="search" id="catalogSearch" placeholder="搜索名称 / ID / 品质 / 阵营…" aria-label="搜索图鉴" value="${esc(query)}" autocomplete="off"><button class="s-clear" type="button" id="catalogClear" aria-label="清空图鉴搜索">×</button></label>
      ${tags.length ? `<label class="catalog-select">${category === "hero" ? "品质" : "类型"}<select id="catalogTag"><option value="all">全部</option>${tags.map((t) => `<option value="${t}" ${tag === t ? "selected" : ""}>${t === "未命名配置" ? "未命名天赋" : t}${["MR", "PUR"].includes(t) ? "（玩家定制）" : ""}</option>`).join("")}</select></label>` : ""}
      ${category === "hero" ? `<label class="catalog-select">排序<select id="catalogSort"><option value="quality">品质优先</option><option value="latest">图鉴顺序 · 最新在前</option><option value="name">名称</option></select></label>` : ""}
    </div>
    <div class="catalog-result-line"><p id="catalogCount" role="status" aria-live="polite"></p><span>点击条目查详细资料</span></div>
    <div class="encyclopedia-grid" id="catalogGrid"></div>
    <div class="catalog-pagination" id="catalogPagination" aria-label="图鉴分页"></div>
    <p class="catalog-source-note">武将和超凡者只收录已推出的角色。部分早期英魂和天赋目前可能无法获得。技能效果以实战为准。</p>`;
  const filtered = () => {
    const tokens = normalize(query).split(/\s+/).filter(Boolean);
    let result = entries.filter(
      (e) =>
        (tag === "all" || e.tags.includes(tag)) &&
        tokens.every((t) => normalize([e.name, e.id, e.subtitle, ...e.tags].join(" ")).includes(t)),
    );
    if (category === "hero") {
      const sort = $("#catalogSort")?.value;
      if (sort === "latest") result.sort((a, b) => b.sort - a.sort);
      else if (sort === "name") result.sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
      else {
        const order = ["MR", "PUR", "UR+", "UR", "SSR", "SR", "R", "N"];
        result.sort(
          (a, b) => order.indexOf(a.tags[0]) - order.indexOf(b.tags[0]) || b.sort - a.sort,
        );
      }
    }
    return result;
  };
  function render(scroll = false) {
    const result = filtered(),
      pages = Math.max(1, Math.ceil(result.length / pageSize));
    current = Math.min(current, pages);
    const slice = result.slice((current - 1) * pageSize, current * pageSize);
    $("#catalogCount").textContent =
      `找到 ${result.length} / ${entries.length} ${category === "hero" ? "位" : category === "soul" ? "类" : "项"}${result.length ? ` · 第 ${(current - 1) * pageSize + 1}～${Math.min(current * pageSize, result.length)} 项` : ""}`;
    $("#catalogGrid").innerHTML =
      slice
        .map(
          (
            e,
          ) => `<button class="encyclopedia-card" type="button" data-catalog-id="${esc(e.id)}" aria-label="查看${esc(e.name)}的资料">
      ${catalogIcon(e.icon, "encyclopedia-icon", e.name)}<span class="encyclopedia-body"><strong>${esc(e.name)}</strong><span class="encyclopedia-tags">${e.tags.map((t) => `<small>${esc(t === "未命名配置" ? "未命名天赋" : t)}</small>`).join("")}</span><span class="encyclopedia-subtitle">${esc(e.subtitle.replace("部位模板", "部位组合").replace("条配置", "条记录"))}</span></span><span class="encyclopedia-arrow" aria-hidden="true">›</span></button>`,
        )
        .join("") ||
      '<div class="empty-state"><b>没有找到匹配资料</b><p>缩短关键词或切换分类试试。</p><button class="btn ghost" id="catalogReset" type="button">清除筛选</button></div>';
    $("#catalogPagination").innerHTML =
      pages > 1
        ? `<button type="button" class="btn ghost" data-page="${current - 1}" ${current === 1 ? "disabled" : ""}>上一页</button><label>第 <select id="catalogPage" aria-label="跳转到页码">${Array.from({ length: pages }, (_, i) => `<option value="${i + 1}" ${i + 1 === current ? "selected" : ""}>${i + 1}</option>`).join("")}</select> / ${pages} 页</label><button type="button" class="btn ghost" data-page="${current + 1}" ${current === pages ? "disabled" : ""}>下一页</button>`
        : "";
    const url = new URL(location.href);
    url.searchParams.set("category", category);
    for (const [k, v] of [
      ["q", query],
      ["tag", tag !== "all" ? tag : ""],
    ])
      v ? url.searchParams.set(k, v) : url.searchParams.delete(k);
    history.replaceState(null, "", url);
    if (scroll) $(".catalog-controls").scrollIntoView({ block: "start", behavior: "instant" });
  }
  $("#catalogSearch").addEventListener("input", (e) => {
    query = e.target.value;
    current = 1;
    render();
  });
  $("#catalogClear").addEventListener("click", () => {
    query = "";
    $("#catalogSearch").value = "";
    current = 1;
    render();
    $("#catalogSearch").focus();
  });
  $("#catalogTag")?.addEventListener("change", (e) => {
    tag = e.target.value;
    current = 1;
    render();
  });
  $("#catalogSort")?.addEventListener("change", () => {
    current = 1;
    render();
  });
  $("#catalogPagination").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-page]");
    if (b) {
      current = +b.dataset.page;
      render(true);
    }
  });
  $("#catalogPagination").addEventListener("change", (e) => {
    current = +e.target.value;
    render(true);
  });
  $("#catalogGrid").addEventListener("click", (e) => {
    const b = e.target.closest("[data-catalog-id]");
    if (b) openEntry(b.dataset.catalogId);
    if (e.target.closest("#catalogReset")) {
      query = "";
      tag = "all";
      $("#catalogSearch").value = "";
      if ($("#catalogTag")) $("#catalogTag").value = "all";
      current = 1;
      render();
    }
  });
  function detailHTML(p) {
    return window.SNVX_PROFILE_DETAILS.render(p, category);
  }
  async function openEntry(id) {
    const entry = entries.find((e) => String(e.id) === String(id));
    if (!entry) return;
    openModal(
      '<div class="catalog-detail-body" role="status">正在读取' + esc(entry.name) + "的资料…</div>",
    );
    const body = $(".catalog-detail-body");
    $("#detailModal .modal-panel").setAttribute(
      "aria-label",
      entry.name + " · " + labels[category],
    );
    const load = async () => {
      body.textContent = "正在读取" + entry.name + "的资料…";
      try {
        if (!cache.has(id)) {
          const response = await fetch(`data/catalog/${category}/${encodeURIComponent(id)}.json`);
          if (!response.ok) throw Error("暂时无法读取资料（" + response.status + "）");
          cache.set(id, await response.json());
        }
        if (!body.isConnected) return;
        const p = cache.get(id);
        body.removeAttribute("role");
        body.innerHTML = detailHTML(p);
        window.SNVX_PROFILE_DETAILS.bind(body, p);
      } catch (error) {
        if (body.isConnected) {
          body.innerHTML = `<p>${esc(error.message)}</p><button class="btn ghost" id="catalogRetry" type="button">重新读取</button>`;
          $("#catalogRetry").addEventListener("click", load);
        }
      }
    };
    await load();
  }
  render();
  versionPageLinks();
  if (params.get("id")) openEntry(params.get("id"));
})();
