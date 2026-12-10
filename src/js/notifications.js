import { endpoints } from "./api.js";
import { getUserId, isLoggedIn } from "./authentication.js";
import { escapeHtml, imageLiveUrl } from "./utils.js";

function fmtTime(ts) {
  if (!ts) return "";
  try {
    return new Date(ts).toLocaleString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    });
  } catch {
    return "";
  }
}

function resolveImg(src) {
  if (!src) return "";
  return String(src).startsWith("http") ? src : imageLiveUrl(src);
}

function avatarHtml(src, name) {
  const url = resolveImg(src);
  if (url) {
    return `<img class="notif-avatar" src="${escapeHtml(url)}" alt="" width="36" height="36" />`;
  }
  const letter = escapeHtml((name || "U").charAt(0).toUpperCase());
  return `<span class="notif-avatar notif-avatar--fallback" aria-hidden="true">${letter}</span>`;
}

function asList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.notifications)) return payload.notifications;
  return [];
}

function itemHtml(notif) {
  const sender = notif?.sender || notif?.user || {};
  const name = sender.username || sender.name || "New Notification";
  const id = sender._id || "";
  return `<button type="button" class="notif-item" data-sender-id="${escapeHtml(
    id
  )}" data-sender-name="${escapeHtml(name)}" data-sender-image="${escapeHtml(
    sender.image || ""
  )}">
    <span class="notif-item__left">
      ${avatarHtml(sender.image, name)}
      <span class="notif-item__name">${escapeHtml(name)}</span>
    </span>
    <span class="notif-item__time">${escapeHtml(
      fmtTime(notif.timestamp || notif.createdAt)
    )}</span>
  </button>`;
}

function panelBody(list) {
  if (!list.length) {
    return `<div class="notif-empty">No new notifications</div>`;
  }
  return list.map(itemHtml).join("");
}

/**
 * Mount React-style notification dropdown on the header bell.
 */
export function mountNotifications() {
  const bellBtn = document.getElementById("nav-bell");
  if (!bellBtn || bellBtn.dataset.notifMounted === "1") return;
  bellBtn.dataset.notifMounted = "1";

  const wrap = document.createElement("div");
  wrap.className = "notification-dropdown";
  wrap.id = "notification-dropdown";
  bellBtn.replaceWith(wrap);

  wrap.innerHTML = `
    <button type="button" class="motta-icon-btn notif-bell-btn" id="nav-bell" aria-label="Notifications" aria-expanded="false">
      ${bellBtn.innerHTML}
      <span class="notif-badge hidden" id="notif-badge"></span>
    </button>
    <div class="notif-panel hidden" id="notif-panel" role="menu">
      <div class="notif-panel__title">Notifications</div>
      <div class="notif-panel__list" id="notif-list">
        <div class="notif-empty">Loading…</div>
      </div>
    </div>
    <div class="notif-modal hidden" id="notif-modal" aria-hidden="true">
      <div class="notif-modal__card">
        <div class="notif-panel__title">Notifications</div>
        <div class="notif-panel__list" id="notif-modal-list"></div>
      </div>
    </div>`;

  const toggleBtn = document.getElementById("nav-bell");
  const panel = document.getElementById("notif-panel");
  const modal = document.getElementById("notif-modal");
  const badge = document.getElementById("notif-badge");
  const listEl = document.getElementById("notif-list");
  const modalList = document.getElementById("notif-modal-list");

  let open = false;
  let items = [];

  const isMobile = () => window.matchMedia("(max-width: 767px)").matches;

  const setOpen = (next) => {
    open = next;
    toggleBtn?.setAttribute("aria-expanded", open ? "true" : "false");
    if (!open) {
      panel?.classList.add("hidden");
      modal?.classList.add("hidden");
      modal?.setAttribute("aria-hidden", "true");
      return;
    }
    if (isMobile()) {
      panel?.classList.add("hidden");
      modal?.classList.remove("hidden");
      modal?.setAttribute("aria-hidden", "false");
      if (modalList) modalList.innerHTML = panelBody(items);
    } else {
      modal?.classList.add("hidden");
      panel?.classList.remove("hidden");
    }
  };

  const paint = () => {
    if (listEl) listEl.innerHTML = panelBody(items);
    if (modalList) modalList.innerHTML = panelBody(items);
    if (badge) {
      if (items.length > 0) {
        badge.textContent = String(items.length > 99 ? "99+" : items.length);
        badge.classList.remove("hidden");
      } else {
        badge.textContent = "";
        badge.classList.add("hidden");
      }
    }
  };

  const openChat = (btn) => {
    const id = btn.getAttribute("data-sender-id");
    if (!id) return;
    sessionStorage.setItem(
      "chardata",
      JSON.stringify({
        _id: id,
        username: btn.getAttribute("data-sender-name") || "",
        image: btn.getAttribute("data-sender-image") || "",
      })
    );
    import("./router.js").then(({ navigate }) => navigate("/Chat.html"));
  };

  wrap.addEventListener("click", (e) => {
    const item = e.target.closest(".notif-item");
    if (item) {
      e.preventDefault();
      openChat(item);
      return;
    }
    if (e.target.closest("#nav-bell")) {
      e.stopPropagation();
      if (!isLoggedIn()) {
        import("./router.js").then(({ navigate }) => navigate("/LoginForm.html"));
        return;
      }
      setOpen(!open);
      return;
    }
  });

  modal?.addEventListener("click", (e) => {
    if (e.target === modal) setOpen(false);
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".notification-dropdown")) setOpen(false);
  });

  async function load() {
    if (!isLoggedIn()) {
      items = [];
      paint();
      return;
    }
    const uid = getUserId();
    if (!uid) return;
    try {
      await endpoints.deliverChat(uid).catch(() => {});
      const data = await endpoints.notifications(uid);
      items = asList(data);
      paint();
      if (open) setOpen(true);
    } catch {
      items = [];
      paint();
    }
  }

  load();
  // Soft refresh while browsing
  window.setInterval(() => {
    if (document.hidden || !isLoggedIn()) return;
    load();
  }, 30000);
}
