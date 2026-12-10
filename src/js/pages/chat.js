import { endpoints } from "../api.js";
import { getUserId, requireAuth, getUser } from "../authentication.js";
import { escapeHtml, imageLiveUrl } from "../utils.js";
import { setMeta, setNoIndex } from "../seo.js";
import { SITE_NAME } from "../config.js";

function fmtTime(ts) {
  if (!ts) return "";
  try {
    return new Date(ts).toLocaleString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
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

function avatarHtml(src, name, sizeClass = "chat-avatar") {
  const url = resolveImg(src);
  if (url) {
    return `<img src="${escapeHtml(url)}" alt="" class="${sizeClass}" width="44" height="44" />`;
  }
  const letter = escapeHtml((name || "U").charAt(0).toUpperCase());
  return `<span class="${sizeClass} chat-avatar--fallback" aria-hidden="true">${letter}</span>`;
}

const iconSearch = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>`;
const iconMenu = `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 6h18v2H3V6zm0 5h18v2H3v-2zm0 5h18v2H3v-2z"/></svg>`;
const iconClose = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>`;
const iconBack = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>`;
const iconSend = `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7L8 5z"/></svg>`;
const iconCheck = `<svg class="chat-tick" width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/></svg>`;
const iconCheckAll = `<svg class="chat-tick" width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18 7l-1.41-1.41-6.34 6.34 1.41 1.41L18 7zm4.24-1.41L11.66 16.17 7.48 12l-1.41 1.41L11.66 19 22.66 8l-1.42-1.41zM.41 13.41L6 19l1.41-1.41L1.83 12 .41 13.41z"/></svg>`;

function statusTicks(status) {
  if (status === "read") {
    return `<span class="chat-tick-wrap chat-tick-wrap--read">${iconCheckAll}</span>`;
  }
  if (status === "delivered") {
    return `<span class="chat-tick-wrap">${iconCheckAll}</span>`;
  }
  return `<span class="chat-tick-wrap">${iconCheck}</span>`;
}

export default async function initChat() {
  setNoIndex();
  setMeta({
    title: `Messages | ${SITE_NAME}`,
    description: "Your conversations.",
    robots: "noindex, nofollow",
  });
  if (!requireAuth()) return;

  const main =
    document.querySelector("main.site-main") ||
    document.getElementById("page-root");
  const uid = getUserId();
  let me = getUser() || {};
  let contact = null;
  try {
    contact = JSON.parse(sessionStorage.getItem("chardata") || "null");
  } catch {
    contact = null;
  }

  let searchQuery = "";
  let chats = [];
  let activeContactId = contact?._id || contact?.id || "";
  let listVisible = !activeContactId;
  let messages = [];

  const showSidebarOnMobile = () => listVisible || !activeContactId;

  function bindShell() {
    document.getElementById("chat-toggle")?.addEventListener("click", () => {
      listVisible = !listVisible;
      renderShell();
    });
    document.getElementById("chat-back")?.addEventListener("click", () => {
      listVisible = true;
      renderShell();
    });
    document.getElementById("chat-search")?.addEventListener("input", (e) => {
      searchQuery = e.target.value;
      paintList();
    });
    bindForm();
    paintList();
    paintThread();
  }

  function renderShell() {
    const sidebarOpen = showSidebarOnMobile();
    const meName = me.username || me.name || "My Profile";
    const contactName =
      contact?.username || contact?.name || "Conversation";

    main.innerHTML = `
    <div class="chat-shell">
      <button type="button" class="chat-mobile-toggle" id="chat-toggle">
        ${
          listVisible
            ? `${iconClose}<span>Hide Conversations</span>`
            : `${iconMenu}<span>Show Conversations</span>`
        }
      </button>
      <aside class="chat-aside ${sidebarOpen ? "is-open" : ""}" id="chat-aside">
        <div class="chat-aside__head">
          ${avatarHtml(me.image, meName)}
          <div class="chat-aside__me">
            <h3>${escapeHtml(meName)}</h3>
            <p>${escapeHtml(
              me.aboutMe || "Start messaging your buyers and sellers"
            )}</p>
          </div>
        </div>
        <div class="chat-search-wrap">
          <div class="chat-search-box">
            <span class="chat-search-icon">${iconSearch}</span>
            <input type="search" class="chat-search" id="chat-search" placeholder="Search conversations..." value="${escapeHtml(
              searchQuery
            )}" autocomplete="off" />
          </div>
        </div>
        <div class="chat-list" id="chat-list"><div class="loading-spinner"></div></div>
      </aside>
      <section class="chat-thread ${
        sidebarOpen ? "" : "is-open"
      } ${!activeContactId ? "chat-thread--idle" : ""}" id="chat-thread">
        <div class="chat-thread__head" id="chat-thread-head">
          ${
            activeContactId
              ? `<button type="button" class="chat-back" id="chat-back" aria-label="Back to conversation list">${iconBack}</button>
                 ${avatarHtml(contact?.image, contactName)}
                 <div class="chat-thread__who">
                   <h3>${escapeHtml(contactName)}</h3>
                   <p>Messages are end-to-end on your account</p>
                 </div>`
              : `<div class="chat-thread__who">
                   <h3>Conversation</h3>
                   <p>Select a chat to start messaging</p>
                 </div>`
          }
        </div>
        <div class="chat-thread__body">
          <div class="chat-messages" id="chat-messages"></div>
          <div class="chat-compose-card">
            <form class="chat-compose" id="chat-form">
              <input type="text" id="chat-input" placeholder="Type your message..." autocomplete="off" ${
                activeContactId ? "" : "disabled"
              } />
              <button class="chat-send" type="submit" id="chat-send" aria-label="Send message" disabled>${iconSend}</button>
            </form>
          </div>
        </div>
      </section>
    </div>`;

    bindShell();
  }

  function paintList() {
    const listEl = document.getElementById("chat-list");
    if (!listEl) return;
    const q = searchQuery.trim().toLowerCase();
    const filtered = chats.filter((c) => {
      const name = (c.user?.username || "").toLowerCase();
      const last = (c.lastMessage || "").toLowerCase();
      return !q || name.includes(q) || last.includes(q);
    });

    if (!filtered.length) {
      listEl.innerHTML = `<p class="chat-empty">No matching conversations found.</p>`;
      return;
    }

    listEl.innerHTML = filtered
      .map((c) => {
        const other = c.user || {};
        const oid = other._id || "";
        const name = other.username || "Unknown user";
        return `<button type="button" class="chat-list__item ${
          oid === activeContactId ? "is-active" : ""
        }" data-id="${escapeHtml(oid)}" data-name="${escapeHtml(
          name
        )}" data-image="${escapeHtml(other.image || "")}">
          ${avatarHtml(other.image, name, "chat-avatar chat-avatar--sm")}
          <div class="chat-list__meta">
            <div class="chat-list__row">
              <strong>${escapeHtml(name)}</strong>
              <span>${escapeHtml(
                c.timestamp ? fmtTime(c.timestamp) : ""
              )}</span>
            </div>
            <p>${escapeHtml(c.lastMessage || "No messages yet")}</p>
          </div>
        </button>`;
      })
      .join("");

    listEl.querySelectorAll(".chat-list__item").forEach((btn) => {
      btn.addEventListener("click", async () => {
        activeContactId = btn.dataset.id;
        contact = {
          _id: activeContactId,
          username: btn.dataset.name,
          image: btn.dataset.image || "",
        };
        sessionStorage.setItem("chardata", JSON.stringify(contact));
        listVisible = false;
        messages = [];
        renderShell();
        endpoints
          .readChat(uid, activeContactId)
          .catch(() => {});
        await loadThread();
      });
    });
  }

  function paintThread() {
    const box = document.getElementById("chat-messages");
    if (!box) return;

    if (!activeContactId) {
      box.innerHTML = `<div class="chat-messages__empty"><p>Select a conversation</p></div>`;
      return;
    }

    if (!messages.length) {
      box.innerHTML = `<div class="chat-messages__empty"><p>No messages yet. Send your first message to start this conversation.</p></div>`;
      return;
    }

    box.innerHTML = messages
      .map((m) => {
        const sender = m.sender || {};
        const senderId = sender._id || m.senderId?._id || m.senderId || m.sender;
        const mine = String(senderId) === String(uid);
        const senderName = sender.username || sender.name || (mine ? "You" : "User");
        const senderImg = sender.image || (mine ? me.image : contact?.image);
        return `<div class="chat-bubble-row ${mine ? "is-me" : ""}">
          ${mine ? "" : avatarHtml(senderImg, senderName, "chat-avatar chat-avatar--msg")}
          <div class="chat-bubble ${mine ? "chat-bubble--me" : "chat-bubble--them"}">
            <p class="chat-bubble__text">${escapeHtml(m.content || m.message || "")}</p>
            <div class="chat-bubble__meta">
              <span>${escapeHtml(m.timestamp ? fmtTime(m.timestamp) : "")}</span>
              ${mine ? statusTicks(m.status) : ""}
            </div>
          </div>
          ${mine ? avatarHtml(senderImg, senderName, "chat-avatar chat-avatar--msg") : ""}
        </div>`;
      })
      .join("");
    box.scrollTop = box.scrollHeight;
  }

  async function loadThread() {
    if (!activeContactId) {
      paintThread();
      return;
    }
    const box = document.getElementById("chat-messages");
    if (box && !messages.length) {
      box.innerHTML = `<div class="loading-spinner"></div>`;
    }
    try {
      const hist = await endpoints.chatHistory(uid, activeContactId);
      messages = Array.isArray(hist) ? hist : hist?.messages || hist?.data || [];
      paintThread();
    } catch (e) {
      if (box) {
        box.innerHTML = `<div class="chat-messages__empty"><p>${escapeHtml(
          e.message
        )}</p></div>`;
      }
    }
  }

  function bindForm() {
    const input = document.getElementById("chat-input");
    const sendBtn = document.getElementById("chat-send");
    const syncDisabled = () => {
      if (sendBtn) sendBtn.disabled = !input?.value.trim();
    };
    input?.addEventListener("input", syncDisabled);
    syncDisabled();

    document.getElementById("chat-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const content = input?.value.trim();
      if (!content || !activeContactId) return;
      sendBtn.disabled = true;
      try {
        const res = await endpoints.sendChat({
          senderId: uid,
          receiverId: activeContactId,
          content,
        });
        const created = res?.data || res;
        if (created && (created.content || created.message)) {
          messages = [...messages, created];
          paintThread();
        } else {
          await loadThread();
        }
        input.value = "";
        syncDisabled();
        await refreshList();
      } catch (err) {
        alert(err.message);
        syncDisabled();
      }
    });
  }

  async function refreshList() {
    const data = await endpoints.myChats(uid);
    chats = Array.isArray(data) ? data : data?.chats || data?.data || [];
    paintList();
  }

  async function hydrateProfiles() {
    try {
      if (uid) {
        const data = await endpoints.getUser(uid);
        const user = data?.data || data || {};
        me = { ...me, ...user };
      }
    } catch {
      /* keep session user */
    }
    try {
      if (contact?._id) {
        const data = await endpoints.getUser(contact._id);
        const user = data?.data || data || {};
        contact = {
          ...contact,
          username: user.username || contact.username,
          image: user.image || contact.image,
        };
      }
    } catch {
      /* keep session contact */
    }
  }

  await hydrateProfiles();
  renderShell();
  try {
    await refreshList();
    if (activeContactId) {
      endpoints.readChat(uid, activeContactId).catch(() => {});
      await loadThread();
    }
  } catch {
    const listEl = document.getElementById("chat-list");
    if (listEl) {
      listEl.innerHTML = `<p class="chat-empty">No matching conversations found.</p>`;
    }
  }

  // Soft refresh like React Query while a conversation is open
  const poll = window.setInterval(() => {
    if (document.hidden) return;
    refreshList().catch(() => {});
    if (activeContactId) loadThread().catch(() => {});
  }, 8000);
  window.addEventListener(
    "pagehide",
    () => window.clearInterval(poll),
    { once: true }
  );
}
