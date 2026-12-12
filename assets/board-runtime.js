// 榜单布局：保留梯度，输出／辅助各占一列；旧坐标在内存中迁移。
(() => {
  "use strict";
  const saved = JSON.parse(JSON.stringify(window.SNVX_BOARD_LAYOUT || { schema: 1, modes: {} }));
  let active = null,
    helpers = null,
    suppress = 0;
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const columns = ["output", "support"];
  const stageWidth = 490;

  // 仅用于初始分列；本地拖到另一列后，以保存的 column 为准。
  function columnFor(kind, hero, section) {
    let role = hero.role || "";
    const title = section.title || "";
    // 详情中的配置定位含“攻击”即归输出；MR／PUR沿用原分列与手动排版。
    const profile = window.SNVX_HERO_DETAILS?.[hero.profileKey];
    const catalog = profile
      ? null
      : window.SNVX_CATALOG?.categories?.hero?.find(
          (entry) => String(entry.id) === String(hero.heroId),
        );
    const quality = profile?.quality || catalog?.tags?.[0];
    const position = profile?.profession || catalog?.subtitle || role;
    if (!["MR", "PUR"].includes(quality) && /攻击|攻擊/.test(position)) return "output";
    if (kind === "pve") {
      if (/辅助|增伤|撤退/.test(title)) return "support";
      if (/主力输出|前期伴侣|百分比伤害/.test(title)) return "output";
    }
    if (kind === "pvp" && /PVP/.test(role)) role = role.split(/PVP/).pop();
    if (/伪输出/.test(role)) return "support";
    const attack = role.search(/输出|攻击/);
    const support = role.search(/辅助|治疗|增益|增伤|保护|拉条|破防|禁疗|光环|挂件|撤退/);
    if (attack >= 0 && (support < 0 || attack < support)) return "output";
    return "support";
  }

  function entries(kind) {
    return window.SNVX[kind].sections.flatMap((section, row) =>
      section.heroes.map((hero) => ({
        key: kind + "|" + section.title + "|" + hero.name,
        row,
        column: columnFor(kind, hero, section),
        hero,
      })),
    );
  }

  function defaults(kind) {
    const data = window.SNVX[kind],
      size = 40,
      points = {},
      heights = [];
    const all = entries(kind),
      perLine = 7;
    data.sections.forEach((section, row) => {
      const groups = columns.map((column) =>
        all.filter((e) => e.row === row && e.column === column),
      );
      heights[row] = Math.max(
        120,
        Math.max(...groups.map((g) => Math.ceil(g.length / perLine))) * (size + 42) + 20,
      );
      groups.forEach((group) =>
        group.forEach((entry, index) => {
          points[entry.key] = {
            row,
            column: entry.column,
            x: (12 + (index % perLine) * 62) / (stageWidth - size - 14),
            y: (12 + Math.floor(index / perLine) * (size + 42)) / (heights[row] - size - 34),
          };
        }),
      );
    });
    return {
      size,
      rows: data.sections.map((section) => section.title),
      heights,
      points,
      columnsVersion: 1,
      changedAt: 0,
    };
  }

  // 保留旧分档与高低，压缩为两列时避让重叠头像；不直接改写源存档。
  function migrateColumns(mode) {
    const width = mode.size + 14,
      height = mode.size + 34,
      pad = 10,
      gap = 8;
    const maxX = stageWidth - width - pad;
    const count = Math.max(1, Math.floor((stageWidth - 2 * pad + gap) / (width + gap)));
    mode.heights.forEach((originalHeight, row) => {
      const positions = [],
        all = Object.entries(mode.points).filter(([, p]) => p.row === row);
      for (const column of columns) {
        const placed = [];
        const group = all
          .filter(([, p]) => p.column === column)
          .sort((a, b) => a[1].y - b[1].y || a[1].x - b[1].x);
        for (const [key, point] of group) {
          const desiredX = pad + clamp(point.x, 0, 1) * Math.max(0, maxX - pad);
          const desiredY =
            pad + clamp(point.y, 0, 1) * Math.max(0, originalHeight - height - 2 * pad);
          const candidates = [
            desiredX,
            ...Array.from({ length: count }, (_, i) => pad + i * (width + gap)),
          ].sort((a, b) => Math.abs(a - desiredX) - Math.abs(b - desiredX));
          const free = (x, y) =>
            placed.every(
              (p) =>
                x + width + gap <= p.x ||
                p.x + width + gap <= x ||
                y + height + gap <= p.y ||
                p.y + height + gap <= y,
            );
          let position;
          for (const start of [desiredY, pad]) {
            for (let y = start; y + height + pad <= 700 && !position; y += 8) {
              const x = candidates.find((x) => free(x, y));
              if (x !== undefined) position = { x, y };
            }
            if (position) break;
          }
          if (!position) position = { x: desiredX, y: Math.min(desiredY, 700 - height - pad) };
          placed.push(position);
          positions.push({ key, ...position });
        }
      }
      const finalHeight = Math.min(
        700,
        Math.max(originalHeight, height + 2 * pad, ...positions.map((p) => p.y + height + pad)),
      );
      mode.heights[row] = finalHeight;
      positions.forEach((p) => {
        mode.points[p.key].x = clamp(p.x / Math.max(1, stageWidth - width), 0, 1);
        mode.points[p.key].y = clamp(p.y / Math.max(1, finalHeight - height), 0, 1);
      });
    });
    return mode;
  }

  // 兼容取消MR/PUR分栏之前的文件及浏览器草稿；新存档不会重复归位。
  function migrateLegacyGroups(kind, value, base) {
    const migration = window.SNVX[kind].layoutMigration;
    if (!value || !migration) return value;
    const aliases = migration.keyAliases,
      rows = value.rows || migration.previousRows;
    if (
      !Object.keys(value.points || {}).some((key) => aliases[key]) &&
      !rows.some((name) => migration.rowAliases[name])
    )
      return value;
    const aliased = new Set(Object.values(aliases).filter((key) => key in base.points));
    const incoming = new Set();
    const result = {
      ...value,
      rows: base.rows,
      columnsVersion: 1,
      heights: base.rows.map((name, i) =>
        clamp(Number(value.heights?.[rows.indexOf(name)]) || base.heights[i], 90, 700),
      ),
      points: clone(base.points),
    };
    const target = base.rows.indexOf(migration.targetRow),
      columnsByKey = {};
    for (const key of aliased) delete result.points[key];
    for (const [oldKey, point] of Object.entries(value.points || {})) {
      const key = aliases[oldKey] || oldKey;
      if (!(key in base.points)) continue;
      const oldName = rows[point.row],
        name = migration.rowAliases[oldName] || oldName;
      const row = base.rows.indexOf(name);
      // 仅迁移被撤下的分栏；已手动移到现有分档的角色保留位置。
      if (aliased.has(key) && (migration.rowAliases[oldName] || row < 0)) {
        incoming.add(key);
        columnsByKey[key] = point.column;
        continue;
      }
      result.points[key] = {
        ...point,
        row: row < 0 ? base.points[key].row : row,
        column: columns.includes(point.column) ? point.column : base.points[key].column,
        x: clamp(Number(point.x) || 0, 0, 1),
        y: clamp(Number(point.y) || 0, 0, 1),
      };
    }
    for (const key of aliased) if (!(key in result.points) && !incoming.has(key)) incoming.add(key);
    if (value.columnsVersion !== 1) migrateColumns(result);
    const width = result.size + 14,
      height = result.size + 34,
      pad = 8;
    const occupied = { output: [], support: [] };
    const originalHeight = result.heights[target];
    for (const [key, point] of Object.entries(result.points))
      if (point.row === target) {
        occupied[point.column].push({
          key,
          x: point.x * (stageWidth - width),
          y: point.y * Math.max(1, originalHeight - height),
        });
      }
    for (const key of incoming) {
      const column = columns.includes(columnsByKey[key])
        ? columnsByKey[key]
        : base.points[key].column;
      const list = occupied[column];
      let placed = null;
      // 固定目标分栏已有位置，只在空位放入被合并分栏的角色。
      for (const gap of [6, 2, 0]) {
        const xs = [
          ...new Set([
            pad,
            ...Array.from(
              { length: Math.ceil(stageWidth / (width + gap)) },
              (_, i) => pad + i * (width + gap),
            ),
            ...list.flatMap((p) => [p.x + width + gap, p.x - width - gap]),
          ]),
        ]
          .filter((x) => x >= 0 && x + width <= stageWidth)
          .sort((a, b) => a - b);
        for (let y = pad; y + height + pad <= 700 && !placed; y += 6) {
          const x = xs.find((x) =>
            list.every(
              (p) =>
                x + width + gap <= p.x ||
                p.x + width + gap <= x ||
                y + height + gap <= p.y ||
                p.y + height + gap <= y,
            ),
          );
          if (x !== undefined) placed = { key, x, y };
        }
        if (placed) break;
      }
      if (!placed) throw Error("目标分栏空间不足，原排版仍在备份中");
      list.push(placed);
      result.points[key] = { row: target, column, x: 0, y: 0 };
    }
    result.heights[target] = Math.min(
      700,
      Math.max(
        originalHeight,
        ...Object.values(occupied)
          .flat()
          .map((p) => p.y + height + pad),
      ),
    );
    for (const [column, list] of Object.entries(occupied))
      for (const p of list) {
        result.points[p.key] = {
          row: target,
          column,
          x: p.x / Math.max(1, stageWidth - width),
          y: p.y / Math.max(1, result.heights[target] - height),
        };
      }
    return result;
  }

  function config(kind) {
    const base = defaults(kind);
    let value = saved.modes?.[kind];
    if (!value) return base;
    const migrated = migrateLegacyGroups(kind, value, base);
    if (migrated !== value) {
      value = migrated;
      saved.modes[kind] = clone(value);
    }
    const names =
      value.rows ||
      window.SNVX[kind].layoutLegacyRows?.[String(value.heights?.length)] ||
      base.rows.slice(0, value.heights?.length || 0);
    const size = clamp(Number(value.size) || 40, 24, 76);
    const mode = {
      size,
      rows: base.rows,
      heights: base.heights.map((h, i) =>
        clamp(
          Number(value.heights?.[names.indexOf(base.rows[i])]) || h,
          Math.max(90, size + 54),
          700,
        ),
      ),
      points: { ...base.points },
      columnsVersion: 1,
      changedAt: Number(value.changedAt) || 0,
    };
    for (const [key, point] of Object.entries(value.points || {})) {
      if (!(key in mode.points)) continue;
      const row = base.rows.indexOf(names[point.row]);
      mode.points[key] = {
        row: row < 0 ? base.points[key].row : row,
        column: columns.includes(point.column) ? point.column : base.points[key].column,
        x: clamp(Number(point.x) || 0, 0, 1),
        y: clamp(Number(point.y) || 0, 0, 1),
      };
    }
    if (value.columnsVersion !== 1) {
      migrateColumns(mode);
      saved.modes[kind] = clone(mode);
    }
    return mode;
  }

  function apply(kind = active) {
    if (!kind || kind !== active) return;
    const cfg = config(kind),
      board = document.querySelector(".tier-board");
    if (!board) return;
    board.classList.add("free-tier-board");
    board.style.setProperty("--portrait-size", cfg.size + "px");
    const rows = [...board.querySelectorAll(".tier-row")],
      cards = [...board.querySelectorAll(".tier-hero")];
    rows.forEach((row, index) => {
      row.style.height = cfg.heights[index] + "px";
      row.dataset.row = index;
      row.querySelectorAll(".tier-heroes").forEach((stage) => {
        stage.dataset.row = index;
      });
    });
    cards.forEach((card) => {
      const point = cfg.points[card.dataset.key];
      if (!point) return;
      const row = clamp(Math.round(point.row), 0, rows.length - 1);
      const stage = rows[row].querySelector(`.tier-heroes[data-column="${point.column}"]`);
      if (card.parentElement !== stage) stage.appendChild(card);
      card.style.left =
        clamp(point.x, 0, 1) * Math.max(0, stage.clientWidth - card.offsetWidth) + "px";
      card.style.top =
        clamp(point.y, 0, 1) * Math.max(0, stage.clientHeight - card.offsetHeight) + "px";
    });
    rows.forEach((row, index) => {
      const count = row.querySelectorAll(".tier-hero").length;
      row.querySelector(".tier-label>span").textContent = count + " 位";
      const chip = document.querySelector('#chips [data-section="sec-' + index + '"] span');
      if (chip) chip.textContent = count;
    });
    helpers?.refresh();
  }
  function use(value) {
    if (value && value.schema === 1 && value.modes) {
      saved.modes = clone(value.modes);
      apply();
    }
  }
  function set(mode) {
    saved.modes[active] = clone({ ...mode, columnsVersion: 1, changedAt: Date.now() });
    apply();
  }
  function consumeClick() {
    return performance.now() < suppress;
  }
  // 导出图片：沿用当前分组、头像大小和保存坐标。
  async function exportImage(kind, combined) {
    await document.fonts.ready;
    const modes = combined ? ["pve", "pvp"] : [kind],
      w = 1200,
      label = 120,
      scale = 1.5,
      plans = modes.map((k) => ({
        kind: k,
        cfg: config(k),
        height: 158 + config(k).heights.reduce((a, b) => a + b, 0),
      })),
      canvas = document.createElement("canvas");
    canvas.width = w * modes.length * scale;
    canvas.height = Math.max(...plans.map((p) => p.height)) * scale;
    const c = canvas.getContext("2d");
    c.scale(scale, scale);
    c.fillStyle = "#fffaf5";
    c.fillRect(0, 0, canvas.width / scale, canvas.height / scale);
    const cache = new Map(),
      load = (src) => {
        if (!cache.has(src))
          cache.set(
            src,
            new Promise((resolve) => {
              const im = new Image();
              im.onload = () => resolve(im);
              im.onerror = () => resolve(null);
              im.src = src;
            }),
          );
        return cache.get(src);
      };
    const colors = ["#f9dce3", "#f8d2d3", "#f8e1c7", "#faedcc", "#dcece6", "#e0e6f2", "#e7e5e4"];
    function text(t, x, y, max, line, limit = 4) {
      let value = "",
        i = 0;
      for (const char of t) {
        if (c.measureText(value + char).width > max && value) {
          c.fillText(value, x, y + i++ * line);
          value = char;
          if (i >= limit) return;
        } else value += char;
      }
      if (value) c.fillText(value, x, y + i * line);
    }
    for (let pi = 0; pi < plans.length; pi++) {
      const p = plans[pi],
        left = pi * w,
        data = window.SNVX[p.kind],
        cfg = p.cfg;
      const columnWidth = (w - label - 10) / 2;
      let y = 110;
      c.fillStyle = "#302832";
      c.font = '700 25px "Microsoft YaHei",sans-serif';
      c.fillText(
        p.kind.toUpperCase() + " · " + (p.kind === "pvp" ? "武将梯度" : "阵容推荐"),
        left + 20,
        35,
      );
      c.font = '12px "Microsoft YaHei",sans-serif';
      c.fillStyle = "#786b72";
      c.fillText(
        "少女回战攻略站 · 血=主属性转血 / 攻=主属性转攻 / 会=主属性转会心 / 威=威能 / 情=情章 / ♥=同心",
        left + 20,
        59,
      );
      c.fillStyle = "#fff0e2";
      c.fillRect(left + 10, 78, w - 20, 32);
      c.fillStyle = "#5e424b";
      c.font = '700 16px "Microsoft YaHei",sans-serif';
      c.fillText("梯度", left + 22, 100);
      c.fillText("输出", left + label + 14, 100);
      c.fillText("辅助", left + label + columnWidth + 14, 100);
      for (let ri = 0; ri < data.sections.length; ri++) {
        const height = cfg.heights[ri];
        c.fillStyle = "#fffefb";
        c.fillRect(left + 10, y, w - 20, height);
        c.fillStyle =
          data.sections[ri].title === "MR"
            ? "#d9e8ee"
            : data.sections[ri].title === "PUR"
              ? "#e6dff2"
              : colors[ri % colors.length];
        c.fillRect(left + 10, y, label - 10, height);
        c.strokeStyle = "#dbcfc4";
        c.strokeRect(left + 10, y, w - 20, height);
        c.beginPath();
        c.moveTo(left + label + columnWidth, y);
        c.lineTo(left + label + columnWidth, y + height);
        c.stroke();
        c.fillStyle = "#302832";
        c.font = '700 16px "Microsoft YaHei",sans-serif';
        text(
          data.sections[ri].displayTitle || data.sections[ri].title,
          left + 20,
          y + 30,
          label - 28,
          24,
          5,
        );
        y += height;
      }
      for (const sec of data.sections) {
        for (const h of sec.heroes) {
          const key = p.kind + "|" + sec.title + "|" + h.name,
            pt = cfg.points[key];
          if (!pt) continue;
          const row = clamp(Math.round(pt.row), 0, data.sections.length - 1),
            cw = cfg.size + 14,
            ch = cfg.size + 34,
            top =
              110 +
              cfg.heights.slice(0, row).reduce((a, b) => a + b, 0) +
              clamp(pt.y, 0, 1) * Math.max(0, cfg.heights[row] - ch),
            x =
              left +
              label +
              (pt.column === "support" ? columnWidth : 0) +
              clamp(pt.x, 0, 1) * (columnWidth - 12 - cw);
          const profile = window.SNVX_HERO_DETAILS?.[h.profileKey],
            src = profile?.portrait || window.SNVX.heroIcons?.[String(h.heroId)]?.src || h.avatar,
            im = await load(src);
          if (im) c.drawImage(im, x + 7, top, cfg.size, cfg.size);
          const abilities = profile?.abilities || {};
          const customized = ["MR", "PUR"].includes(profile?.quality);
          if (abilities.power || abilities.memory || abilities.marriage || customized) {
            c.strokeStyle = abilities.marriage
              ? "#db91b6"
              : abilities.memory
                ? "#9870cb"
                : "#c99a3e";
            c.lineWidth = abilities.marriage ? 3 : 2;
            if (abilities.power || abilities.memory || abilities.marriage)
              c.strokeRect(x + 6, top - 1, cfg.size + 2, cfg.size + 2);
            if (abilities.marriage) {
              c.strokeStyle = "#fff3fb";
              c.lineWidth = 1;
              c.strokeRect(x + 8, top + 1, cfg.size - 2, cfg.size - 2);
            }
            let offset = 0;
            for (const [flag, mark, color] of [
              [customized, "定", "#8858a4"],
              ...(abilities.conversions || [])
                .filter((v) => v.key === "hp")
                .map((v) => [true, v.mark, v.color]),
              [abilities.power, "威", "#ab791d"],
              [abilities.memory, "情", "#8155b7"],
              [abilities.marriage, "♥", "#c85f96"],
            ]) {
              if (flag) {
                c.fillStyle = color;
                c.fillRect(x + offset, top - 6, 12, 12);
                c.fillStyle = "#fff";
                c.font = "9px sans-serif";
                c.fillText(mark, x + offset + 1, top + 3);
                offset += 12;
              }
            }
          }
          c.fillStyle = "#302832";
          c.font = '10px "Microsoft YaHei",sans-serif';
          text(h.name, x + 2, top + cfg.size + 12, cw - 3, 12, 2);
        }
      }
      c.fillStyle = "#786b72";
      c.font = '11px "Microsoft YaHei",sans-serif';
      c.fillText("点击网页角色可查看推荐、简介与原版技能", left + 20, y + 28);
    }
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw Error("图片生成失败");
    const url = URL.createObjectURL(blob),
      link = document.createElement("a");
    link.href = url;
    link.download = combined ? "PVP＋PVE自由排版.png" : kind.toUpperCase() + "自由排版.png";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  const API = {
    defaults,
    columnFor,
    config,
    apply,
    use,
    set,
    getAll: () => ({
      schema: 1,
      modes: Object.fromEntries(
        Object.keys(saved.modes || {})
          .filter((k) => ["pvp", "pve"].includes(k))
          .map((k) => [k, config(k)]),
      ),
    }),
    consumeClick,
    suppressClick: () => (suppress = performance.now() + 350),
    exportImage,
    get kind() {
      return active;
    },
    open: (idx) => helpers?.openDetail(idx),
  };
  window.SNVX_BOARD = API;
  API.mount = (kind, options) => {
    active = kind;
    helpers = options;
    document.querySelectorAll(".tier-hero").forEach((card) => {
      const hero = window.SNVX[kind].sections.flatMap((sec) => sec.heroes)[
        Number(card.dataset.idx)
      ];
      const sec = window.SNVX[kind].sections.find((s) => s.heroes.includes(hero));
      card.dataset.key = kind + "|" + sec.title + "|" + hero.name;
      const info = document.createElement("button");
      info.type = "button";
      info.className = "card-info";
      info.textContent = "i";
      info.setAttribute("aria-label", "查看" + hero.name + "详情");
      info.addEventListener("click", (e) => {
        e.stopPropagation();
        helpers?.openDetail(Number(card.dataset.idx));
      });
      card.appendChild(info);
    });
    apply();
    new ResizeObserver(() => apply()).observe(document.querySelector(".tier-board"));
    const local =
      ["127.0.0.1", "localhost", "[::1]"].includes(location.hostname) ||
      location.protocol === "file:";
    if (local && document.querySelector('meta[name="site-mode"]')?.content !== "public") {
      const script = document.createElement("script");
      script.src =
        "assets/board-editor.js?v=" +
        encodeURIComponent(document.querySelector('meta[name="site-revision"]')?.content || "1");
      script.onload = () => window.SNVX_BOARD_EDITOR?.attach(API);
      document.body.appendChild(script);
    }
  };
})();
