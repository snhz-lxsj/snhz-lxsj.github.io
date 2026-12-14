// 威能转血攻略。说明文字在这里维护，武将、命轮和倍率由 tools/build_power_guide.py 生成。
(() => {
  "use strict";
  const { esc, normalize } = window.SNVX_UI;
  const guide = window.SNVX_POWER;
  const index = window.SNVX_CATALOG.categories;
  const root = document.getElementById("content");
  const $ = (selector) => root.querySelector(selector);
  // 搜索、名单和直达链接共用转血武将名单，按具体形态 ID 区分同名武将。
  const converters = index.hero.filter((hero) => guide.life[hero.id]?.length);
  const byId = new Map(converters.map((hero) => [hero.id, hero]));
  // 面板技能排在战斗技能之前。装备基础属性、强化和单件词条不计作技能。
  function skillsFor(hero) {
    const rows = guide.heroes[hero.id].map((id) => guide.skills[id]);
    return rows.concat(guide.extras[hero.id] || [])
      .filter((sk) => sk.effects.self || sk.effects.team || sk.effects.battle)
      .sort((a, b) => Number(!!a.effects.battle) - Number(!!b.effects.battle));
  }

  // 点击图标或名称，直接使用本页图鉴小窗。
  const detail = (kind, item) =>
    `type="button" data-reference-kind="${kind}" data-reference-id="${esc(item.id)}" data-reference-name="${esc(item.name)}" aria-haspopup="dialog" aria-label="查看${esc(item.name)}详情"`;
  const picture = (item) => `<img src="${esc(item.icon)}" width="54" height="54" alt="">`;
  const lookupItem = (kind, id) => {
    const list = kind === "weapon" ? window.SNVX_WEAPONS.entries : index[kind];
    return list.find((item) => String(item.id) === String(id));
  };
  function itemButton(kind, id, subtitle = "") {
    const item = lookupItem(kind, id);
    return `<button class="pw-item" ${detail(kind, item)}>${picture(item)}
      <span>${esc(item.name)}${subtitle ? `<small>${esc(subtitle)}</small>` : ""}</span>
      <span aria-hidden="true">›</span></button>`;
  }
  function sourceRow(kind, id, skill, text) {
    return `<div class="pw-source">${itemButton(kind, id, skill)}<p>${text}</p></div>`;
  }
  function sectionHeading(number, text) {
    return `<h2 class="pw-heading"><span aria-hidden="true">${number}</span>${text}</h2>`;
  }
  const heroButton = (id) => `<button type="button" class="pw-choice" data-hero="${id}">${esc(byId.get(id).name)}</button>`;
  const lifeIds = [...byId.keys()].sort((a, b) => a - b);
  function lifeList() {
    return ["力量", "智力", "敏捷"].map((stat) => {
      const ids = lifeIds.filter((id) => guide.life[id][0][1] === stat);
      return `<div class="pw-family"><b>${stat}转血</b><div class="pw-options">${ids.map(heroButton).join("")}</div></div>`;
    }).join("");
  }
  const mountSkills = [
    [100604771, "DoroDoro"],
    [336013, "紫电奔腾"],
    [336010, "烈火轰雷"],
  ];
  function mountCharts() {
    return mountSkills.map(([id, skill]) =>
      `<div class="pw-mount">${itemButton("mount", id, skill)}
        <dl>${guide.mounts[id].map((rate, star) =>
          `<div><dt>${star} 星</dt><dd>${rate}%</dd></div>`).join("")}</dl></div>`
    ).join("");
  }

  function weaponLines() {
    return guide.weapons.map(({ id, skill, stats, rates }) => {
      const effect = stats.length === 3 ? "力量、智力、敏捷各" : stats[0];
      const note = id === 504116 ? "血量越低，加得越多。"
        : id === 504441 ? "登场时还给在场队友加力量、智力和敏捷。5～6 星时，每项增加携带者智力的 25%。"
        : "";
      return `<div class="pw-weapon">
        ${itemButton("weapon", id, skill)}
        <div><b>${effect}＋${rates[5]}</b>${note ? `<p>${note}</p>` : ""}
          <details><summary>看各星级加成</summary>
            <dl>${rates.map((rate, star) =>
              `<div><dt>${star === 5 ? "5～6" : star} 星</dt><dd>${rate}</dd></div>`).join("")}</dl>
          </details>
        </div>
      </div>`;
    }).join("");
  }

  const labels = { self: "加武将面板", team: "加全体武将面板", battle: "战斗中才加" };
  const skillLabel = (type) =>
    `<span class="pw-label"><span class="pw-tag pw-${type}">${labels[type]}</span><span aria-hidden="true">：</span></span>`;

  root.classList.add("pw");
  root.innerHTML = `
    <article aria-labelledby="pw-title">
      <header class="pw-intro">
        <p class="pw-eyebrow">养成攻略 <span>超变服 · 2026 版</span></p>
        <h1 id="pw-title">威能转血，哪些技能有用？</h1>
        <p>有些武将解锁威能后，能用自己的力量、智力或敏捷<strong>提高队友的生命上限</strong>。这就叫「转血」，不上阵也有效。</p>
        <dl class="pw-basics" aria-label="技能标签说明">
          <div>
            <dt>${skillLabel("self")}</dt>
            <dd><strong>加对属性就能转血。</strong>开战前就能在武将详情里看到加成。比如靠力量转血，增加力量有用，增加体力没用。</dd>
          </div>
          <div>
            <dt>${skillLabel("battle")}</dt>
            <dd><strong>不能转血。</strong>只在战斗中生效，哪怕力量增加 300%，也不算进转血。</dd>
          </div>
        </dl>
        <div class="pw-compare">
          <button class="pw-self" ${detail("soul", lookupItem("soul", 25))}>
            ${picture(lookupItem("soul", 25))}
            <span><b>魏武英魂 · 能转血</b>四件都达到 5 星或以上，面板力量、智力、敏捷各加 40%。</span>
          </button>
          <button class="pw-battle" ${detail("soul", lookupItem("soul", 11))}>
            ${picture(lookupItem("soul", 11))}
            <span><b>铁鹰英魂 · 不能转血</b>穿齐四件，登场或复活时才加主属性，数值等于自身体力的 10%。</span>
          </button>
        </div>
        <nav class="pw-jumps" aria-label="攻略目录">
          <a href="#pw-lookup">查武将</a><a href="#pw-equip">英魂与英灵</a>
          <a href="#pw-mount">超凡者</a><a href="#pw-talent">龙魂天赋</a>
          <a href="#pw-battle">战斗中的加成</a><a href="#pw-weapons">专武技能</a>
        </nav>
      </header>
      <section class="pw-block" id="pw-lookup">
        ${sectionHeading("01", "哪些武将能转血？")}
        <p>从下面的名单中选一位武将，看看该加哪项属性、威能几级生效、能给谁加血。比如「力量转血」就看面板上的力量，加体力不能帮队友转血。</p>
        <form id="pw-filter" role="search">
          <label for="pw-query">查转血武将、英魂、英灵、超凡者、天赋或专武</label>
          <div class="pw-field"><input id="pw-query" type="search" placeholder="输入转血武将名、道具名或技能名" maxlength="50" autocomplete="off"><button type="submit">查询</button></div>
          <div id="pw-hits" hidden></div>
        </form>
        <div id="pw-source-results" aria-live="polite" hidden></div>
        <details class="pw-roster">
          <summary>按属性查看 ${lifeIds.length} 位转血武将</summary>
          ${lifeList()}
        </details>
        <div id="pw-selected" aria-live="polite" hidden></div>
      </section>
      <section class="pw-block pw-panel" id="pw-equip">
        ${sectionHeading("02", "能转血的英魂和英灵")}
        <p>四件套要给同一名武将穿齐同一套的风、林、火、山。英灵单独装备。</p>
        ${sourceRow("soul", 25, "百里强袭 · 五星共鸣",
          "四件都到 <b>5 星或以上</b>，力量、智力、敏捷各加 <b>40%</b>。用哪项转血，就看哪一项。")}
        ${sourceRow("soul", 2, "诡异秘杀 · 四件套",
          "白毦（白毛）直接加武将的主属性。四件都是虹品质时，主角每级加 <b>240 点</b>。例如主角 1,000 级，穿戴者就能多 24 万点主属性。")}
        <details class="pw-quality"><summary>白毦混穿不同品质怎么算？</summary>
          <p>按四件里最低的品质算。主角每升一级，绿加 50、蓝加 80、紫加 120、橙加 160、红加 200、虹加 240 点主属性。</p>
        </details>
        <div class="pw-source">
          <div class="pw-plain"><b>白毦英灵</b><small>诡异秘杀 · 六星英灵</small></div>
          <p>装备后，主角每级加 <b>240 点</b>主属性。和虹品质白毦四件套一起用时，两边的「诡异秘杀」只算一次。</p>
        </div>
        <div class="pw-sets"><h3>这六套一转蛊也有「诡异秘杀」</h3>
          <p>选其中一种穿齐四件，主角每级加 <b>240 点</b>主属性。不同名字的蛊混穿，凑不出这个技能。</p>
          <div class="pw-items">${guide.panelSets.filter(id => id !== 2).map(id => itemButton("soul", id)).join("")}</div>
        </div>
      </section>
      <section class="pw-block pw-panel" id="pw-mount">
        ${sectionHeading("03", "能转血的超凡者")}
        <p>装备后，力量、智力、敏捷各加下表的百分比。只看当前星级。</p>
        ${mountCharts()}
      </section>
      <section class="pw-block pw-panel" id="pw-talent">
        ${sectionHeading("04", "能转血的龙魂天赋")}
        <p>选跟武将主属性对应的天赋。主角每升 1 级，龙魂 5 级解锁的天赋加 60 点，龙魂 35 级解锁的天赋加 120 点。</p>
        <div class="pw-items">${guide.talents.map(id => itemButton("talent", id)).join("")}</div>
        <details class="pw-explain"><summary>点了龙魂共鸣，能多加多少？</summary>
          <p>对应天赋的共鸣每提高 1 级，5 级天赋额外加「主角等级 × 30」点，35 级天赋额外加「主角等级 × 60」点。</p>
          <p>比如主角 1,000 级，选了龙魂 5 级的力量天赋，原本加 6 万力量。对应共鸣到 1 级再加 3 万，合计加 9 万力量。</p>
        </details>
      </section>
      <section class="pw-block pw-combat" id="pw-battle">
        ${sectionHeading("05", "这些技能要开打才加属性")}
        <p>下面的加成只在战斗中生效，不能用来给队友转血。</p>
        ${sourceRow("soul", 11, "黑冰誓约 · 四件套",
          "登场或复活时，主属性增加自身<b>体力的 10%</b>。比如体力有 10 万，战斗中就多 1 万主属性。")}
        <div class="pw-source">
          <div class="pw-plain"><b>铁鹰英灵</b><small>黑冰誓约 · 六星英灵</small></div>
          <p>也是登场或复活时增加<b>体力的 10%</b>。和铁鹰四件套一起用，技能只算一次。</p>
        </div>
        ${sourceRow("soul", 100000025, "八转天网仙蛊 · 四件套",
          "登场时，体力加 <b>60%</b>。")}
      </section>
      <section class="pw-block pw-combat" id="pw-weapons">
        ${sectionHeading("06", "专武技能能转血吗？")}
        <p><strong>不能。</strong>目前没有专武契约技能能直接提高武将面板上的力量、智力或敏捷。下面这些技能由对应武将装备专武后，在战斗中生效。表里先列出 5～6 星的技能效果。</p>
        <div class="pw-weapons">${weaponLines()}</div>
      </section>
    </article>`;

  function conversionHint(type, values, attr) {
    // 面板效果只计入该武将威能指定的属性。技能同时加体力时要区分。
    const used = type !== "battle" && values.some(value => value.startsWith(attr + "＋"));
    const text = !used ? "不能转血" : values.length > 1 ? `仅${attr}能转血` : "能转血";
    return `<span class="pw-verdict pw-${used ? "self" : "battle"}">${text}</span>`;
  }

  function skillRow(skill, attr) {
    const parts = Object.entries(skill.effects).filter(([type]) => labels[type]).map(([type, values]) =>
      `<div class="pw-line">${skillLabel(type)}
         <span>${esc(values.join("、"))} ${conversionHint(type, values, attr)}</span>
       </div>`);
    return `<li><div class="pw-skill-name"><b>${esc(skill.label || "命轮＋" + skill.stage)}</b>${esc(skill.name)}</div>
      ${parts.join("")}</li>`;
  }
  const target = (camp) => camp === "全体" ? "全体武将" : "「" + camp + "」阵营武将";
  function healthRows(hero) {
    const nodes = guide.life[hero.id];
    const attr = nodes[0][1];
    return `<div class="pw-health">
      <h4>${attr}转血</h4>
      <p>给这名武将选加${attr}的技能。面板上每多 1 点${attr}，队友就能按下面已解锁的等级多加血。各级加成可以叠加。</p>
      ${nodes.map(([level, , ratio, camp]) => `<div class="pw-node"><b>威能 ${level} 级</b><span>${target(camp)}</span><strong>＋${ratio} 生命</strong></div>`).join("")}
      <details class="pw-math">
        <summary>算一算，队友能多多少血？</summary>
        <div class="pw-inputs">
          <label>已解锁的威能<select id="pw-tier">${nodes.map(([stage], idx) => `<option value="${idx}">威能 ${stage} 级</option>`).join("")}</select></label>
          <label>${attr}多了几点<input id="pw-delta" inputmode="numeric" type="text" value="1000" maxlength="15"></label>
        </div>
        <output id="pw-output" aria-live="polite"></output>
        <p class="pw-quiet">填技能生效后面板上多出的${attr}。比如从 10,000 涨到 11,000，就填 1000。这里没算羁绊和队友自己的生命加成。</p>
      </details>
    </div>`;
  }
  function calculate(id) {
    const output = $("#pw-output");
    const value = $("#pw-delta").value.trim().replace(/[,， ]/g, "");
    if (!/^\d{1,13}$/.test(value)) {
      output.textContent = "请填入实际增加的整数，最多 13 位。";
      return;
    }
    const groups = new Map();
    guide.life[id].slice(0, Number($("#pw-tier").value) + 1).forEach(([, , rate, camp]) => {
      groups.set(camp, (groups.get(camp) || 0) + rate);
    });
    output.textContent = [...groups].sort(([a], [b]) => Number(b === "全体") - Number(a === "全体")).map(([camp, rate]) =>
      target(camp) + "每人" + (camp !== "全体" && groups.has("全体") ? "另外" : "") +
      "增加 " + (Number(value) * rate).toLocaleString("zh-CN") + " 点基础生命").join("，") + "。";
  }

  const query = $("#pw-query");
  const results = $("#pw-hits");
  const response = $("#pw-selected");
  const roster = $(".pw-roster");
  const clean = (value) => normalize(value).replace(/\s/g, "").replaceAll("白毛", "白毦");
  // 结果直接复用正文的技能行，调星级或改说明只需维护一处。
  const sourceIndex = [];
  function indexSources(selector, timing, category, extra = "") {
    root.querySelectorAll(selector).forEach((node) => {
      const name = node.querySelector(".pw-item, .pw-plain")?.textContent || "";
      sourceIndex.push({ node, timing, text: clean((category === "英魂与英灵" ? "" : category) + name + extra) });
    });
  }
  indexSources("#pw-equip .pw-source", "self", "英魂与英灵");
  indexSources("#pw-equip .pw-sets", "self", "英魂", $("#pw-equip .pw-sets").textContent);
  indexSources("#pw-mount .pw-mount", "self", "超凡者");
  indexSources("#pw-talent .pw-items", "self", "龙魂天赋", "龙魂共鸣" + $("#pw-talent .pw-items").textContent);
  indexSources("#pw-battle .pw-source", "battle", "英魂与英灵");
  indexSources("#pw-weapons .pw-weapon", "battle", "专武");

  function showSources(term) {
    const container = $("#pw-source-results");
    container.replaceChildren();
    const found = term ? sourceIndex.filter(entry => entry.text.includes(term)) : [];
    container.hidden = !found.length;
    if (!found.length) return false;
    for (const timing of ["self", "battle"]) {
      const rows = found.filter(entry => entry.timing === timing);
      if (!rows.length) continue;
      const group = document.createElement("div");
      group.className = "pw-match pw-" + timing;
      const title = document.createElement("strong");
      title.className = "pw-tag";
      title.textContent = labels[timing];
      group.append(title);
      for (const {node} of rows) {
        const result = node.cloneNode(true);
        if (node.matches(".pw-items")) {
          group.append($("#pw-talent > p").cloneNode(true));
        } else if (node.matches(".pw-mount") && !group.querySelector(".pw-mount")) {
          const hint = document.createElement("p");
          hint.textContent = "力量、智力、敏捷各加下表的百分比。";
          group.append(hint);
        } else if (node.matches(".pw-weapon")) {
          const hint = document.createElement("p");
          hint.textContent = "对应武将装备后，技能只在战斗中加属性，不能转血。下方显示 5～6 星的技能效果。";
          if (!group.querySelector(".pw-weapon")) group.append(hint);
        }
        group.append(result);
        if (node.matches(".pw-items")) group.append($("#pw-talent details").cloneNode(true));
      }
      container.append(group);
    }
    return true;
  }

  const search = converters.map((hero) => ({
    hero,
    name: clean(hero.name),
    skills: skillsFor(hero).map((skill) => clean(skill.name)),
  }));
  function drawHero(hero) {
    root.querySelectorAll("[data-hero]").forEach((btn) =>
      btn.setAttribute("aria-pressed", String(Number(btn.dataset.hero) === hero?.id)));
    response.hidden = !hero;
    if (!hero) {
      response.replaceChildren();
      return;
    }
    const parts = skillsFor(hero);
    response.innerHTML = `
      <div class="pw-hero">
        ${picture(hero)}
        <div><h3>${esc(hero.name)}</h3><span>${esc(hero.tags.join(" · "))}</span></div>
        <button class="pw-link pw-card-detail" ${detail("hero", hero)}>武将详情</button>
      </div>
      <div class="pw-columns">
        ${healthRows(hero)}
        <div class="pw-mandate">
          <h4>哪些技能加属性？</h4>
          ${parts.length ? `<ul>${parts.map(skill => skillRow(skill, guide.life[hero.id][0][1])).join("")}</ul>` :
            '<p class="pw-quiet">暂无相关技能。</p>'}
        </div>
      </div>`;
    $("#pw-tier").addEventListener("change", () => calculate(hero.id));
    $("#pw-delta").addEventListener("input", () => calculate(hero.id));
    calculate(hero.id);
  }
  // 首次进入不替玩家选武将。带有武将 ID 的详情链接仍可直达。
  const initialUrl = new URL(location.href);
  let current = byId.get(Number(initialUrl.searchParams.get("hero")));
  // 旧链接可能指向没有转血威能的形态，直接展开名单供玩家选择。
  if (!current && initialUrl.searchParams.has("hero")) {
    initialUrl.searchParams.delete("hero");
    history.replaceState(history.state, "", initialUrl);
    roster.open = true;
  }
  let matches = [];
  function lookup() {
    const term = clean(query.value);
    const foundSource = showSources(term);
    results.hidden = !term;
    results.innerHTML = "";
    if (!term) {
      matches = [];
      drawHero(current);
      return;
    }
    const rank = (item) => {
      if (item.name === term || String(item.hero.id) === term) return 0;
      if (item.skills.includes(term)) return 1;
      if (item.name.includes(term)) return 2;
      if (item.skills.some((name) => name.includes(term))) return 3;
      return 4;
    };
    matches = search.map((item) => ({ hero: item.hero, score: rank(item) }))
      .filter((item) => item.score < 4).sort((a, b) => a.score - b.score).map((item) => item.hero);
    if (!matches.length) {
      drawHero(null);
      results.hidden = foundSource;
      if (!foundSource) results.textContent = "没有匹配的转血武将或技能。可以展开下方名单查看。";
      return;
    }
    const limit = 12;
    results.innerHTML = `<p class="pw-quiet">找到 ${matches.length} 位转血武将${matches.length > limit ? "，先列前 12 位，可继续输入" : "，点名字查看"}。</p>
      <div class="pw-options">${matches.slice(0, limit).map((h) => heroButton(h.id)).join("")}</div>`;
    drawHero(matches.length === 1 ? matches[0] : null);
  }
  function select(hero) {
    current = hero;
    query.value = "";
    // 名单展开时保留选将区域，方便在原位置连续切换武将。
    const keepList = roster.open;
    const before = keepList ? roster.getBoundingClientRect().top : 0;
    lookup();
    if (keepList) {
      const shift = roster.getBoundingClientRect().top - before;
      if (Math.abs(shift) > 1) window.scrollBy({ top: shift, behavior: "instant" });
    }
    const url = new URL(location.href);
    url.searchParams.set("hero", current.id);
    url.hash = "pw-lookup";
    history.replaceState(null, "", url);
    if (keepList) return;
    if (response.getBoundingClientRect().top > window.innerHeight * 0.60 ||
        response.getBoundingClientRect().top < 85) response.scrollIntoView({ block: "start" });
  }
  query.addEventListener("input", lookup);
  $("#pw-filter").addEventListener("submit", (event) => {
    event.preventDefault();
    if (matches.length === 1) select(matches[0]);
    else if (matches.length > 1) results.querySelector("button")?.focus();
    else if (!query.value) query.focus();
  });
  root.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-hero]");
    const hero = btn && byId.get(Number(btn.dataset.hero));
    if (hero) select(hero);
  });
  drawHero(current);
  if (location.hash.startsWith("#pw-")) {
    const section = document.getElementById(location.hash.slice(1));
    if (section) requestAnimationFrame(() => section.scrollIntoView({ block: "start" }));
  }
})();
