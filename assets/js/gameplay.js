// 玩法入门：一次阅读一个玩法，目录与搜索均不吸顶，手机使用紧凑选择框。
(() => {
  "use strict";
  if (document.body.dataset.page !== "gameplay") return;
  const { esc, normalize, versionPageLinks } = window.SNVX_UI;
  const data = window.SNVX_GAMEPLAY;
  const guides = data.guides;
  let selected = guides.find((g) => g.id === new URLSearchParams(location.search).get("mode")) || guides[0];
  const $ = (selector) => document.querySelector(selector);
  const content = $("#content");
  content.innerHTML = `
    <section class="playguide-heading">
      <p class="kicker">新手攻略</p>
      <h1>玩法入门</h1>
      <p>${esc(data.intro)}</p>
    </section>
    <div class="playguide-layout">
      <aside class="playguide-menu panel" aria-label="选择玩法">
        <label for="playguideSearch">找一个玩法</label>
        <input id="playguideSearch" type="search" placeholder="搜名称或关键词：盟战、挖矿、镜像…" autocomplete="off" />
        <label class="playguide-mobile-label" for="playguideSelect">选择玩法</label>
        <select id="playguideSelect" aria-label="选择要阅读的玩法"></select>
        <div class="playguide-menu-list" id="playguideMenu"></div>
        <p class="playguide-menu-status" id="playguideMenuStatus" role="status" aria-live="polite"></p>
      </aside>
      <article class="panel playguide-article" id="playguideArticle" aria-labelledby="playguideTitle"></article>
    </div>`;
  const searchText = (g) => normalize([g.name, ...g.alias, g.tag, g.lead, g.entry, g.pace, ...g.steps.map((s) => s.title + s.text), ...g.pitfalls.map((s) => s.title + s.text)].join(" "));
  function drawMenu() {
    const tokens = normalize($("#playguideSearch").value).split(/\s+/).filter(Boolean);
    const filtered = guides.filter((g) => tokens.every((token) => searchText(g).includes(token)));
    $("#playguideMenu").innerHTML = filtered.map((g) => `
      <button type="button" data-playguide="${g.id}" class="playguide-menu-item ${selected.id === g.id ? "active" : ""}" aria-pressed="${selected.id === g.id}">
        <strong>${esc(g.name)}</strong><span>${esc(g.tag)}</span>
      </button>`).join("");
    $("#playguideSelect").innerHTML = filtered.length
      ? filtered.map((g) => `<option value="${g.id}" ${selected.id === g.id ? "selected" : ""}>${esc(g.name)} · ${esc(g.tag)}</option>`).join("")
      : '<option value="">没有匹配的玩法</option>';
    if (filtered.length && !filtered.some((g) => g.id === selected.id)) $("#playguideSelect").selectedIndex = -1;
    $("#playguideSelect").disabled = !filtered.length;
    $("#playguideMenuStatus").textContent = filtered.length ? `共 ${filtered.length} 个玩法 · 点击查看步骤` : "没有匹配的玩法，试试缩短关键词。";
  }
  const list = (items) => `<ul>${items.map((text) => `<li>${esc(text)}</li>`).join("")}</ul>`;
  function drawArticle() {
    const g = selected;
    $("#playguideArticle").innerHTML = `
      <header class="playguide-article-header"><span class="playguide-tag">${esc(g.tag)}</span><h2 id="playguideTitle">${esc(g.name)}</h2><p class="playguide-lead">${esc(g.lead)}</p></header>
      <dl class="playguide-facts"><div><dt>从哪进</dt><dd>${esc(g.entry)}</dd></div><div><dt>怎么打</dt><dd>${esc(g.pace)}</dd></div><div><dt>时间安排</dt><dd>${esc(g.schedule)}</dd></div></dl>
      <div class="playguide-first"><strong>第一次先做这件事</strong><p>${esc(g.first)}</p></div>
      <section class="playguide-block"><h3>参加前准备</h3>${list(g.prep)}</section>
      <section class="playguide-block"><h3>一步一步怎么玩</h3><ol class="playguide-steps">${g.steps.map((s) => `<li><strong>${esc(s.title)}</strong><p>${esc(s.text)}</p></li>`).join("")}</ol></section>
      <section class="playguide-block"><h3>能拿什么奖励</h3>${list(g.rewards)}</section>
      <section class="playguide-block"><h3>新手常见疑问</h3><dl class="playguide-questions">${g.pitfalls.map((s) => `<div><dt>${esc(s.title)}</dt><dd>${esc(s.text)}</dd></div>`).join("")}</dl></section>
      ${g.id === "dragon-mine" ? '<p class="playguide-related">想找采集加成武将？查看 <a href="longmai.html?type=龙脉加成">各类武将技能加成</a>。</p>' : ""}
      ${g.id === "dragon-realm" ? '<button type="button" class="btn ghost playguide-related" data-playguide="dragon-mine">先看普通龙脉怎么玩</button>' : ""}
      <details class="playguide-original"><summary>展开游戏内简介，核对完整规则</summary><p>以下为游戏内简介文字。具体日期、动态名额和开放状态请看本期游戏界面。</p>${g.originalRules.map((r) => `<div class="playguide-rule-text">${esc(r.text.replace(/\{\d+\}/g, "（本期界面显示）").replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, ""))}</div>`).join("")}</details>`;
    versionPageLinks($("#playguideArticle"));
  }
  function select(id, push = true) {
    const next = guides.find((g) => g.id === id);
    if (!next) return;
    selected = next;
    if (push) {
      const url = new URL(location.href);
      url.searchParams.set("mode", selected.id);
      history.pushState({}, "", url);
    }
    drawMenu();
    drawArticle();
  }
  content.addEventListener("click", (event) => {
    const button = event.target.closest("[data-playguide]");
    if (button) select(button.dataset.playguide);
  });
  $("#playguideSearch").addEventListener("input", drawMenu);
  $("#playguideSelect").addEventListener("change", (event) => select(event.target.value));
  window.addEventListener("popstate", () => select(new URLSearchParams(location.search).get("mode") || guides[0].id, false));
  drawMenu();
  drawArticle();
})();
