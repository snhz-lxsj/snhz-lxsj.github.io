// 页面显示代码。常改文字可搜索：首页文字修改区、PVP／PVE分组、英魂和天赋。
(() => {
  "use strict";

  const D = window.SNVX;
  D.weapons = window.SNVX_WEAPONS;
  const powerGuide = document.body.dataset.page === "index" && new URLSearchParams(location.search).get("guide") === "power";
  const page = powerGuide ? "power" : document.body.dataset.page || "index";
  if (powerGuide) {
    document.body.dataset.page = page;
    document.title = "威能转血与命轮速查 | 少女回战攻略站";
  }
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const esc = (v) =>
    String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  // 顶部分类：攻略是推荐与搭配；图鉴是配置资料查询。
  const TIER_NAV = [
    ["pvp", "PVP 节奏榜", "pvp.html", "对战定位与推荐"],
    ["pve", "PVE 节奏榜", "pve.html", "推图岗位与搭配"],
  ];
  const GUIDE_NAV = [
    ["gameplay", "玩法入门", "gameplay.html", "盟战、龙脉与赛季玩法一步一步看"],
    ["power", "威能转血攻略", "index.html?guide=power", "看哪些加成能给队友加血"],
    ["longmai", "各类武将技能加成", "longmai.html", "无需上阵的资源与属性加成"],
    ["yinghun", "英魂／天赋搭配", "yinghun.html", "精选英魂与第四槽天赋建议"],
    ["mount", "超凡者推荐", "mount.html", "效果与适用对象"],
  ];
  const CATALOG_NAV = [
    ["catalog-hero", "武将图鉴", "catalog.html?category=hero", "全部已投放武将及技能"],
    ["weapon", "专武图鉴", "weapon.html", "各星级属性与契约技能"],
    ["catalog-mount", "超凡者图鉴", "catalog.html?category=mount", "星级、属性、技能与记忆"],
    ["catalog-soul", "英魂图鉴", "catalog.html?category=soul", "套装技能和各部位属性"],
    ["catalog-talent", "天赋图鉴", "catalog.html?category=talent", "龙魂天赋及技能变体"],
  ];
  const NAV = [["index", "首页", "index.html"], ...CATALOG_NAV, ...GUIDE_NAV, ...TIER_NAV];
  const activePage =
    page === "catalog"
      ? "catalog-" + (new URLSearchParams(location.search).get("category") || "hero")
      : page;
  function closeNavigation() {
    const nav = $("#mainNav"),
      toggle = $("#navToggle");
    nav?.classList.remove("open");
    $$(".nav-group[open]").forEach((el) => (el.open = false));
    if (toggle) {
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "打开菜单");
      toggle.textContent = "☰";
    }
  }

  const siteRevision = document.querySelector('meta[name="site-revision"]')?.content || "20261210g";
  const sitePages = new Set(NAV.map(([, , href]) => href.split("?")[0]));
  function versionPageLinks(root = document) {
    $$("a[href]", root).forEach((link) => {
      const href = link.getAttribute("href");
      if (!href || href.startsWith("#")) return;
      const url = new URL(href, location.href);
      const filename = url.pathname.split("/").pop();
      if (url.origin !== location.origin || !sitePages.has(filename)) return;
      url.searchParams.set("v", siteRevision);
      link.setAttribute("href", filename + url.search + url.hash);
    });
  }

  const state = {
    query: "",
    section: "all",
    type: "all",
    heroes: [],
    searchIndex: [],
    activeSearch: 0,
  };

  /* ---------------- chrome ---------------- */
  function renderChrome() {
    const header = $("#site-header");
    if (header) {
      header.className = "site-header";
      header.innerHTML = /* HTML */ ` <div class="header-inner">
        <a class="brand" href="index.html" aria-label="少女回战攻略站首页">
          <span class="brand-mark">少</span>
          <span class="brand-text"><strong>少女回战</strong><small>GUIDE ARCHIVE</small></span>
        </a>
        <nav class="main-nav" id="mainNav" aria-label="主导航">
          <a href="index.html" ${page === "index" ? 'class="active" aria-current="page"' : ""}
            >首页</a
          >
          ${[
            ["图鉴", CATALOG_NAV, "查完整资料"],
            ["攻略", GUIDE_NAV, "推荐怎么用"],
          ]
            .map(
              ([title, items, note]) => `
            <details class="nav-group ${items.some(([id]) => id === activePage) ? "has-active" : ""}">
              <summary>${title}<svg class="nav-chevron" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="m4 6 4 4 4-4" /></svg></summary>
              <div class="nav-dropdown"><p>${note}</p>${items
                .map(
                  ([id, label, href, description]) => `
                <a href="${href}" class="${id === activePage ? "active" : ""}" ${id === activePage ? 'aria-current="page"' : ""}>
                  <strong>${label}</strong><small>${description}</small>
                </a>`,
                )
                .join("")}</div>
            </details>`,
            )
            .join("")}
          ${TIER_NAV.map(
            ([id, label, href]) =>
              `<a href="${href}" class="${id === activePage ? "active" : ""}" ${id === activePage ? 'aria-current="page"' : ""}>${label}</a>`,
          ).join("")}
        </nav>
        <button class="search-trigger" id="searchTrigger" type="button" aria-label="全站搜索">
          <span class="search-ico">⌕</span><span class="search-label">搜索武将 / 搭配</span
          ><kbd>/</kbd>
        </button>
        <a
          class="community-link"
          href="${esc(D.meta.community.url)}"
          target="_blank"
          rel="noopener noreferrer"
          title="点击加入群聊【${esc(D.meta.community.name)}】"
          aria-label="加入QQ群：${esc(D.meta.community.name)}"
          ><span>交流群</span><span class="community-arrow" aria-hidden="true">↗</span></a
        >
        <button
          class="nav-toggle"
          id="navToggle"
          type="button"
          aria-controls="mainNav"
          aria-label="打开菜单"
          aria-expanded="false"
        >
          ☰
        </button>
      </div>`;
      const navToggle = $("#navToggle");
      const nav = $("#mainNav");
      navToggle.addEventListener("click", () => {
        const open = !nav.classList.contains("open");
        closeNavigation();
        nav.classList.toggle("open", open);
        navToggle.setAttribute("aria-expanded", String(open));
        navToggle.setAttribute("aria-label", open ? "关闭菜单" : "打开菜单");
        navToggle.textContent = open ? "×" : "☰";
      });
      nav.addEventListener("click", (e) => {
        if (e.target.closest("a")) closeNavigation();
      });
      $$(".nav-group", nav).forEach((group) =>
        group.addEventListener("toggle", () => {
          if (group.open)
            $$(".nav-group", nav).forEach((other) => {
              if (other !== group) other.open = false;
            });
        }),
      );
      document.addEventListener("click", (e) => {
        if (!header.contains(e.target)) closeNavigation();
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && header.querySelector(".nav-group[open]")) {
          const summary = header.querySelector(".nav-group[open] summary");
          closeNavigation();
          summary?.focus();
        }
      });
      let viewportFrame;
      const updateViewport = () => {
        cancelAnimationFrame(viewportFrame);
        viewportFrame = requestAnimationFrame(() => {
          const v = window.visualViewport;
          document.documentElement.style.setProperty(
            "--mobile-viewport-height",
            (v?.height || innerHeight) + "px",
          );
          document.documentElement.style.setProperty(
            "--mobile-viewport-top",
            (v?.offsetTop || 0) + "px",
          );
          document.documentElement.style.setProperty(
            "--mobile-header-height",
            header.getBoundingClientRect().height + "px",
          );
        });
      };
      window.addEventListener("resize", updateViewport, { passive: true });
      window.visualViewport?.addEventListener("resize", updateViewport, { passive: true });
      window.visualViewport?.addEventListener("scroll", updateViewport, { passive: true });
      new ResizeObserver(updateViewport).observe(header);
      updateViewport();
    }

    const footer = $("#site-footer");
    if (footer) {
      footer.className = "site-footer";
      footer.innerHTML = /* HTML */ ` <div class="footer-inner">
        <div>
          <div class="footer-brand">少女回战 · 攻略站<small>非官方玩家资料整理</small></div>
          <div class="footer-links" style="margin-top:12px">
            <a href="pvp.html">PVP</a><a href="pve.html">PVE</a
            ><a href="catalog.html?category=hero">全部图鉴</a>
          </div>
        </div>
        <div class="footer-meta">
          攻略与图片参考以下资料。搭配建议可根据自己的阵容和养成进度调整。
          <div class="footer-references">
            <span>参考来源：</span>${D.meta.references
              .map(
                (ref) =>
                  `<a href="${esc(ref.url)}" target="_blank" rel="noopener noreferrer">${esc(
                    ref.name,
                  )}</a>`,
              )
              .join('<span aria-hidden="true">·</span>')}
          </div>
          <div>数据整理：${esc(D.meta.updated)}</div>
        </div>
      </div>`;
    }
  }

  /* ---------------- helpers ---------------- */
  const ph = (text, cls) =>
    `<span class="${cls} placeholder" aria-hidden="true">${esc((text || "?").slice(0, 1))}</span>`;

  function imgTag(src, cls, alt) {
    if (!src) return ph(alt, cls);
    return `<img class="${cls}" src="${esc(src)}" alt="${esc(
      alt || "",
    )}" loading="lazy" decoding="async">`;
  }

  const icons = (arr, cls = "hc-icons") =>
    arr && arr.length
      ? `<span class="${cls}">${arr.map((s) => imgTag(s, "", "图标")).join("")}</span>`
      : `<span class="detail-empty">—</span>`;

  const textOrImg = (v) => {
    if (!v) return "";
    if (v.img) return imgTag(v.img, "field-img", "图示");
    return esc(v.text || "");
  };

  const has = (v) => v && ((v.text && v.text.trim()) || v.img);

  function pageHero({ mark, kicker, title, desc, actions = "", subcontent = "" }) {
    return `
      <section class="page-hero" data-mark="${esc(mark)}">
        <div class="eyebrow">${esc(kicker)}</div>
        <h1 class="hero-title">${title}</h1>
        ${subcontent}
        <p class="hero-desc">${desc}</p>
        ${actions ? `<div class="hero-actions">${actions}</div>` : ""}
      </section>`;
  }

  function sectionHead({ kicker = "", title, note = "", count = "", extra = "" }) {
    return `
      <div class="section-head">
        ${kicker ? `<div class="section-kicker">${esc(kicker)}</div>` : ""}
        <h2 class="section-title">${esc(title)}</h2>
        ${note ? `<div class="section-note">${esc(note)}</div>` : ""}
        ${count ? `<div class="section-count">${esc(count)}</div>` : ""}
        ${extra}
      </div>`;
  }

  function toolbar({ placeholder, chips = [], showTabs = false }) {
    return `
      <div class="toolbar">
        <div class="search-box" id="searchBox">
          <span class="s-icon">⌕</span>
          <input id="pageSearch" type="search" placeholder="${esc(
            placeholder,
          )}" autocomplete="off" aria-label="搜索">
          <button class="s-clear" id="searchClear" type="button" aria-label="清空">×</button>
        </div>
        ${
          showTabs
            ? `<div class="chips" id="chips">${chips
                .map(
                  ([id, label, n]) =>
                    `<button class="chip ${
                      id === state.section ? "active" : ""
                    }" data-section="${esc(id)}" type="button">${esc(label)}${
                      n != null ? ` <span style="opacity:.55">${n}</span>` : ""
                    }</button>`,
                )
                .join("")}</div>`
            : ""
        }
        <span class="result-count" id="resultCount" role="status" aria-live="polite" aria-atomic="true"></span><button class="filter-reset" id="filterReset" data-reset-filters type="button" hidden>重置筛选</button>
      </div>`;
  }

  const traditionalPairs = [
    "萬万",
    "媧娲",
    "總总",
    "織织",
    "豐丰",
    "劍剑",
    "壽寿",
    "彌弥",
    "韋韦",
    "謙谦",
    "禪禅",
    "馬马",
    "趙赵",
    "張张",
    "劉刘",
    "關关",
    "雲云",
    "龍龙",
    "戰战",
    "將将",
    "鳳凤",
    "諸诸",
    "呂吕",
    "喬乔",
    "孫孙",
    "權权",
    "國国",
    "華华",
    "靈灵",
    "飛飞",
    "風风",
    "賢贤",
    "師师",
    "長长",
    "澤泽",
    "濤涛",
    "鏡镜",
    "夢梦",
    "歸归",
    "鴻鸿",
    "楊杨",
    "環环",
    "陰阴",
    "麗丽",
    "憂忧",
    "嬋婵",
    "蟬蝉",
    "賦赋",
    "絕绝",
    "淵渊",
    "聖圣",
    "輝辉",
    "惡恶",
    "獄狱",
    "藝艺",
    "與与",
    "術术",
    "實实",
    "體体",
    "強强",
    "備备",
    "陣阵",
    "亂乱",
    "畫画",
    "書书",
    "儀仪",
    "漢汉",
    "獻献",
    "龐庞",
    "謀谋",
    "郭郭",
    "黃黄",
    "顔颜",
    "顏颜",
    "遠远",
    "懷怀",
    "禮礼",
    "後后",
    "斷断",
    "輕轻",
    "轉转",
  ];
  const traditionalMap = Object.fromEntries(traditionalPairs.map((pair) => [...pair]));
  const normalize = (value) =>
    String(value || "")
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[\u200b-\u200d\ufeff]/g, "")
      .replace(/./gu, (c) => traditionalMap[c] || c)
      .replace(/[·・‧•&]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  const words = (value) => normalize(value).split(" ").filter(Boolean);
  const searchKeys = new WeakMap();
  const matches = (element, tokens) => {
    if (!searchKeys.has(element)) searchKeys.set(element, normalize(element.dataset.text || ""));
    return tokens.every((token) => searchKeys.get(element).includes(token));
  };
  // Keep workbook data intact; each entry belongs to a single visible category.
  const fourthTalentNames = new Set(["穿石", "神空", "大巧不工", "生死彼岸", "万里江河"]);
  const soulGroups = () => {
    const entries = D.yinghun.filter((g) => g.title !== "超凡者").flatMap((g) => g.entries);
    return [
      {
        title: "英魂",
        heading: "英魂推荐",
        note: "绝共鸣英魂的作用与适用建议。",
        kind: "soul",
        entries: entries.filter((e) => !fourthTalentNames.has(e.name)),
      },
      {
        title: "龙脉第四天赋槽",
        heading: "龙脉第四天赋槽",
        note: "5个第四槽可选天赋，按作用与需求选择。",
        kind: "talent",
        entries: entries.filter((e) => fourthTalentNames.has(e.name)),
      },
    ];
  };
  const soulDisplayName = (entry) => entry.name.replace(/^绝共鸣\s*/, "绝共鸣 · ");
  const transcenders = () =>
    D.yinghun.filter((group) => group.title === "超凡者").flatMap((group) => group.entries);
  function persistFilters() {
    if (page === "index") return;
    const url = new URL(location.href);
    [
      ["q", state.query.trim()],
      ["section", state.section],
      ["type", state.type],
    ].forEach(([key, value]) => {
      if (value && value !== "all") url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    });
    if (url.href !== location.href) history.replaceState(null, "", url);
  }
  function syncControls() {
    const input = $("#pageSearch");
    if (input && input.value !== state.query) input.value = state.query;
    $("#searchBox")?.classList.toggle("has-value", !!state.query);
    if ($("#filterReset"))
      $("#filterReset").hidden = !state.query && state.section === "all" && state.type === "all";
    [
      ["#chips", "section", state.section],
      ["#typeTabs", "type", state.type],
    ].forEach(([selector, key, value]) => {
      $$("button", $(selector) || document.createElement("div")).forEach((button) => {
        const active = button.dataset[key] === value;
        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", String(active));
      });
    });
  }
  function resetFilters() {
    state.query = "";
    state.section = "all";
    state.type = "all";
    applyFilter();
    persistFilters();
    $("#pageSearch")?.focus();
  }
  let previousOverflow = "";
  let dialogOpener = null;
  function lockDialog(modal, opener) {
    if (!document.querySelector(".modal.open")) previousOverflow = document.body.style.overflow;
    dialogOpener = opener || document.activeElement;
    modal.classList.add("open");
    document.body.style.overflow = "hidden";
    $$("#site-header, #content, #site-footer").forEach((el) => {
      el.inert = true;
    });
  }
  function unlockDialog(modal, restore = true) {
    if (!modal?.classList.contains("open")) return;
    modal.classList.remove("open");
    if (!document.querySelector(".modal.open")) {
      document.body.style.overflow = previousOverflow;
      $$("#site-header, #content, #site-footer").forEach((el) => {
        el.inert = false;
      });
      if (restore && dialogOpener?.isConnected) dialogOpener.focus({ preventScroll: true });
    }
  }

  // 原表推荐已转为具名资料，原始截图仅作归档，不进入这些推荐字段。
  const recommendationContext = new WeakMap();
  ["pvp", "pve"].forEach((kind) =>
    D[kind].sections.forEach((section) => {
      section.heroes.forEach((hero) =>
        recommendationContext.set(hero, {
          key: `${kind}|${section.title}|${hero.name}`,
          section,
        }),
      );
    }),
  );
  function recommendationFor(hero, kind) {
    const ctx = recommendationContext.get(hero);
    const catalogue = window.SNVX_RECOMMENDATIONS;
    const base = catalogue?.rows[ctx?.key];
    if (!base) return null;
    const profile = originalProfile(hero);
    const quality = profile?.quality ||
      window.SNVX_CATALOG?.categories.hero.find((entry) => String(entry.id) === String(hero.heroId))
        ?.tags[0];
    const column = window.SNVX_BOARD?.config(kind)?.points[ctx.key]?.column ||
      window.SNVX_BOARD?.columnFor(kind, hero, ctx.section) ||
      (/输出|攻击/.test(hero.role || "") ? "output" : "support");
    let recommendation = base;
    // MR／PUR按当前保存或正在调整的榜单列取推荐，普通武将沿用原表。
    if (base.customQuality && ["MR", "PUR"].includes(quality) && catalogue.customQuality) {
      const defaults = catalogue.customQuality;
      const role = defaults[column];
      recommendation = {
        ...base,
        wuling: defaults.weapons,
        star: defaults.star,
        mounts: defaults.mounts,
        souls: role.souls || base.souls,
        talentSlots: role.talentSlots,
        customRole: column === "output" ? "输出" : "辅助",
      };
    }
    // 所有辅助统一第四槽；输出只补缺项，原有第四槽建议保留。
    const fourthDefault = catalogue.fourthSlotDefaults?.[column];
    if (fourthDefault) {
      const slots = recommendation.talentSlots || recommendation.talents.map((talent) => ({
        slot: talent.level ? `龙魂${talent.level}级槽` : "补充天赋", options: [talent],
      }));
      const isFourth = (slot) => /第(?:四|4)槽/.test(slot.slot || "") ||
        slot.options?.some((talent) => window.SNVX_CATALOG?.categories.talent.some(
          (entry) => String(entry.id) === String(talent.id) && entry.tags?.includes("第四槽天赋"),
        ));
      if (column === "support" || !slots.some((slot) => isFourth(slot) && slot.options?.length)) {
        recommendation = {
          ...recommendation,
          talentSlots: [...slots.filter((slot) => !isFourth(slot)), {
            ...fourthDefault, options: fourthDefault.options.map((talent) => ({ ...talent })),
          }],
        };
      }
    }
    // 辅助只补缺失或空白的前三槽；原有明确建议（包括装备适应性）不替换。
    if (column === "support" && catalogue.supportTalentDefaults) {
      const slots = [...recommendation.talentSlots];
      const slotLevel = (slot) => slot.level ||
        Number((slot.slot || "").match(/(15|30|45)级/)?.[1]) ||
        ({ "第一槽": 15, "第二槽": 30, "第三槽": 45 }[(slot.slot || "").slice(0, 3)]) ||
        slot.options?.find((talent) => [15, 30, 45].includes(talent.level))?.level;
      for (const fallback of catalogue.supportTalentDefaults) {
        const index = slots.findIndex((slot) => slotLevel(slot) === fallback.level);
        if (index >= 0 && slots[index].options?.length) continue;
        const filled = { ...fallback, options: fallback.options.map((talent) => ({ ...talent })) };
        if (index >= 0) slots[index] = { ...filled, slot: slots[index].slot || filled.slot };
        else {
          const next = slots.findIndex((slot) => (slotLevel(slot) || 99) > fallback.level);
          slots.splice(next < 0 ? slots.length : next, 0, filled);
        }
      }
      recommendation = { ...recommendation, talentSlots: slots };
    }
    // 与节奏榜的“血／主属性转血”角标使用同一判断，追加而不覆盖打架英魂。
    const conversionSoul = catalogue.powerConversionSoul;
    if (conversionSoul && profile?.abilities?.conversions?.some((item) => item.key === "hp")) {
      const souls = [...recommendation.souls];
      const index = souls.findIndex((item) => item.kind === conversionSoul.kind &&
        String(item.id) === String(conversionSoul.id));
      if (index < 0) souls.push({ ...conversionSoul });
      else souls[index] = { ...souls[index], context: conversionSoul.context };
      recommendation = { ...recommendation, souls };
    }
    return recommendation;
  }
  function recommendationSearchText(hero, kind) {
    const r = recommendationFor(hero, kind);
    if (!r) return "";
    return [
      r.equipment,
      r.star,
      ...(r.wuling || []),
      ...(r.souls || []),
      ...(r.mounts || []),
      ...(r.talents || []),
      ...(r.talentSlots || []).flatMap((slot) => slot.options),
    ]
      .map((item) => (typeof item === "string" ? item : item?.name))
      .filter(Boolean)
      .join(" ");
  }
  function namedRecommendations(items) {
    return `<ul class="recommendation-names">${items
      .map((item) => {
        const entry =
          item.kind === "weapon"
            ? D.weapons.entries.find((entry) => String(entry.id) === String(item.id))
            : window.SNVX_CATALOG?.categories[item.kind]?.find(
                (entry) => String(entry.id) === String(item.id),
              );
        // 普通武将沿用原表小图，只加名字；MR／PUR指定方案取对应配置小图。
        const iconSrc = item.sourceIcon || entry?.icon;
        const icon = iconSrc
          ? item.kind === "soul"
            ? `<span class="recommendation-icon soul-icon-frame">${imgTag(iconSrc, "soul-icon-art", "")}</span>`
            : imgTag(iconSrc, "recommendation-icon", "")
          : "";
        return `<li>${item.context ? `<small>${esc(item.context)}</small>` : ""}<button type="button" class="reference-trigger" data-reference-kind="${esc(item.kind)}" data-reference-id="${esc(item.id)}" data-reference-name="${esc(item.name)}">${icon}<span class="recommendation-item-name">${esc(item.name)}</span></button></li>`;
      })
      .join("")}</ul>`;
  }
  function textRecommendations(hero, kind) {
    const r = recommendationFor(hero, kind);
    if (!r) return "";
    const field = (label, html) =>
      `<div class="detail-field recommendation-field"><div class="detail-label">${label}</div><div class="detail-value">${html}</div></div>`;
    const fields = [];
    if (r.equipment) fields.push(detailField("装备推荐", { text: r.equipment }));
    if (r.wuling.length) {
      fields.push(field("武灵体适配（专武）", namedRecommendations(r.wuling)));
      const star = r.customRole
        ? r.star
        : r.star
          ? r.wuling.length === 1
            ? r.wuling[0].name + "：" + r.star
            : r.star + "（适用于上方推荐的武灵体）"
          : "暂无星级建议";
      fields.push(detailField("推荐武灵体的星级", { text: star }));
    }
    const slots =
      r.talentSlots ||
      r.talents.map((t) => ({ slot: t.level ? `龙魂${t.level}级槽` : "补充天赋", options: [t] }));
    const hasContent =
      fields.length ||
      r.souls.length ||
      slots.length ||
      r.notes.length ||
      r.talentPlan ||
      r.mounts?.length;
    if (!hasContent) return "";
    return `<div class="text-recommendations">
      ${r.customRole ? `<p class="recommendation-role">${esc(r.customQuality)}（玩家定制）· ${r.customRole}推荐 <small>跟随当前榜单列</small></p>` : ""}
      ${fields.length ? `<div class="detail-grid">${fields.join("")}</div>` : ""}
      <aside class="recommendation-explainer"><strong>编号与星级说明</strong><p>${esc(window.SNVX_RECOMMENDATIONS.meta.equipmentLegend)}</p><p>${esc(window.SNVX_RECOMMENDATIONS.meta.starLegend)}</p></aside>
      ${r.mounts?.length ? detailBlock("超凡者推荐", namedRecommendations(r.mounts)) : ""}
      ${r.souls.length ? detailBlock("英魂推荐" + (r.souls.length > 1 && !r.souls.some((x) => x.context) ? "（按推荐顺序）" : ""), namedRecommendations(r.souls)) : ""}
      ${r.soulNotes.length ? `<p class="recommendation-note">${r.soulNotes.map(esc).join("；")}</p>` : ""}
      ${slots.length ? detailBlock("天赋适配", `<div class="recommendation-talent-slots">${slots.map((slot) => `<div><strong>${esc(slot.slot)}</strong>${namedRecommendations(slot.options)}</div>`).join("")}</div>`) : ""}
      ${r.talentPlan ? `<details class="recommendation-plan"><summary>天赋盘方案</summary><p>${esc(r.talentPlan)}</p></details>` : ""}
      ${r.notes.length ? `<div class="recommendation-notes"><strong>搭配提示</strong><ul>${r.notes.map((note) => `<li>${esc(note)}</li>`).join("")}</ul></div>` : ""}
    </div>`;
  }

  /* ---------------- modal ---------------- */
  function ensureModal() {
    let m = $("#detailModal");
    if (m) return m;
    m = document.createElement("div");
    m.id = "detailModal";
    m.className = "modal";
    m.innerHTML = /* HTML */ `<div class="modal-backdrop" data-close></div>
      <div class="modal-panel" role="dialog" aria-modal="true" aria-label="武将详情"></div>`;
    document.body.appendChild(m);
    m.addEventListener("click", (e) => {
      if (e.target.closest("[data-close]")) closeModal();
    });
    return m;
  }

  function openModal(html) {
    closeNavigation();
    const opener = document.activeElement;
    closeSearch(false);
    const m = ensureModal();
    $(".modal-panel", m).innerHTML = /* HTML */ `<button
        class="modal-close"
        data-close
        type="button"
        aria-label="关闭详情"
      >
        ×</button
      >${html}`;
    $(".modal-panel", m).scrollTop = 0;
    lockDialog(m, opener);
    requestAnimationFrame(() => {
      if (m.classList.contains("open")) $(".modal-close", m).focus();
    });
  }

  function closeModal(restore = true) {
    unlockDialog($("#detailModal"), restore);
  }

  function detailField(label, val) {
    if (!has(val)) return "";
    return `<div class="detail-field"><div class="detail-label">${esc(
      label,
    )}</div><div class="detail-value">${textOrImg(val)}</div></div>`;
  }

  function detailBlock(title, bodyHtml) {
    if (!bodyHtml) return "";
    return `<div><div class="detail-block-title">${esc(title)}</div>${bodyHtml}</div>`;
  }

  const originalProfile = (hero) => window.SNVX_HERO_DETAILS?.[hero.profileKey] || null;
  const guidePortrait = (hero) =>
    originalProfile(hero)?.portrait || D.heroIcons?.[String(hero.heroId)]?.src || hero.avatar;
  const customizedHero = (hero) =>
    ["MR", "PUR"].includes(
      originalProfile(hero)?.quality ||
        window.SNVX_CATALOG?.categories.hero.find(
          (entry) => String(entry.id) === String(hero.heroId),
        )?.tags[0],
    );
  function abilityClasses(hero) {
    const a = originalProfile(hero)?.abilities || {};
    return [
      a.conversion ? "trait-conversion" : "",
      a.power ? "trait-power" : "",
      a.memory ? "trait-memory" : "",
      a.marriage ? "trait-marriage" : "",
    ]
      .filter(Boolean)
      .join(" ");
  }
  function conversionTags(p) {
    return (p?.abilities?.conversions || [])
      .filter((v) => v.key === "hp")
      .map(
        (v) =>
          `<span class="conversion-detail-tag conversion-${esc(v.key)}">${esc(v.label)}</span>`,
      )
      .join("");
  }
  function conversionLegend() {
    const kinds = new Map();
    Object.values(window.SNVX_HERO_DETAILS || {}).forEach((p) =>
      (p.abilities?.conversions || [])
        .filter((v) => v.key === "hp")
        .forEach((v) => kinds.set(v.key, v)),
    );
    return [...kinds.values()]
      .map(
        (v) =>
          `<span><i class="legend-conversion conversion-${esc(v.key)}">${esc(v.mark)}</i>${esc(
            v.label,
          )}</span>`,
      )
      .join("");
  }
  function abilityMarks(hero) {
    const a = originalProfile(hero)?.abilities || {};
    return `<span class="trait-marks">${customizedHero(hero) ? '<span class="mark-custom" title="玩家定制" aria-label="玩家定制">定</span>' : ""}${(
      a.conversions || []
    )
      .filter((v) => v.key === "hp")
      .map(
        (v) =>
          `<span class="mark-conversion conversion-${esc(v.key)}" title="${esc(v.label)}">${esc(
            v.mark,
          )}</span>`,
      )
      .join("")}${a.power ? '<span class="mark-power" title="威能技能">威</span>' : ""}${
      a.memory ? '<span class="mark-memory" title="情章技能">情</span>' : ""
    }${a.marriage ? '<span class="mark-marriage" title="婚纱同心技能">♥</span>' : ""}</span>`;
  }
  function abilityContent(p) {
    const d = p.abilityDetails || {};
    let html = "";
    for (const [key, title] of [
      ["power", "威能技能"],
      ["memory", "情章技能"],
    ]) {
      const group = d[key];
      if (!group) continue;
      html += `<section class="ability-section ability-${key}"><h3>${title} · ${esc(
        group.name,
      )}</h3>${
        key === "power" && p.abilities?.conversion
          ? `${conversionTags(p)}<p class="ability-note">主属性转换的具体效果见各等级说明。</p>`
          : ""
      }${
        group.intro ? `<p class="ability-intro">${esc(group.intro)}</p>` : ""
      }<details class="ability-levels"><summary>查看全部 ${
        group.levels.length
      } 级效果</summary><div>${group.levels
        .map(
          (r) =>
            `<article><b>Lv.${esc(r.level)}${r.name ? " · " + esc(r.name) : ""}</b><p>${esc(
              r.desc,
            )}</p></article>`,
        )
        .join("")}</div></details>${
        key === "power"
          ? '<p class="ability-note">公式里的 lv 代表等级，实际加成随等级和属性变化。</p>'
          : ""
      }</section>`;
    }
    const marriage = p.skills.filter((s) => s.label.startsWith("同心技能"));
    if (marriage.length)
      html += `<section class="ability-section ability-marriage"><h3>婚纱同心技能</h3><p class="ability-note">对应婚嫁解锁。</p>${marriage
        .map(
          (r) =>
            `<details class="original-skill" open><summary><strong>${esc(
              r.name,
            )}</strong></summary><p>${esc(r.desc)}</p></details>`,
        )
        .join("")}</section>`;
    return html;
  }
  function originalRoleContent(hero) {
    const p = originalProfile(hero);
    if (!p || p.pending)
      return `<p class="detail-empty">${esc(p?.notice || "原版资料待核对。")}</p>`;
    if (p.detailReady === false)
      return `<p class="detail-empty" id="roleLoadStatus">正在载入原版技能…</p>`;
    const facts = [
      ["正式名称", p.name],
      ["品质", p.quality],
      ["阵营", p.camp],
      ["属性", p.attribute],
      ["定位", p.profession],
      ["配音", p.cv],
    ].filter(([, v]) => v);
    return `<div class="original-facts">${facts
      .map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`)
      .join("")}</div>${
      p.illustration?.length
        ? `<div class="original-illustration"><b>图鉴属性</b><span>${p.illustration
            .map(esc)
            .join(" · ")}</span></div>`
        : ""
    }<div class="original-skills">${p.skills
      .filter((skill) => !skill.label.startsWith("同心技能"))
      .map(
        (skill) =>
          `<details class="original-skill" open><summary><span>${esc(
            skill.label,
          )}</span><strong>${esc(skill.name)}</strong></summary><p>${esc(
            skill.desc,
          )}</p></details>`,
      )
      .join("")}</div>${abilityContent(p)}`;
  }
  function openHeroDetail(h, kind) {
    const p = originalProfile(h);
    const recommendation = textRecommendations(h, kind);
    const block = (v, alt) =>
      !has(v)
        ? ""
        : v.img
          ? `<img class="detail-image" src="${esc(v.img)}" alt="${alt}" loading="lazy">`
          : `<div class="detail-text">${esc(v.text)}</div>`;
    const rec = `${recommendation}${has(h.counter) ? detailBlock("对策与适配", block(h.counter, "对策与适配")) : ""}`;
    const summary = [block(h.intro, "总结简介"), block(h.extra, "补充点评")]
      .filter(Boolean)
      .join("");
    openModal(
      `<div class="detail-head">${imgTag(
        guidePortrait(h),
        "detail-avatar",
        h.name,
      )}<div><div class="detail-name">${esc(
        h.name,
      )}</div><div class="detail-tags"><span class="role-tag">${kind.toUpperCase()} · ${esc(
        h.role || "配置参考",
      )}</span>${
        p?.quality ? `<span class="star-tag">${esc(p.quality)}</span>` : ""
      }${conversionTags(p)}</div>${
        p?.name && p.name !== h.name
          ? `<p class="detail-official-name">原版：${esc(p.name)}</p>`
          : ""
      }</div></div><div class="detail-jumps"><button data-detail-jump="detail-recommend">推荐与适配</button><button data-detail-jump="detail-summary">总结简介</button><button data-detail-jump="detail-original">原版技能</button></div><div class="detail-body"><section id="detail-recommend" class="role-detail-section"><h2>推荐与适配</h2>${
        rec || `<p class="detail-empty">暂无搭配建议。</p>`
      }</section><section id="detail-summary" class="role-detail-section"><h2>总结简介</h2>${
        summary || `<p class="detail-empty">可参考上方的定位与搭配建议。</p>`
      }</section><section id="detail-original" class="role-detail-section"><h2>原版技能与资料</h2>${originalRoleContent(
        h,
      )}</section></div>`,
    );
    versionPageLinks($("#detailModal"));
    const originalSection = document.getElementById("detail-original");
    if (p?.detailReady === false) {
      const load = async () => {
        try {
          p.loading ||= fetch(`data/hero/${encodeURIComponent(h.profileKey)}.json`, {
            credentials: "same-origin",
          })
            .then(async (r) => {
              if (!r.ok)
                throw Error(
                  r.status === 429 ? "查看过快，请稍等片刻再试。" : "技能资料暂未加载，请重试。",
                );
              return r.json();
            })
            .then((full) => Object.assign(p, full, { detailReady: true }))
            .finally(() => delete p.loading);
          await p.loading;
          if (originalSection.isConnected)
            originalSection.innerHTML = /* HTML */ `<h2>原版技能与资料</h2>
              ${originalRoleContent(h)}`;
        } catch (error) {
          if (originalSection.isConnected) {
            originalSection.innerHTML = /* HTML */ `<h2>原版技能与资料</h2>
              <p class="detail-empty">${esc(error.message)}</p>
              <button type="button" class="btn ghost">重新加载</button>`;
            originalSection.querySelector("button").onclick = load;
          }
        }
      };
      load();
    }
    $$("[data-detail-jump]", $("#detailModal")).forEach((button) =>
      button.addEventListener("click", () =>
        document
          .getElementById(button.dataset.detailJump)
          ?.scrollIntoView({ behavior: "smooth", block: "start" }),
      ),
    );
  }
  function heroCard(h, idx, kind) {
    const text = [
      h.name,
      originalProfile(h)?.name,
      h.role,
      h.star?.text,
      h.equip?.text,
      h.wuling?.text,
      h.talentText,
      recommendationSearchText(h, kind),
      h.intro?.text,
      h.extra?.text,
    ]
      .filter(Boolean)
      .join(" ");
    return `<article class="hero-card tier-hero ${abilityClasses(h)}" data-idx="${
      idx
    }" data-kind="${kind}" data-name="${esc(h.name)}" data-text="${esc(
      text,
    )}" aria-label="查看${esc(h.name)}的推荐与原版技能"><div class="tier-portrait">${imgTag(
      guidePortrait(h),
      "tier-avatar",
      h.name,
    )}</div><div class="tier-name" title="${esc(h.name)}">${esc(h.name)}</div>${abilityMarks(
      h,
    )}</article>`;
  }

  function bindHeroCards(kind, list) {
    $$(`.hero-card[data-kind="${kind}"]`).forEach((card) => {
      card.addEventListener("click", () => {
        if (window.SNVX_BOARD?.consumeClick()) return;
        const idx = Number(card.dataset.idx);
        const h = list[idx];
        if (h) openHeroDetail(h, kind);
      });
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          card.click();
        }
      });
      card.tabIndex = 0;
      card.setAttribute("role", "button");
    });
  }

  /* ---------------- filtering ---------------- */
  function setQuery(value) {
    state.query = value || "";
    applyFilter();
    persistFilters();
  }

  function applyFilter() {
    const tokens = words(state.query);
    let visible = 0,
      total = 0;
    const cards =
      page === "weapon"
        ? $$(".weapon-row")
        : page === "mount"
          ? $$(".transcender-card")
          : page === "longmai"
            ? $$(".lm-card")
            : page === "yinghun"
              ? $$(".soul-card")
              : $$(".hero-card");
    cards.forEach((el) => {
      total++;
      const section = el.closest(".hero-section")?.dataset.section;
      const type = el.dataset.type;
      const okSection = state.section === "all" || !section || section === state.section;
      const okType = state.type === "all" || !type || type === state.type;
      el.hidden = !(okSection && okType && matches(el, tokens));
      if (!el.hidden) visible++;
    });
    $$(".hero-section").forEach((section) => {
      const entries = $$(".hero-card", section);
      section.hidden = entries.length > 0 && entries.every((el) => el.hidden);
    });
    $$(".soul-section").forEach(
      (section) => (section.hidden = $$(".soul-card", section).every((card) => card.hidden)),
    );
    const unit =
      page === "weapon"
        ? "件"
        : page === "pvp" || page === "pve"
          ? "位"
          : page === "mount"
            ? "个"
            : "条";
    if ($("#resultCount")) $("#resultCount").textContent = `显示 ${visible} / ${total} ${unit}`;
    if ($("#emptyState")) $("#emptyState").hidden = visible > 0;
    $$(".tier-column-count").forEach((counter) => {
      const count = $$(
        `.tier-heroes[data-column="${counter.dataset.column}"] .tier-hero:not([hidden])`,
      ).length;
      counter.textContent = `${count} 位`;
    });
    syncControls();
    if (state.query && innerWidth <= 640 && $(".free-tier-board")) {
      const hits = $$(".tier-hero:not([hidden])");
      const lanes = new Set(hits.map((el) => el.closest(".tier-heroes")?.dataset.column));
      if (hits.length && lanes.size === 1) showBoardLane([...lanes][0]);
    }
  }

  function showBoardLane(column) {
    const scroller = $(".tier-board-scroll"),
      target = $$(`.tier-heroes[data-column="${column}"]`).find(
        (el) => el.getBoundingClientRect().width > 0,
      );
    if (!scroller || !target) return;
    scroller.scrollTo({
      left:
        column === "output"
          ? 0
          : scroller.scrollLeft +
            target.getBoundingClientRect().left -
            scroller.getBoundingClientRect().left -
            100,
      behavior: "instant",
    });
  }

  function bindToolbar() {
    if (!$("#emptyState")) {
      const empty = document.createElement("div");
      empty.id = "emptyState";
      empty.className = "empty-state";
      empty.hidden = true;
      empty.innerHTML = /* HTML */ `<b>没有找到匹配内容</b>
        <p>可以缩短关键词，或清除分类与档位筛选。</p>
        <button class="btn ghost" type="button" data-reset-filters>清除全部筛选</button>`;
      $(".toolbar")?.after(empty);
    } else {
      $("#emptyState").innerHTML = /* HTML */ `<b>没有找到匹配内容</b>
        <p>可以缩短关键词，或清除分类与档位筛选。</p>
        <button class="btn ghost" type="button" data-reset-filters>清除全部筛选</button>`;
    }
    $$("[data-reset-filters]").forEach((button) => button.addEventListener("click", resetFilters));
    const input = $("#pageSearch");
    if (input) {
      input.value = state.query;
      input.addEventListener("input", () => setQuery(input.value));
      input.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          setQuery("");
        }
      });
    }
    $("#searchClear")?.addEventListener("click", () => {
      setQuery("");
      input?.focus();
    });
    [
      ["#chips", "section"],
      ["#typeTabs", "type"],
    ].forEach(([selector, key]) => {
      $(selector)?.addEventListener("click", (e) => {
        const button = e.target.closest(`[data-${key}]`);
        if (!button) return;
        state[key] = button.dataset[key];
        applyFilter();
        persistFilters();
      });
    });
    syncControls();
  }

  function readQueryFromUrl() {
    const params = new URLSearchParams(location.search);
    state.query = params.get("q") || "";
    const sections =
      page === "pvp" || page === "pve" ? D[page].sections.map((_, i) => `sec-${i}`) : [];
    state.section = sections.includes(params.get("section")) ? params.get("section") : "all";
    const types =
      page === "weapon"
        ? ["神", "魔"]
        : page === "longmai" || page === "yinghun"
          ? (page === "yinghun" ? soulGroups() : D[page]).map((group) => group.title)
          : [];
    const oldType = params.get("type");
    const requestedType =
      page === "longmai" && oldType === "属性增益"
        ? "全体属性增益"
        : page === "yinghun"
          ? {
              "附加内容": "龙脉第四天赋槽",
              "附加英魂": "龙脉第四天赋槽",
              "氪金魂": "英魂",
              "绝共鸣英魂": "英魂",
              "天赋": "龙脉第四天赋槽",
            }[oldType] || oldType
          : oldType;
    state.type = types.includes(requestedType) ? requestedType : "all";
  }

  // 首页文字修改区：攻略正文、首页标题和说明集中在这个函数内。
  function renderHome() {
    // 首页三组入口复用顶部导航的数据。
    const entryGroups = [
      ["tier", "榜单", TIER_NAV],
      ["guide", "攻略", GUIDE_NAV],
      ["catalog", "图鉴", CATALOG_NAV],
    ];
    const homeEntries = entryGroups.map(([kind, title, items]) => {
      const links = items.map(([id, label, href]) =>
        `<a class="btn ${kind === "tier" ? "solid" : "ghost"}" data-entry="${id}" href="${href}">${label}</a>`
      ).join("");
      return `<div class="home-entry-group" data-group="${kind}" role="group" aria-label="${title}">
        <span>${title}</span><div>${links}</div>
      </div>`;
    }).join("");
    // 主线推进攻略：每一条字符串对应页面中的一个序号。
    const steps = [
      "先打启示录（打僵尸），推到第7关解锁武将和主线；主线推到2-21解锁所有活动。后续养成武将，然后推主线，推到打不动了再吃快速战斗的仙果升级。",
      "活动先肝弹珠-午夜魅影 ，换福袋能赚很多元宝，换材料就是缺什么换什么。注册送的200w钻石可以适当买弹珠卷。5w弹珠卷大概是赚1000w元宝左右 加上活动材料换福袋出的元宝能直接电表倒转。所以元宝是完全不缺的，轮换池子里面 有什么就抽什么 全抽就行。",
      "只用注册送的 200 万钻石，就够连续 7 轮买满「午夜魅影」的 33 钻石礼包。每轮买满大约能获得 1,000 万元宝和 7～8 万张午夜魅影奖券。7 轮合计约 7,000 万元宝和 49～56 万张奖券，可以兑换大量道具。",
      "主输出的【英魂】：风和林拉满，6星60级。",

      "萧何带输出英魂，设置1回合撤退。其他撤退操作可以参考PVE 节奏榜的先军撤退·辅助。",
      "主C的【龙魂】【天赋】用【武技增强】【险境】，45级天赋用【王者】 第四天赋用 【穿石】。",
      "如果是推图，4个【私装】可以洗对力量增伤 主要看卡什么属性的怪。",
      "活动可以换【苍穹星海】套装武器，分解后的【苍穹星海·星】道具可以升级套装，拉满300级装备等级、60强化，铭文拉满，注灵拉满。",
      "称号拉满，每天能吃几百红仙果，升级飞快。",
      "武将的【育成】可以拉。",
      "龙魂的初级／中级／高级／特级的丹，吃满。主c能吃入道丹的吃入道丹，万劫龙心能吃就吃",
      "然后是威能拉满，提升战力。",
      "在节奏榜找带「血」字的武将，解锁威能后，按说明提高他的力量、智力或敏捷，就能给队友加血。",
    ];
    // 威能战力攻略：每一条字符串对应页面中的一个序号。
    const power = [
      "弄60级的风林8主属性英魂。",
      "育成拉满。",
      "装备拉满，装备的武灵之力就是同时加4个主属性。",
      "加属性的龙魂丹满。",
      "5★专武、战纹也给主属性。",
      "超凡者用飒露紫／神霄雷凰，或者定·Doro。",
      "魏武英魂的风、林、火、山四件都达到 5 星，可激活「百里强袭」，开战前力量、智力、敏捷各加 40%。",
    ];
    // 经验加成攻略：每条的 title 是重点，text 是给玩家看的说明。
    const experienceGuide = [
      {
        "title": "新区先看“桃园乡”的开服经验。",
        "text": "新区还有“桃园乡”活动提供的开服经验加成，开服期间记得查看活动说明和生效时间，别漏掉这部分升级收益。"
      },
      {
        "title": "把四名经验武将的命轮升到＋9。",
        "text": "大虎&小虎「情迷」＋15%、阿无「原初」＋15%、卫子夫「祸起巫蛊」＋30%、苏轼「细雨斜风」＋30%。四个全部解锁，合计＋90%挂机经验，不用放进阵容。"
      },
      {
        "title": "收集两件经验宝物，并升满星。",
        "text": "「嘟嘟限量款佩囊」5星提供＋20%挂机经验；「龙腾四海」10星提供＋20%挂机经验。两件拉满合计＋40%。"
      },
      {
        "title": "保持“时间印记”生效。",
        "text": "每个时间印记提供＋20%挂机经验，持续7天。多用几个会延长持续时间，加成比例仍是20%，记得在到期后续上。"
      },
      {
        "title": "提升后宅爵位。",
        "text": "爵位越高，经验加成越高：关内侯＋2%，之后逐级增加，到「王」达到＋20%。王以上的爵位，这项经验加成仍是20%。"
      },
      {
        "title": "有王佐之才时，再获得＋15%挂机经验。",
        "text": "这是限时特权卡提供的加成，要在有效期内才生效。"
      },
      {
        "title": "时空旅者就是VIP经验加成。",
        "text": "加成随VIP等级提高，V22为＋130%。它在经验公式中单独相乘，和其他经验加成配合，收益会更高。"
      },
      {
        "title": "给兔子培养“卖萌”技能。【上阵位置：后宅 - 庭院 - 宠物工坊】",
        "text": "卖萌基础提供＋10%主线经验，每拥有1个虹色技能，再增加4个百分点。对应加成为10%、14%、18%、22%、26%。例如兔子有1个虹色技能时，卖萌就是＋14%。"
      },
      {
        "title": "兔子还有“学者”技能，提供固定经验。",
        "text": "学者按品质分别增加：绿10、蓝14、紫18、橙24、红30、虹40点经验。它和卖萌可以分别提供收益；经验公式里底数后面的“＋14”，就是这类固定经验加值。"
      },
      {
        "title": "留意带经验加成的称号。",
        "text": "「万界之王」＋20%、「多维旅者」＋10%、「时空游侠」＋5%。这些称号只要已经拥有、仍在有效期内，就能提供经验特权，不需要佩戴。不同有效称号的经验加成可以相加。"
      },
      {
        "title": "收集带经验特权的新形态。",
        "text": "以下武将对应的新形态，每款提供＋15%挂机经验：曹操UR+「专属秘密」、妺喜、吕不韦、茶茶、杨广、浮生故醉·蔡文姬、冰沐晴海·马超、天下布武·织田信长、化生万物·女娲、第六天魔王·织田信长。获得形态就能拿到特权，无需上阵或切换穿着；十款全部拥有，合计＋150%。"
      },
      {
        "title": "领土战的封赏官职也能加经验。",
        "text": "奉天、列王＋15%；三公、大都督＋12%；骠骑将军＋9%；车骑将军＋6%。这是领土战任职带来的收益，和后宅爵位分开计算。"
      },
      {
        "title": "快速战斗还有一件专用经验宝物。",
        "text": "「圣诞袜子PLUS」每星增加3%快速战斗经验，6星达到＋18%。这件可以作为快速战斗的额外提升，和前面两件挂机经验宝物分别培养。"
      },
      {
        "title": "打开游戏里的经验“加成”页，检查哪些还没补齐。",
        "text": "普通百分比加成先相加，再乘VIP加成。例如普通加成合计＋219%、VIP加成＋130%时，经验倍率是3.19×2.30＝7.337倍；宠物学者的固定经验先加到底数，再参与计算。"
      }
    ];
    $("#content").innerHTML = /* HTML */ `${pageHero({
        mark: "糕",
        kicker: "少回入门攻略",
        title: '<span class="home-title-line">从零开始 <span>成为少回糕手</span></span>',
        desc: "从主线推进到威能养成，按下面的顺序逐步提升。",
        actions: homeEntries,
      })}
      <div class="home-guide">
        <section class="panel">
          <h2>战力提升 · 主线推进</h2>
          <ol class="starter-steps">
            ${steps
              .map(
                (v) =>
                  `<li>${
                    v.startsWith("活动先肝弹珠-午夜魅影") ? `<strong>${esc(v)}</strong>` : esc(v)
                  }${
                    v.startsWith("主输出的【英魂】")
                      ? '<p class="starter-callout">英魂洗练：风和林英魂一律4条攻击百分比；火和山英魂一律4条血量百分比。</p>'
                      : ""
                  }</li>`,
              )
              .join("")}
          </ol>
        </section>
        <section class="panel">
          <h2>威能战力攻略</h2>
          <p>
            节奏榜里，「威」表示有威能，「血」表示解锁对应威能后，不上阵也能让队友的生命上限变高。这就叫「转血」。
          </p>
          <p class="starter-callout" role="note">
            下面这套适合<strong>不上场、用威能给队友加血</strong>的武将。需要上场打架时，请用实战配置。
          </p>
          <p><a class="btn ghost" href="index.html?guide=power">查威能转血和技能加成 →</a></p>
          <ol class="starter-steps">
            ${power.map((v) => `<li>${esc(v)}</li>`).join("")}
          </ol>
        </section>
        <section class="panel fragment-guide" id="hero-fragments" aria-labelledby="hero-fragments-title">
          <h2 id="hero-fragments-title">武将碎片与前置说明</h2>
          <p>注意部分卡牌需要前置本体，可以理解为本体与皮肤的关系。</p>
          <ol class="starter-steps">
            <li><strong>200碎片的UR+：</strong>神将，是完整卡。</li>
            <li><strong>180碎片的UR+：</strong>普通将，是完整卡。</li>
            <li><strong>120碎片的UR+：</strong>普通将，非完整卡，需要前置本体；最低需要R前置，最高需要UR前置本体。</li>
          </ol>
          <p class="starter-callout">UR+董白 激活 需要先拥有前置本体</p>
        </section>
        <section class="panel experience-guide" id="experience-guide" aria-labelledby="experience-guide-title">
          <h2 id="experience-guide-title">升级经验加成攻略</h2>
          <p>想升级快，可以按下面的来源逐项补齐。四名武将的经验技能均无需上阵，其他加成注意各自的生效条件和持续时间。</p>
          <ol class="starter-steps experience-steps">
            ${experienceGuide
              .map(
                (item) =>
                  `<li><strong>${esc(item.title)}</strong><p class="experience-detail">${esc(item.text)}</p></li>`,
              )
              .join("")}
          </ol>
        </section>
      </div>`;
  }

  // PVP／PVE分组：展示名称读 displayTitle，title 保留作排版定位。
  function renderTierPage(kind) {
    const source = D[kind];
    state.heroes = [];
    let index = 0;
    const rows = source.sections
      .map((sec, si) => {
        const cards = { output: [], support: [] };
        sec.heroes.forEach((hero) => {
          state.heroes[index] = hero;
          const column = window.SNVX_BOARD.columnFor(kind, hero, sec);
          cards[column].push(heroCard(hero, index++, kind));
        });
        return `<section class="hero-section tier-row tier-color-${si}" data-section="sec-${si}" data-tier="${esc(sec.title)}">
        <div class="tier-label"><h2>${esc(sec.displayTitle || sec.title)}</h2><span>${sec.heroes.length} 位</span>${sec.note ? `<small>${esc(sec.note)}</small>` : ""}</div>
        <div class="tier-heroes" data-column="output" aria-label="${esc(sec.displayTitle || sec.title)} 输出">${cards.output.join("")}</div>
        <div class="tier-heroes" data-column="support" aria-label="${esc(sec.displayTitle || sec.title)} 辅助">${cards.support.join("")}</div>
      </section>`;
      })
      .join("");
    const chips = [
      ["all", "全部", index],
      ...source.sections.map((sec, i) => [
        `sec-${i}`,
        sec.displayTitle || sec.title,
        sec.heroes.length,
      ]),
    ];
    $("#content").innerHTML = /* HTML */ `${pageHero({
        mark: kind === "pvp" ? "战" : "推",
        kicker: "角色总览",
        title: kind === "pvp" ? "PVP 节奏榜(仅供参考,如有问题可要求调整)" : "PVE 节奏榜(仅供参考,如有问题可要求调整)",
        desc: "按梯度分为输出、辅助两列。点击头像查看推荐与原版技能；窄屏可左右滑动榜单。",
      })}${toolbar({ placeholder: "搜索武将 / 定位 / 推荐…", chips, showTabs: true })}
      <div class="board-actions">
        <span>头像总览 · 点击角色展开详情</span>
        <div>
          <button type="button" class="btn ghost" id="exportBoard">保存本页图片</button
          ><button type="button" class="btn ghost" id="exportCombined">保存PVP＋PVE合图</button>
        </div>
        <span id="boardExportStatus" role="status" aria-live="polite"></span>
      </div>
      <div class="mobile-board-lanes" aria-label="查看榜单列">
        <span>横向查看：</span><button type="button" data-board-lane="output">输出</button
        ><button type="button" data-board-lane="support">辅助</button>
      </div>
      <div class="board-legend">
        <span><i class="legend-custom">定</i>玩家定制</span>${conversionLegend()}<span
          ><i class="legend-power">威</i>威能</span
        ><span><i class="legend-memory">情</i>情章技能</span
        ><span><i class="legend-marriage">♥</i>婚纱同心技能</span>
      </div>
      <div
        class="tier-board-scroll"
        tabindex="0"
        aria-label="${kind.toUpperCase()}角色总览，窄屏可左右滑动"
      >
        <div class="tier-board">
          <div class="tier-board-heading">
            <strong>${kind.toUpperCase()}</strong>
            <span>输出 <small class="tier-column-count" data-column="output"></small></span>
            <span>辅助 <small class="tier-column-count" data-column="support"></small></span>
          </div>
          <div id="sections">${rows}</div>
        </div>
      </div>
      ${source.intro?.length
        ? `<details class="board-notes"><summary>版本说明</summary><ul class="bullet-list">${source.intro
            .map((t) => `<li>${esc(t)}</li>`)
            .join("")}</ul></details>`
        : ""}`;
    bindHeroCards(kind, state.heroes);
    bindToolbar();
    applyFilter();
    window.SNVX_BOARD?.mount(kind, {
      refresh: applyFilter,
      openDetail: (idx) => openHeroDetail(state.heroes[idx], kind),
    });
    $$("[data-board-lane]").forEach((btn) =>
      btn.addEventListener("click", () => showBoardLane(btn.dataset.boardLane)),
    );
    $("#exportBoard").addEventListener("click", () => exportTierImage(kind, false));
    $("#exportCombined").addEventListener("click", () => exportTierImage(kind, true));
  }
  function renderPvp() {
    renderTierPage("pvp");
  }
  function renderPve() {
    renderTierPage("pve");
  }
  async function exportTierImage(kind, combined) {
    const buttons = [$("#exportBoard"), $("#exportCombined")];
    buttons.forEach((b) => (b.disabled = true));
    const status = $("#boardExportStatus");
    status.textContent = "正在生成图片…";
    try {
      await window.SNVX_BOARD.exportImage(kind, combined);
      status.textContent = "图片已生成";
    } catch (error) {
      status.textContent = "图片未能生成，请重试。";
      console.error(error);
    } finally {
      buttons.forEach((b) => (b.disabled = false));
    }
  }

  function renderLongmai() {
    const groups = D.longmai;
    const total = groups.reduce((n, group) => n + group.entries.length, 0);
    const tabs = [["all", "全部", total]].concat(
      groups.map((group) => [group.title, group.title, group.entries.length]),
    );
    const orderedEntries = groups
      .flatMap((group) => group.entries)
      .sort(
        (a, b) =>
          Number(["PUR", "MR"].includes(a.quality)) - Number(["PUR", "MR"].includes(b.quality)),
      );
    const cards = orderedEntries
      .map((entry) => {
        const skills = entry.skills || [];
        const text = [
          entry.name,
          entry.quality,
          entry.hero_id,
          entry.type,
          entry.detail,
          ...skills.flatMap((skill) => [skill.name, skill.id, skill.condition, skill.mode]),
        ].join(" ");
        return `<article class="lm-card bonus-card" data-type="${esc(entry.type)}" data-text="${esc(
          text,
        )}" data-name="${esc(entry.name)}">
        ${imgTag(entry.avatar, "lm-avatar", entry.name)}
        <div class="lm-main">
          <div class="bonus-card-head"><h2 class="lm-name">${esc(
            entry.name,
          )} <span class="bonus-quality">${esc(
            entry.quality,
          )}</span></h2><span class="lm-type">${esc(entry.type)}</span></div>
          ${skills
            .map(
              (skill) =>
                `<section class="bonus-skill"><div class="bonus-skill-heading"><h3>${esc(
                  skill.name,
                )}</h3><span class="lm-rank">${esc(
                  skill.condition,
                )}</span><span class="bonus-mode">${esc(
                  skill.mode,
                )}</span></div><ul class="bonus-effects">${skill.effects
                  .map((effect) => `<li>${esc(effect)}</li>`)
                  .join(
                    "",
                  )}</ul><details class="bonus-source"><summary>查看技能完整说明</summary><div class="bonus-full-text">${esc(
                  skill.desc,
                )}</div><div class="bonus-identifiers">武将 ${esc(entry.hero_id)} · ${
                  skill.table === "Musou" ? "樱花" : "技能"
                } ${esc(skill.id)}</div></details></section>`,
            )
            .join("")}
        </div></article>`;
      })
      .join("");
    $("#content").innerHTML = /* HTML */ `${pageHero({
        mark: "技",
        kicker: "武将技能加成",
        title: "各类武将技能加成",
        desc: "查找龙脉采集、主线经验、副本产量与全体属性增益。每项列明所属武将、技能和生效条件。",
      })}
      <p class="bonus-checked">
        更新于 ${esc(D.bonusMeta.checkedAt)} ·
        覆盖${esc(D.bonusMeta.heroCount)}位已投放武将
      </p>
      ${toolbar({ placeholder: "搜索武将 / 技能 / 加成 / 命轮 / 生效方式…" })}
      <div class="chips bonus-tabs" id="typeTabs">
        ${tabs
          .map(
            ([id, label, count]) =>
              `<button class="chip ${id === state.type ? "active" : ""}" data-type="${esc(
                id,
              )}" type="button">${esc(label)} <span style="opacity:.55">${count}</span></button>`,
          )
          .join("")}
      </div>
      <div class="lm-grid bonus-grid" id="lmGrid">${cards}</div>
      <div class="panel bonus-notes">
        <div class="panel-title">查阅说明</div>
        <ul class="bullet-list">
          <li>龙脉只收录采集效率加成；占领或协防时的上阵要求按技能原文标明。</li>
          <li>主线类分别列出挂机经验、指定仙果经验和铜币加成；副本类列明玩法及对应产出。</li>
          <li>
            全体属性增益只收录战斗外、无需编队，或无条件的全体加属性条款；在场光环、血量条件、回合触发等战斗增益不收录。
          </li>
          <li>
            想给队友加生命上限，可以在「威能转血攻略」里查武将。
          </li>
        </ul>
      </div>`;
    bindToolbar();
    applyFilter();
  }

  // 英魂和天赋：两个分类分别展示，保留原表建议。
  function renderYinghun() {
    const groups = soulGroups(),
      total = groups.reduce((n, g) => n + g.entries.length, 0);
    const tabs = [
      ["all", "全部", total],
      ...groups.map((g) => [g.title, g.title, g.entries.length]),
    ];
    const renderEntry = (entry, group) =>
      `<article class="soul-card catalog-card catalog-${group.kind}" data-type="${esc(
        group.title,
      )}" data-text="${esc(
        [
          entry.name,
          soulDisplayName(entry),
          entry.effect,
          entry.suitable,
          group.title,
          group.kind === "talent" ? "龙脉 第四槽 第4槽 可选天赋" : "英魂 绝共鸣",
        ].join(" "),
      )}">${imgTag(
        entry.icon,
        "soul-icon",
        entry.name,
      )}<div class="catalog-card-body"><div class="catalog-card-head"><h3 class="soul-name">${esc(
        group.kind === "soul" ? soulDisplayName(entry) : entry.name,
      )}</h3><span class="catalog-kind">${
        group.kind === "soul" ? "英魂" : "第四槽天赋"
      }</span></div><dl class="catalog-facts"><div><dt>作用</dt><dd>${esc(
        entry.effect || "—",
      )}</dd></div><div><dt>适用建议</dt><dd>${esc(
        entry.suitable || "—",
      )}</dd></div></dl></div></article>`;
    $("#content").innerHTML = /* HTML */ `${pageHero({
        mark: "魂",
        kicker: "搭配速查",
        title: "英魂／天赋搭配",
        desc: "查看英魂搭配，以及龙脉第四天赋槽的可选天赋。",
      })}${toolbar({ placeholder: "搜索名称 / 作用 / 适用建议…" })}
      <div class="chips catalog-tabs" id="typeTabs">
        ${tabs
          .map(
            ([key, label, count]) =>
              `<button class="chip" type="button" data-type="${esc(key)}">${esc(label)} <span>${
                count
              }</span></button>`,
          )
          .join("")}
      </div>
      <div class="soul-catalog">
        ${groups
          .map(
            (group) =>
              `<section class="soul-section" data-catalog="${
                group.kind
              }"><div class="catalog-section-head"><div><h2>${esc(group.heading)}</h2><p>${esc(
                group.note,
              )}</p></div><span class="catalog-count">${
                group.entries.length
              } 项</span></div><div class="soul-grid">${group.entries
                .map((entry) => renderEntry(entry, group))
                .join("")}</div></section>`,
          )
          .join("")}
      </div>
      <p class="catalog-source-note">根据武将定位和养成进度选择搭配。</p>`;
    $(".page-hero").insertAdjacentHTML(
      "afterend",
      '<div class="guide-context"><span>攻略精选 · 搭配建议</span><div><a href="catalog.html?category=soul">查完整英魂图鉴 →</a><a href="catalog.html?category=talent">查完整天赋图鉴 →</a></div></div>',
    );
    bindToolbar();
    applyFilter();
  }

  // 超凡者推荐：只展示超凡者分类。
  function renderMount() {
    const entries = transcenders();
    $("#content").innerHTML = /* HTML */ `${pageHero({
        mark: "驭",
        kicker: "超凡者搭配",
        title: "超凡者推荐",
        desc: "查看超凡者的效果和适用对象，按主力输出、辅助或队伍需要选择。",
      })}
      ${toolbar({ placeholder: "搜索超凡者 / 效果 / 适用对象…" })}
      <div class="soul-grid">
        ${entries
          .map(
            (entry) =>
              `<article class="soul-card transcender-card" data-text="${esc(
                [entry.name, entry.effect, entry.suitable].join(" "),
              )}">${imgTag(
                entry.icon,
                "soul-icon",
                entry.name,
              )}<div style="min-width:0"><div class="soul-name">${esc(
                entry.name,
              )}</div><div class="soul-effect">${esc(
                entry.effect,
              )}</div><div class="soul-for"><b>适合：</b>${esc(
                entry.suitable || "—",
              )}</div></div></article>`,
          )
          .join("")}
      </div>`;
    $(".page-hero").insertAdjacentHTML(
      "afterend",
      '<div class="guide-context"><span>攻略精选 · 适用建议</span><a href="catalog.html?category=mount">查完整超凡者属性与技能 →</a></div>',
    );
    bindToolbar();
    applyFilter();
  }

  // 专武查询：列表仅展示目录，星级属性按当前配置计算。
  function weaponAttrText(attr) {
    const name = attr.name.replace(/\(%\)/g, "");
    const value = attr.percent
      ? `${attr.value / 100}%`
      : Number(attr.value).toLocaleString("zh-CN");
    return `${name}＋${value}`;
  }

  function weaponAttributesTable(entry, strengthLevel = 1) {
    const strength = D.weapons.strengthLevels.find((row) => row.level === strengthLevel);
    return `<table class="weapon-attribute-table"><caption>强化等级 ${strengthLevel} · 0～6 星基础属性</caption>
      <thead><tr><th scope="col">属性</th>${D.weapons.stars.map((row) => `<th scope="col">${row.star} 星</th>`).join("")}</tr></thead>
      <tbody>${entry.baseAttrs
        .map(
          (attr) =>
            `<tr><th scope="row">${esc(attr.name)}</th>${D.weapons.stars
              .map((row) => {
                // 整数运算，避免大数中间乘积的浮点误差；最终向下取整。
                const value =
                  (BigInt(attr.value) *
                    BigInt(10000 + row.attributeRate) *
                    BigInt(10000 + strength.rate)) /
                  100000000n;
                return `<td>${value.toLocaleString("zh-CN")}</td>`;
              })
              .join("")}</tr>`,
        )
        .join("")}</tbody></table>`;
  }

  function weaponFullContent(entry) {
    return `<section class="weapon-detail-section">
      <h2>六星额外属性</h2><div class="weapon-bonus">${entry.sixStarAttrs.map((a) => esc(weaponAttrText(a))).join("、")}</div>
      <p class="weapon-note">唯一效果：同时装备多把专武时，同类属性取最高值，不叠加。</p>
    </section>
    <section class="weapon-detail-section"><div class="weapon-section-heading"><h2>各星级基础属性</h2>
      <label class="weapon-strength-label">强化等级 <select id="weaponStrength" aria-label="专武强化等级">${D.weapons.strengthLevels.map((s) => `<option value="${s.level}">${s.level} 级${s.level === 1 ? "（初始）" : ""}</option>`).join("")}</select></label></div>
      <div class="weapon-table-scroll" id="weaponAttributes" tabindex="0" aria-label="各星级属性，可横向滚动">${weaponAttributesTable(entry)}</div>
      <p class="weapon-note">这里只算基础属性。突破、战纹等加成另算，技能效果以实战为准。</p></section>
    <section class="weapon-detail-section"><h2>各星级技能</h2>
      <div class="weapon-star-tabs" role="group" aria-label="选择技能星级">${entry.skillsByStar.map((s) => `<button type="button" class="chip ${s.star === 6 ? "active" : ""}" data-weapon-star="${s.star}" aria-pressed="${s.star === 6}">${s.star} 星</button>`).join("")}</div>
      <div id="weaponSkillContent" class="weapon-skill-content" aria-live="polite"></div>
    </section>
    <section class="weapon-detail-section"><h2>图鉴激活属性</h2><p>${entry.illustrationAttrs.map((a) => esc(weaponAttrText(a))).join("、")}</p><p class="weapon-note">图鉴属性独立列示，不计入上方专武基础属性。</p></section>`;
  }

  function bindWeaponDetail(entry, section) {
    $("#weaponStrength", section).addEventListener("change", (event) => {
      $("#weaponAttributes", section).innerHTML = weaponAttributesTable(
        entry,
        Number(event.target.value),
      );
    });
    function showSkill(star) {
      const skill = entry.skillsByStar.find((s) => s.star === star);
      $("#weaponSkillContent", section).innerHTML =
        `<h3>${esc(skill.name)} <small>${star} 星 · Skill ${skill.id}</small></h3><p>${esc(skill.desc)}</p>`;
      $$("[data-weapon-star]", section).forEach((button) => {
        const active = Number(button.dataset.weaponStar) === star;
        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", String(active));
      });
    }
    $$("[data-weapon-star]", section).forEach((button) =>
      button.addEventListener("click", () => showSkill(Number(button.dataset.weaponStar))),
    );
    showSkill(6);
  }

  function openWeaponDetail(entry, nested = false) {
    const heroes = entry.eligibleHeroes;
    const show = nested ? window.SNVX_REFERENCE.openHtml : openModal;
    show(`<div class="weapon-detail"><div class="weapon-detail-heading">${imgTag(entry.icon, "weapon-detail-icon", entry.name)}<div><span class="weapon-type">${esc(entry.type)}专武${entry.customized ? " · 玩家定制" : ""}</span><h1>${esc(entry.name)}</h1><p>ID ${entry.id}</p></div></div>
      <section class="weapon-detail-section"><h2>契约武将 <small>${heroes.length} 位</small></h2>
      <p class="weapon-note">名单内武将可激活专武技能；不同形态按同一母卡关联。</p><details class="weapon-hero-list"><summary>${esc(
        heroes
          .slice(0, 6)
          .map((h) => h.name)
          .join("、"),
      )}${heroes.length > 6 ? `等 ${heroes.length} 位，展开全部` : "（展开查看）"}</summary><div class="weapon-hero-tags">${heroes.map((h) => `<span title="武将 ID ${h.id}">${esc(h.name)}</span>`).join("")}</div></details></section>
      <div id="weaponFullContent"><p class="detail-empty" role="status">正在加载专武属性与技能…</p></div></div>`);
    const modal = $(nested ? "#referenceModal" : "#detailModal");
    $(".modal-panel", modal).setAttribute("aria-label", `专武详情：${entry.name}`);
    const section = $("#weaponFullContent", modal);
    async function load() {
      try {
        if (entry.detailReady === false) {
          entry.loading ||= fetch(`data/weapon/${entry.id}.json`, { credentials: "same-origin" })
            .then(async (response) => {
              if (!response.ok)
                throw Error(
                  response.status === 429
                    ? "查看过快，请稍等片刻再试。"
                    : "专武资料暂未加载，请重试。",
                );
              return response.json();
            })
            .then((full) => Object.assign(entry, full, { detailReady: true }))
            .finally(() => delete entry.loading);
          await entry.loading;
        }
        if (!section.isConnected) return;
        section.innerHTML = weaponFullContent(entry);
        bindWeaponDetail(entry, section);
      } catch (error) {
        if (!section.isConnected) return;
        section.innerHTML = `<p class="detail-empty">${esc(error.message)}</p><button type="button" class="btn ghost">重新加载</button>`;
        $("button", section).onclick = load;
      }
    }
    load();
  }

  function renderWeapons() {
    const entries = D.weapons.entries;
    $("#content").innerHTML =
      `${pageHero({ mark: "器", kicker: "专武资料查询", title: "专武图鉴", desc: "按名称或契约武将查找，比较 0～6 星属性和技能。" })}
      ${toolbar({ placeholder: "搜索专武名称 / 武将 / 技能 / ID…" })}
      <div class="chips weapon-type-tabs" id="typeTabs" role="group" aria-label="专武类型">${[
        ["all", "全部"],
        ["神", "神专武"],
        ["魔", "魔专武"],
      ]
        .map(
          ([type, label]) =>
            `<button type="button" class="chip" data-type="${type}">${label} <span>${type === "all" ? entries.length : entries.filter((e) => e.type === type).length}</span></button>`,
        )
        .join("")}</div>
      <div class="weapon-catalog"><div class="weapon-catalog-header" aria-hidden="true"><span>专武名称</span><span>契约武将</span><span>六星额外（唯一）</span><span>详情</span></div>
      ${entries
        .map(
          (
            e,
          ) => `<article class="weapon-row" data-type="${e.type}" data-name="${esc(e.name)}" data-text="${esc([e.name, e.originalName, e.id, ...e.eligibleHeroes.flatMap((h) => [h.name, h.originalName, h.id, ...(h.aliases || [])]), ...e.skillNames].join(" "))}">
        <div class="weapon-row-name">${imgTag(e.icon, "weapon-icon", e.name)}<div><h2>${esc(e.name)}</h2><small>${e.type}专武 · ${e.id}${e.customized ? " · 玩家定制" : ""}</small></div></div>
        <div class="weapon-row-heroes"><span class="weapon-mobile-label">契约武将</span><p>${esc(
          e.eligibleHeroes
            .slice(0, 3)
            .map((h) => h.name)
            .join("、"),
        )}</p>${e.eligibleHeroes.length > 3 ? `<small>等 ${e.eligibleHeroes.length} 位</small>` : ""}</div>
        <div class="weapon-row-bonus"><span class="weapon-mobile-label">六星额外（唯一）</span>${e.sixStarAttrs.map((a) => esc(weaponAttrText(a))).join("、")}</div>
        <button type="button" class="btn ghost weapon-open" data-weapon-id="${e.id}" aria-label="查看${esc(e.name)}的属性与技能">属性与技能<span aria-hidden="true"> ↗</span></button>
      </article>`,
        )
        .join("")}</div>`;
    $$("[data-weapon-id]").forEach((button) =>
      button.addEventListener("click", () =>
        openWeaponDetail(entries.find((e) => e.id === Number(button.dataset.weaponId))),
      ),
    );
    $(".page-hero").insertAdjacentHTML(
      "afterend",
      `<nav class="catalog-category-nav" aria-label="图鉴分类">${CATALOG_NAV.map(([id, label, href]) => `<a class="${id === "weapon" ? "active" : ""}" ${id === "weapon" ? 'aria-current="page"' : ""} href="${href}">${label.replace("图鉴", "")}<small>${id === "weapon" ? entries.length : window.SNVX_CATALOG.categories[id.replace("catalog-", "")].length}</small></a>`).join("")}</nav>`,
    );
    bindToolbar();
    applyFilter();
  }

  function buildSearchIndex() {
    const out = [];
    ["pvp", "pve"].forEach((kind) =>
      D[kind].sections.forEach((section) =>
        section.heroes.forEach((h) =>
          out.push({
            name: h.name,
            meta: `${h.role || ""} · ${section.title}`,
            text: [
              recommendationSearchText(h, kind),
              h.talentText,
              h.intro?.text,
              h.extra?.text,
              h.equip?.text,
              h.wuling?.text,
            ]
              .filter(Boolean)
              .join(" "),
            cat: kind.toUpperCase(),
            icon: h.avatar,
            href: `${kind}.html?q=${encodeURIComponent(h.name)}`,
          }),
        ),
      ),
    );
    D.longmai.forEach((g) =>
      g.entries.forEach((e) =>
        out.push({
          name: e.name,
          meta: `${e.type} · ${e.quality || ""} · ${e.condition || ""}`,
          text: [
            e.detail,
            ...(e.skills || []).map((skill) => `${skill.name} ${skill.id} ${skill.mode}`),
          ].join(" "),
          cat: "各类武将技能加成",
          icon: e.avatar,
          href: `longmai.html?q=${encodeURIComponent(e.name)}`,
        }),
      ),
    );
    soulGroups().forEach((g) =>
      g.entries.forEach((e) =>
        out.push({
          name: fourthTalentNames.has(e.name) ? e.name : soulDisplayName(e),
          meta: `${g.title} · ${e.effect}`,
          text: [
            e.suitable,
            g.kind === "talent" ? "龙脉 第四槽 第4槽 可选天赋" : "英魂 绝共鸣",
          ].join(" "),
          cat: "英魂／天赋搭配",
          icon: e.icon,
          href: `yinghun.html?q=${encodeURIComponent(e.name)}`,
        }),
      ),
    );
    transcenders().forEach((entry) =>
      out.push({
        name: entry.name,
        meta: entry.effect,
        text: entry.suitable,
        cat: "超凡者推荐",
        icon: entry.icon,
        href: `mount.html?q=${encodeURIComponent(entry.name)}`,
      }),
    );
    (D.weapons?.entries || []).forEach((entry) =>
      out.push({
        name: entry.name,
        meta: `${entry.type}专武 · 六星属性与技能`,
        text: [
          entry.id,
          entry.originalName,
          ...entry.eligibleHeroes.flatMap((h) => [h.name, h.originalName, ...(h.aliases || [])]),
          ...entry.skillNames,
        ].join(" "),
        cat: "专武图鉴",
        icon: entry.icon,
        href: `weapon.html?q=${entry.id}`,
      }),
    );
    Object.entries(window.SNVX_CATALOG?.categories || {}).forEach(([kind, entries]) => {
      const label = { hero: "武将图鉴", mount: "超凡者图鉴", soul: "英魂图鉴", talent: "天赋图鉴" }[
        kind
      ];
      entries.forEach((entry) =>
        out.push({
          name: entry.name,
          meta: entry.tags.join(" · "),
          text: entry.id + " " + (entry.subtitle || ""),
          cat: label,
          icon: entry.icon,
          href: `catalog.html?category=${kind}&id=${entry.id}`,
        }),
      );
    });
    out.push({
      name: "威能转血攻略",
      meta: "哪些命轮和装备能给队友加血",
      text: "主属性 面板 血量 加血 开战前 战斗中 场内 场外 生命 力量 敏捷 智力 体力 战力 命轮 共鸣 英魂 英灵 魏武 百里强袭 铁鹰 黑冰誓约 白毦 超凡者 神霄雷凰 飒露紫 Doro 武灵之力",
      cat: "养成攻略",
      href: "index.html?guide=power",
    });
    (window.SNVX_GAMEPLAY?.guides || []).forEach((guide) =>
      out.push({
        name: guide.name,
        meta: guide.tag + " · " + guide.pace,
        text: [guide.lead, guide.entry, guide.schedule, ...guide.alias, ...guide.steps.map((step) => step.title + " " + step.text)].join(" "),
        cat: "玩法入门",
        href: "gameplay.html?mode=" + encodeURIComponent(guide.id),
      }),
    );
    state.searchIndex = out.map((item) => ({
      ...item,
      nameKey: normalize(item.name),
      searchKey: normalize([item.name, item.meta, item.text, item.cat].join(" ")),
    }));
    state.searchCategory = "all";
  }

  function ensureSearchModal() {
    let m = $("#searchModal");
    if (m) return m;
    m = document.createElement("div");
    m.id = "searchModal";
    m.className = "modal search-modal";
    m.innerHTML = /* HTML */ `<div class="modal-backdrop" data-close></div>
      <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="globalSearchTitle">
        <div class="search-dialog-heading">
          <h2 id="globalSearchTitle">搜索攻略与图鉴</h2>
          <button class="dialog-close" type="button" data-close aria-label="关闭全站搜索">×</button>
        </div>
        <div class="search-box" id="globalSearchBox">
          <span class="s-icon">⌕</span
          ><input
            id="globalSearch"
            type="search"
            placeholder="武将、专武、英魂、天赋、加成效果…"
            aria-label="全站搜索关键词"
            aria-describedby="searchStatus"
            autocomplete="off"
          /><button class="s-clear" id="globalClear" type="button" aria-label="清空搜索关键词">
            ×
          </button>
        </div>
        <div class="chips search-categories" id="searchCategories" aria-label="搜索分类"></div>
        <div class="search-status" id="searchStatus" role="status" aria-live="polite"></div>
        <div class="search-results" id="searchResults"></div>
        <div class="search-hint">↑↓ 选择 · Enter 打开 · Esc 关闭</div>
      </div>`;
    document.body.appendChild(m);
    m.addEventListener("click", (e) => {
      if (e.target.closest("[data-close]")) closeSearch();
    });
    const input = $("#globalSearch");
    $("#globalClear").addEventListener("click", () => {
      input.value = "";
      renderSearchResults("");
      input.focus();
    });
    $("#searchCategories").addEventListener("click", (e) => {
      const button = e.target.closest("[data-search-category]");
      if (button) {
        state.searchCategory = button.dataset.searchCategory;
        renderSearchResults(input.value);
      }
    });
    input.addEventListener("input", () => renderSearchResults(input.value));
    input.addEventListener("keydown", (e) => {
      const rows = $$(".sr-row", m);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        state.activeSearch = rows.length
          ? Math.max(
              0,
              Math.min(state.activeSearch + (e.key === "ArrowDown" ? 1 : -1), rows.length - 1),
            )
          : 0;
        updateActiveSearch();
      } else if (e.key === "Enter") {
        e.preventDefault();
        rows[state.activeSearch]?.click();
      }
    });
    return m;
  }

  function openSearch() {
    closeNavigation();
    const active = document.activeElement;
    const opener =
      active && active !== document.body && active !== document.documentElement
        ? active
        : $("#searchTrigger");
    closeModal(false);
    const m = ensureSearchModal();
    state.searchCategory = "all";
    state.activeSearch = 0;
    $("#globalSearch").value = "";
    lockDialog(m, opener);
    renderSearchResults("");
    requestAnimationFrame(() => {
      if (m.classList.contains("open")) $("#globalSearch").focus();
    });
  }

  function closeSearch(restore = true) {
    unlockDialog($("#searchModal"), restore);
  }

  function renderSearchResults(value) {
    const box = $("#searchResults");
    if (!box) return;
    const categoryFocus = document.activeElement?.dataset.searchCategory;
    const query = normalize(value),
      tokens = words(value);
    const all = state.searchIndex.filter((item) =>
      tokens.every((token) => item.searchKey.includes(token)),
    );
    const categories = [...new Set(state.searchIndex.map((item) => item.cat))];
    $("#searchCategories").innerHTML = [["all", "全部"], ...categories.map((cat) => [cat, cat])]
      .map(
        ([key, label]) =>
          `<button class="chip ${
            state.searchCategory === key ? "active" : ""
          }" type="button" data-search-category="${key}" aria-pressed="${
            state.searchCategory === key
          }">${label} <span>${
            key === "all" ? all.length : all.filter((item) => item.cat === key).length
          }</span></button>`,
      )
      .join("");
    if (categoryFocus)
      $$("#searchCategories button")
        .find((button) => button.dataset.searchCategory === categoryFocus)
        ?.focus({ preventScroll: true });
    let items = all.filter(
      (item) => state.searchCategory === "all" || item.cat === state.searchCategory,
    );
    const score = (item) =>
      item.nameKey === query
        ? 0
        : item.nameKey.startsWith(query)
          ? 1
          : tokens.every((token) => item.nameKey.includes(token))
            ? 2
            : 3;
    if (query) items.sort((a, b) => score(a) - score(b));
    else if (state.searchCategory === "all") {
      const groups = categories.map((cat) => items.filter((item) => item.cat === cat));
      items = [];
      for (let index = 0; index < 40; index++)
        groups.forEach((group) => {
          if (group[index]) items.push(group[index]);
        });
    }
    const total = items.length;
    items = items.slice(0, 40);
    state.activeSearch = 0;
    $("#globalSearchBox").classList.toggle("has-value", !!value);
    $("#searchStatus").textContent =
      total > 40
        ? `匹配 ${total} 条，显示前40条；可选择分类继续缩小范围。`
        : query
          ? `匹配 ${total} 条`
          : "可直接输入关键词，或选择分类浏览。";
    if (!items.length) {
      box.innerHTML = /* HTML */ `<div class="sr-empty">
        没有找到“${esc(value)}”，可缩短关键词或切换分类。
      </div>`;
      return;
    }
    box.innerHTML = items
      .map(
        (item, index) =>
          `<a class="sr-row ${index === 0 ? "active" : ""}" href="${esc(item.href)}" data-idx="${
            index
          }">${
            item.icon
              ? imgTag(item.icon, "sr-icon", item.name)
              : `<span class="sr-icon ph">${esc(item.name.slice(0, 1))}</span>`
          }<span class="sr-main"><span class="sr-name">${esc(
            item.name,
          )}</span><span class="sr-meta">${esc(item.meta)}</span></span><span class="sr-cat">${esc(
            item.cat,
          )}</span></a>`,
      )
      .join("");
    versionPageLinks(box);
  }

  function updateActiveSearch() {
    const rows = $$(".sr-row");
    rows.forEach((r, i) => r.classList.toggle("active", i === state.activeSearch));
    const active = rows[state.activeSearch];
    if (active) active.scrollIntoView({ block: "nearest" });
  }

  function bindGlobalSearch() {
    $("#searchTrigger")?.addEventListener("click", openSearch);
    document.addEventListener("keydown", (e) => {
      const modal = document.querySelector(".modal.open");
      if (e.key === "Escape" && modal) {
        e.preventDefault();
        modal.id === "searchModal" ? closeSearch() : closeModal();
        return;
      }
      if (e.key === "Tab" && modal) {
        const nodes = $$(
          "a[href],button,input,select,textarea,summary,[tabindex='0']",
          modal,
        ).filter((el) => !el.disabled && el.getClientRects().length);
        const first = nodes[0],
          last = nodes[nodes.length - 1];
        if (!modal.contains(document.activeElement)) {
          e.preventDefault();
          first?.focus();
          return;
        }
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
        return;
      }
      const active = document.activeElement;
      if (
        e.key === "/" &&
        !modal &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !active?.isContentEditable &&
        !/INPUT|TEXTAREA|SELECT/.test(active?.tagName || "")
      ) {
        e.preventDefault();
        openSearch();
      }
      if (e.key === "Escape" && $("#mainNav.open")) {
        $("#navToggle").click();
        $("#navToggle").focus();
      }
    });
  }

  function observeEmpty() {
    applyFilter();
  }
  window.SNVX_UI = {
    lockDialog,
    unlockDialog,
    esc,
    imgTag,
    openModal,
    closeModal,
    normalize,
    versionPageLinks,
    openWeaponDetail,
  };
  /* ---------------- init ---------------- */
  readQueryFromUrl();
  renderChrome();
  bindGlobalSearch();
  buildSearchIndex();

  switch (page) {
    case "power": {
      // 只有打开攻略时才加载速查表，普通首页和节奏榜不下载这些资料。
      const style = document.createElement("link");
      style.rel = "stylesheet";
      style.href = "assets/css/power.css?v=" + encodeURIComponent(siteRevision);
      document.head.append(style);
      const content = $("#content");
      content.textContent = "正在打开威能攻略…";
      const loadGuide = (file, next) => {
        const script = document.createElement("script");
        script.src = file + "?v=" + encodeURIComponent(siteRevision);
        script.onload = next;
        script.onerror = () => {
          content.innerHTML = '<p class="panel">攻略暂时未能加载，请刷新重试。<a href="index.html">回到首页</a></p>';
        };
        document.body.append(script);
      };
      loadGuide("assets/power-data.js", () => loadGuide("assets/js/power.js", null));
      break;
    }
    case "gameplay":
    case "catalog":
      break;
    case "pvp":
      renderPvp();
      break;
    case "pve":
      renderPve();
      break;
    case "longmai":
      renderLongmai();
      break;
    case "yinghun":
      renderYinghun();
      break;
    case "weapon":
      renderWeapons();
      break;
    case "mount":
      renderMount();
      break;
    default:
      renderHome();
      break;
  }
  versionPageLinks();
  const backToTop = document.createElement("button");
  backToTop.className = "back-to-top";
  backToTop.type = "button";
  backToTop.hidden = true;
  backToTop.textContent = "↑";
  backToTop.setAttribute("aria-label", "返回页面顶部");
  document.body.appendChild(backToTop);
  const updateTopButton = () => {
    backToTop.hidden = window.scrollY < 600;
  };
  window.addEventListener("scroll", updateTopButton, { passive: true });
  updateTopButton();
  backToTop.addEventListener("click", () => {
    window.scrollTo({
      top: 0,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
    $(".brand")?.focus({ preventScroll: true });
  });
})();
