// 图鉴与武将详情共用的属性／技能内容，避免两套展示口径。
(() => {
  "use strict";
  const { esc, imgTag } = window.SNVX_UI;
  const labels = { hero: "武将图鉴", mount: "超凡者图鉴", soul: "英魂图鉴", talent: "天赋图鉴" };
  function profileIcon(src, cls, alt, category) {
    return category === "soul" && src
      ? `<span class="${cls} soul-icon-frame">${imgTag(src, "soul-icon-art", alt)}</span>`
      : imgTag(src, cls, alt);
  }
  // 只转换面向玩家的标签，保留原始数据和筛选键。
  function displayLabel(value) {
    return String(value)
      .replaceAll("（配置原值）", "（原始系数）")
      .replaceAll("（隐藏配置）", "（非常规）")
      .replaceAll("模板总数", "部位款式总数")
      .replaceAll("常规显示模板", "常规款式")
      .replaceAll("未命名配置", "未命名天赋")
      .replaceAll("配置条数", "收录条数")
      .replace(/配置位置类型：([0-9]+)；解锁龙魂等级：/g, "位置类型 $1 · 龙魂解锁等级 ")
      .replace(/^状态配置：\{'1': (\d+)\}$/, "状态编号 $1");
  }
  function skillText(sk) {
    // 仅校准烈火轰雷五星的三项面板加成，保留阵营、伤害等其他百分比。
    if (Number(sk.id) !== 5685 || !sk.name.startsWith("烈火轰雷")) return displayLabel(sk.desc);
    return sk.desc.replace(/(力量值|智力值|敏捷值)\+50%/g, "$1+40%");
  }
  function skillHTML(sk) {
    return `<article class="catalog-skill"><div><span>${esc(sk.label)}</span><small>ID ${esc(sk.id)}</small></div><h3>${esc(sk.name)}</h3><p>${esc(skillText(sk))}</p></article>`;
  }
  function render(p, category) {
    const catalogIcon = (src, cls, alt) => profileIcon(src, cls, alt, category);
    // 目录随页面版本更新；即使接口仍缓存旧资料，也能展示最新的共鸣补充。
    const resonance = category === "soul" ?
      window.SNVX_CATALOG?.categories.soul.find((entry) => String(entry.id) === String(p.id))?.resonance || p.resonance : null;
    const resonanceHTML = resonance ? `<section class="catalog-variant-panel soul-resonance-panel"><h2>五星套装共鸣技能</h2>
      <p>${esc(resonance.configured ? "激活条件为 " + resonance.activation : "这套英魂没有五星共鸣技能。")}</p>
      ${(resonance.skills || []).map(skillHTML).join("")}</section>` : "";
    return `<div class="encyclopedia-detail-heading">${catalogIcon(p.icon, "encyclopedia-detail-icon", p.name)}<div><span class="detail-kicker">${labels[category]}</span><h1>${esc(p.name)}</h1><p>ID ${esc(p.id)} · ${esc(displayLabel(p.tags.join(" / ")))}</p></div></div>
      <dl class="encyclopedia-facts">${(p.facts || []).map(([k, v]) => `<div><dt>${esc(displayLabel(k))}</dt><dd>${esc(v || "—")}</dd></div>`).join("")}</dl>
      ${p.calculation ? `<p class="catalog-calculation">${esc(category === "soul" ? "随机属性是可能出现的选项，只计算实际获得的词条。" : p.calculation)}</p>` : ""}
      ${p.statModel ? `<section class="catalog-calculator"><h2>星级／强化属性预览</h2><div><label>星级 <select id="mountStar">${p.statModel.stars.map((s) => `<option value="${s.star}">${s.star}星</option>`).join("")}</select></label><label>强化等级 <select id="mountLevel">${p.statModel.levels.map((s) => `<option value="${s.level}">${s.level}级</option>`).join("")}</select></label></div><ul id="mountStats"></ul><small>仅计算基础、星级和强化，不含突破与记忆。</small></section>` : ""}
      ${resonanceHTML}
      ${p.variants ? `<section class="catalog-variant-panel"><h2>品质／星级／部位</h2><label>选择部位<select id="soulVariant">${p.variants.map((v, i) => `<option value="${i}">${esc(displayLabel(v.name))} · ID ${v.id}</option>`).join("")}</select></label><ul id="soulVariantDetails"></ul></section>` : ""}
      <div class="catalog-sections">${p.sections
        .filter((s) => s.lines?.some(Boolean) || s.skills?.length)
        .map(
          (s, i) =>
            `<details class="catalog-section" ${i < 3 || s.title.startsWith("普通／") ? "open" : ""}><summary>${esc(s.title)}${s.skills ? `<small>${s.skills.length}项</small>` : ""}</summary><div>${
              s.lines
                ? `<ul class="catalog-lines">${s.lines
                    .filter(Boolean)
                    .map((l) => `<li>${esc(displayLabel(l))}</li>`)
                    .join("")}</ul>`
                : ""
            }${(s.skills || []).map(skillHTML).join("")}</div></details>`,
        )
        .join("")}</div>`;
  }
  function bind(root, p) {
    const $ = (selector) => root.querySelector(selector);
    if (p.variants) {
      const update = () => {
        const v = p.variants[+$("#soulVariant").value];
        $("#soulVariantDetails").innerHTML = v.lines
          .filter((l) => !l.endsWith("："))
          .map((l) => `<li>${esc(displayLabel(l))}</li>`)
          .join("");
      };
      $("#soulVariant").addEventListener("change", update);
      update();
    }
    if (p.statModel) {
      const update = () => {
        const star = p.statModel.stars.find((s) => s.star === +$("#mountStar").value),
          level = p.statModel.levels.find((s) => s.level === +$("#mountLevel").value);
        $("#mountStats").innerHTML = p.statModel.base
          .map((a) => {
            const v = Math.floor(a.value * star.factor * level.factor);
            return `<li>${esc(a.name)}：<b>${a.percent ? v / 100 + "%" : v.toLocaleString("zh-CN")}</b></li>`;
          })
          .join("");
      };
      $("#mountStar").addEventListener("change", update);
      $("#mountLevel").addEventListener("change", update);
      update();
    }
  }
  window.SNVX_PROFILE_DETAILS = { render, bind };
})();
