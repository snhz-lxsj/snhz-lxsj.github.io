// 攻略正文和节奏榜推荐共用详情小窗。关闭时只恢复对应的上一层。
(() => {
  "use strict";
  const { esc } = window.SNVX_UI;
  const cache = new Map();
  let modal,
    parent,
    opener,
    request = 0;
  const $ = (selector, root = document) => root.querySelector(selector);
  function close(restore = true) {
    if (!modal?.classList.contains("open")) return;
    request++;
    if (!parent) {
      window.SNVX_UI.unlockDialog(modal, restore);
      return;
    }
    modal.classList.remove("open");
    parent.inert = false;
    parent.removeAttribute("aria-hidden");
    if (restore && opener?.isConnected) opener.focus({ preventScroll: true });
  }
  function ensure() {
    if (modal) return modal;
    modal = document.createElement("div");
    modal.id = "referenceModal";
    modal.className = "modal reference-modal";
    modal.innerHTML =
      '<div class="modal-backdrop" data-reference-close></div><div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="referenceTitle"><div class="reference-header"><span id="referenceTitle">推荐资料</span><button type="button" data-reference-close aria-label="关闭小窗口，返回武将详情">×</button></div><div class="reference-content"></div></div>';
    document.body.append(modal);
    modal.addEventListener("click", (event) => {
      if (event.target.closest("[data-reference-close]")) close();
    });
    document.addEventListener(
      "keydown",
      (event) => {
        if (!modal.classList.contains("open")) return;
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopImmediatePropagation();
          close();
          return;
        }
        if (event.key === "Tab") {
          event.stopImmediatePropagation();
          const nodes = [
            ...modal.querySelectorAll(
              "button,a[href],input,select,textarea,summary,[tabindex='0']",
            ),
          ].filter((e) => !e.disabled && e.getClientRects().length);
          const first = nodes[0],
            last = nodes.at(-1);
          if (!modal.contains(document.activeElement)) {
            event.preventDefault();
            first?.focus();
          } else if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
          }
        }
      },
      true,
    );
    return modal;
  }
  function openHtml(html, title = "推荐资料") {
    const m = ensure();
    if (!m.classList.contains("open")) {
      opener = document.activeElement;
      parent = $("#detailModal.open");
      if (parent) {
        parent.inert = true;
        parent.setAttribute("aria-hidden", "true");
      }
    }
    request++;
    $("#referenceTitle", m).textContent = title;
    $(".reference-content", m).innerHTML = html;
    $(".modal-panel", m).scrollTop = 0;
    const closeButton = $("button[data-reference-close]", m);
    closeButton.setAttribute("aria-label", parent ? "关闭小窗口，返回武将详情" : "关闭详情，返回攻略");
    if (parent) m.classList.add("open");
    else if (!m.classList.contains("open")) window.SNVX_UI.lockDialog(m, opener);
    requestAnimationFrame(() => {
      if (m.classList.contains("open")) closeButton.focus({ preventScroll: true });
    });
    return m;
  }
  async function open(item) {
    if (item.kind === "weapon") {
      const entry = window.SNVX_WEAPONS.entries.find((e) => String(e.id) === String(item.id));
      if (entry) window.SNVX_UI.openWeaponDetail(entry, true);
      return;
    }
    if (!["hero", "mount", "soul", "talent"].includes(item.kind)) return;
    const m = openHtml(
      '<div class="catalog-detail-body" role="status">正在读取' + esc(item.name) + "…</div>",
      item.name,
    );
    const token = request,
      body = $(".reference-content", m),
      key = item.kind + "/" + item.id;
    const load = async () => {
      try {
        if (!cache.has(key)) {
          const response = await fetch(
            "data/catalog/" + item.kind + "/" + encodeURIComponent(item.id) + ".json",
          );
          if (!response.ok)
            throw Error(response.status === 429 ? "查看过快，请稍后重试" : "暂时无法读取资料");
          cache.set(key, await response.json());
        }
        if (token !== request || !m.classList.contains("open")) return;
        const profile = cache.get(key);
        body.innerHTML =
          '<div class="catalog-detail-body">' +
          window.SNVX_PROFILE_DETAILS.render(profile, item.kind) +
          "</div>";
        window.SNVX_PROFILE_DETAILS.bind(body, profile);
      } catch (error) {
        if (token !== request || !m.classList.contains("open")) return;
        body.innerHTML =
          '<div class="catalog-detail-body"><p>' +
          esc(error.message) +
          '</p><button class="btn ghost" type="button" data-reference-retry>重新读取</button></div>';
        $("[data-reference-retry]", body).addEventListener("click", load);
      }
    };
    await load();
  }
  document.addEventListener("click", (event) => {
    const button = event.target.closest("#detailModal [data-reference-kind], #content.pw [data-reference-kind]");
    if (!button) return;
    event.preventDefault();
    // 部分触屏浏览器点按钮时不会自动聚焦，显式记录要返回的位置。
    if (button.closest("#content.pw")) button.focus({ preventScroll: true });
    open({
      kind: button.dataset.referenceKind,
      id: button.dataset.referenceId,
      name: button.dataset.referenceName,
    });
  });
  window.SNVX_REFERENCE = { open, openHtml, close };
})();
