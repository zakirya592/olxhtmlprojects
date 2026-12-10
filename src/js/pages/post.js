import { endpoints } from "../api.js";
import { getUser, requireAuth } from "../authentication.js";
import { escapeHtml, imageLiveUrl } from "../utils.js";
import { toastError } from "../toast.js";
import { setMeta, setNoIndex } from "../seo.js";
import { FOOTER_LOGO_SRC, SITE_NAME } from "../config.js";

function iconUrl(icon) {
  if (!icon) return "";
  return String(icon).startsWith("http") ? icon : imageLiveUrl(icon);
}

const chevron = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>`;
const backArrow22 = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>`;
const backArrow18 = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>`;

function headerPostHtml() {
  return `
  <header class="sell-headerpost">
    <div class="sell-headerpost__inner">
      <button type="button" class="sell-headerpost__back" id="headerpost-back">
        ${backArrow22}<span>Back</span>
      </button>
      <a class="sell-headerpost__logo" href="/" aria-label="${SITE_NAME} home">
        <img src="${FOOTER_LOGO_SRC}" alt="${SITE_NAME}" />
      </a>
      <div class="sell-headerpost__spacer" aria-hidden="true"></div>
    </div>
  </header>`;
}

function isBlockedCategory(category, user) {
  const name = String(category?.name || "");
  return (
    (name === "Gemstone" ||
      name === "wholesale B2B" ||
      name === "Carpets Rawala") &&
    !user?.isGemstone
  );
}

export default async function initPost() {
  setNoIndex();
  setMeta({
    title: `Sell | ${SITE_NAME}`,
    description: "Post a new ad.",
    robots: "noindex, nofollow",
  });
  if (!requireAuth()) return;

  const main =
    document.querySelector("main") || document.getElementById("page-root");
  main.classList.add("site-main");
  main.style.padding = "0";
  main.innerHTML = `<div class="sell-page-root">${headerPostHtml()}<div class="sell-container"><div class="sell-loading">Loading categories…</div></div></div>`;

  const bindHeaderNav = () => {
    document.getElementById("headerpost-back")?.addEventListener("click", () => {
      if (window.history.length > 1) window.history.back();
      else window.location.href = "/";
    });
  };
  bindHeaderNav();

  let tree = [];
  try {
    const data = await endpoints.megamenu();
    const list = Array.isArray(data) ? data : data?.data || [];
    tree = list.filter((item) => item.status === 1);
  } catch (e) {
    main.innerHTML = `<div class="sell-page-root">${headerPostHtml()}<div class="sell-container"><div class="sell-empty">${escapeHtml(
      e.message
    )}</div></div></div>`;
    bindHeaderNav();
    return;
  }

  const user = getUser();
  let selectedCategory = null;
  let selectedfooter = null;
  let mobileStep = 1;

  const goAttributes = (footer) => {
    sessionStorage.setItem("category", JSON.stringify(selectedCategory));
    sessionStorage.setItem("subCategories", JSON.stringify(selectedfooter));
    if (footer) {
      sessionStorage.setItem("footer", JSON.stringify(footer));
    } else {
      sessionStorage.removeItem("footer");
    }
    window.location.href = "/PostAttributes.html";
  };

  const handleCategoryClick = (category) => {
    if (isBlockedCategory(category, user)) {
      toastError(`You are not a ${category.name} user!`);
      return;
    }
    selectedCategory = category;
    selectedfooter = null;
    mobileStep = 2;
    sessionStorage.setItem("category", JSON.stringify(category));
    render();
  };

  const handleSubClick = (sub) => {
    selectedfooter = sub;
    sessionStorage.setItem("subCategories", JSON.stringify(sub));
    if (!sub.footerCategories || sub.footerCategories.length === 0) {
      goAttributes(null);
      return;
    }
    mobileStep = 3;
    render();
  };

  const handleBackClick = () => {
    if (mobileStep === 3) {
      selectedfooter = null;
      mobileStep = 2;
      render();
      return;
    }
    if (mobileStep === 2) {
      selectedCategory = null;
      selectedfooter = null;
      mobileStep = 1;
      render();
    }
  };

  function render() {
    const root = main.querySelector(".sell-page-root") || main;

    if (!selectedCategory) {
      root.innerHTML = `
      ${headerPostHtml()}
      <div class="sell-container">
        <div class="sell-pick-shell">
          <h1 class="sell-hero-title">Post Your Ad</h1>
          ${
            tree.length
              ? `<div class="sell-card-grid">
            ${tree
              .map((category) => {
                const src = iconUrl(category.icon);
                return `<button type="button" class="sell-card" data-cat="${escapeHtml(category._id)}">
                  <div class="sell-card-inner">
                    ${
                      src
                        ? `<img src="${escapeHtml(src)}" alt="" class="sell-card-thumb" />`
                        : `<div class="sell-card-thumb sell-card-thumb--placeholder"></div>`
                    }
                    <span class="sell-card-label">${escapeHtml(category.name || "")}</span>
                  </div>
                  <span class="sell-card-chevron" aria-hidden="true">${chevron}</span>
                </button>`;
              })
              .join("")}
          </div>`
              : `<div class="sell-empty">No categories available.</div>`
          }
        </div>
      </div>`;
      bindHeaderNav();
      root.querySelectorAll("[data-cat]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const category = tree.find((c) => c._id === btn.dataset.cat);
          if (category) handleCategoryClick(category);
        });
      });
      return;
    }

    const subs = selectedCategory.subCategories || [];
    const footers = selectedfooter?.footerCategories || [];

    root.innerHTML = `
    ${headerPostHtml()}
    <div class="sell-container">
      <div class="sell-flow">
        <div class="sell-flow-head">
          <button type="button" class="sell-back" id="sell-back">
            ${backArrow18}<span>Back</span>
          </button>
          <h2 class="sell-heading">Choose a category</h2>
        </div>
        <div class="sell-mobile-steps" aria-label="Category selection steps">
          <button type="button" class="sell-step-chip ${mobileStep === 1 ? "sell-step-chip--active" : ""}" data-step="1">Main</button>
          <button type="button" class="sell-step-chip ${mobileStep === 2 ? "sell-step-chip--active" : ""}" data-step="2" ${selectedCategory ? "" : "disabled"}>Subcategory</button>
          <button type="button" class="sell-step-chip ${mobileStep === 3 ? "sell-step-chip--active" : ""}" data-step="3" ${selectedfooter ? "" : "disabled"}>Final</button>
        </div>
        <div class="sell-choose-card">
          <div class="sell-cols">
            <div class="sell-col sell-col--left ${mobileStep === 1 ? "sell-col--mobile-active" : ""}">
              ${tree
                .map((category) => {
                  const src = iconUrl(category.icon);
                  const active = category._id === selectedCategory._id;
                  return `<button type="button" class="sell-list-item ${active ? "sell-list-item--active" : ""}" data-cat="${escapeHtml(category._id)}">
                    <div class="sell-item-left">
                      ${
                        src
                          ? `<img src="${escapeHtml(src)}" alt="" class="sell-icon" />`
                          : `<div class="sell-icon sell-icon--placeholder"></div>`
                      }
                      <span class="sell-item-text">${escapeHtml(category.name || "")}</span>
                    </div>
                    <span class="sell-item-next" aria-hidden="true">${chevron}</span>
                  </button>`;
                })
                .join("")}
            </div>
            <div class="sell-col sell-col--middle ${mobileStep === 2 ? "sell-col--mobile-active" : ""}">
              ${
                subs.length
                  ? subs
                      .map((sub) => {
                        const active =
                          selectedfooter && selectedfooter._id === sub._id;
                        const hasFoot =
                          sub.footerCategories &&
                          sub.footerCategories.length > 0;
                        return `<button type="button" class="sell-list-item ${active ? "sell-list-item--active" : ""}" data-sub="${escapeHtml(sub._id)}">
                          <span class="sell-item-text sell-item-text--single">${escapeHtml(sub.name || "")}</span>
                          ${hasFoot ? `<span class="sell-item-next" aria-hidden="true">${chevron}</span>` : ""}
                        </button>`;
                      })
                      .join("")
                  : `<div class="sell-empty">No subcategories available.</div>`
              }
            </div>
            <div class="sell-col sell-col--right ${mobileStep === 3 ? "sell-col--mobile-active" : ""}">
              ${
                selectedfooter && footers.length
                  ? footers
                      .map(
                        (footer) =>
                          `<button type="button" class="sell-list-item" data-foot="${escapeHtml(footer._id)}">
                            <span class="sell-item-text sell-item-text--single">${escapeHtml(footer.name || "")}</span>
                          </button>`
                      )
                      .join("")
                  : `<div class="sell-empty">Select a subcategory</div>`
              }
            </div>
          </div>
        </div>
      </div>
    </div>`;

    bindHeaderNav();
    document.getElementById("sell-back")?.addEventListener("click", handleBackClick);

    root.querySelectorAll("[data-step]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = Number(btn.dataset.step);
        if (s === 1) {
          selectedfooter = null;
          mobileStep = 1;
          render();
        } else if (s === 2 && selectedCategory) {
          mobileStep = 2;
          render();
        } else if (s === 3 && selectedfooter) {
          mobileStep = 3;
          render();
        }
      });
    });

    root.querySelectorAll("[data-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const category = tree.find((c) => c._id === btn.dataset.cat);
        if (category) handleCategoryClick(category);
      });
    });

    root.querySelectorAll("[data-sub]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sub = subs.find((s) => s._id === btn.dataset.sub);
        if (sub) handleSubClick(sub);
      });
    });

    root.querySelectorAll("[data-foot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const footer = footers.find((f) => f._id === btn.dataset.foot);
        goAttributes(footer || null);
      });
    });
  }

  render();
}
