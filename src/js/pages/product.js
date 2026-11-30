import { endpoints } from "../api.js";
import {
  escapeHtml,
  formatProductPriceDisplay,
  formatProductOldPriceDisplay,
  productHasSalePrice,
  productDiscountPercent,
  imageLiveUrl,
  getProductIdFromUrl,
  getActiveProductsSorted,
  parsePriceNumber,
  formatPriceAmount,
  getProductCurrencySymbol,
} from "../utils.js";
import {
  renderProductCard,
  addToCompare,
  storeSellerForListing,
  storeCategoryForListing,
  categoryUrl,
} from "../products.js";
import { applyProductSeo } from "../seo.js";
import { toggleWishlist } from "../wishlist.js";
import { getUserId, requireAuth, isLoggedIn } from "../authentication.js";
import { toastSuccess, toastError } from "../toast.js";

function ensureRoot() {
  let main = document.querySelector("main.site-main");
  if (!main) {
    main = document.createElement("main");
    main.className = "site-main";
    document.getElementById("site-header-root")?.after(main);
  }
  return main;
}

function starsHtml(avg = 0, size = "1rem") {
  const n = Math.round(Number(avg) || 0);
  let html = "";
  for (let i = 1; i <= 5; i++) {
    html += `<span style="color:${i <= n ? "#f5b301" : "#e5e7eb"};font-size:${size}">★</span>`;
  }
  return html;
}

function phoneDigits(phone) {
  if (!phone) return "";
  let d = String(phone).replace(/\D/g, "");
  if (d.startsWith("0") && d.length === 11) d = "92" + d.slice(1);
  return d;
}

function icon(name) {
  const map = {
    share: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>`,
    expand: `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>`,
    wa: `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M17.5 14.4c-.3-.1-1.6-.8-1.9-.9-.3-.1-.4-.1-.6.1-.2.3-.7.9-.8 1-.2.2-.3.2-.6.1-.3-.1-1.2-.4-2.3-1.5-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.4.1-.6l.5-.6c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.1c-.2-.5-.5-.5-.6-.5h-.5c-.2 0-.5.1-.7.3-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.5-.1 1.6-.7 1.9-1.3.2-.6.2-1.2.1-1.3-.1-.1-.3-.2-.6-.3zM12 2a10 10 0 00-8.7 14.9L2 22l5.2-1.3A10 10 0 1012 2z"/></svg>`,
    compare: `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M6.99 11L3 15l3.99 4v-3H14v-2H6.99v-3zM21 9l-3.99-4v3H10v2h7.01v3L21 9z"/></svg>`,
    heart: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>`,
    ship: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M1 3h15v13H1zM16 8h4l3 5v3h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>`,
    lock: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>`,
    pin: `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5A2.5 2.5 0 1112 6a2.5 2.5 0 010 5.5z"/></svg>`,
    chevL: `<svg class="home-cat-chevron" width="11" height="18" viewBox="0 0 11 18" aria-hidden="true"><path d="M8.5 1.5L2.5 9l6 7.5" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    chevR: `<svg class="home-cat-chevron" width="11" height="18" viewBox="0 0 11 18" aria-hidden="true"><path d="M2.5 1.5L8.5 9l-6 7.5" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  };
  return map[name] || "";
}

function ratingDist(comments) {
  const dist = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  comments.forEach((c) => {
    const r = Math.round(Number(c.rating) || 0);
    if (r >= 1 && r <= 5) dist[r] += 1;
  });
  return dist;
}

export default async function initProduct() {
  const main = ensureRoot();
  const id = getProductIdFromUrl();
  if (!id) {
    main.innerHTML = `<div class="pdp-page empty-state"><p>Product not found.</p><a href="/">Go home</a></div>`;
    return;
  }

  const ssr = document.getElementById("ssr-product");
  main.innerHTML = `<div class="pdp-page pdp-page--pt"><div class="loading-spinner"></div></div>`;

  let product;
  try {
    product = await endpoints.product(id);
  } catch (e) {
    main.innerHTML = `<div class="pdp-page empty-state"><p>${escapeHtml(
      e.message || "Failed to load product"
    )}</p></div>`;
    return;
  }

  applyProductSeo(product);

  let related = [];
  let comments = [];
  let sellerAvatar = "";
  const catId = product?.Category?._id || product?.Category;
  const seller = product?.User || product?.user || {};
  const sellerId = seller?._id || seller;

  try {
    const [rel, com, user] = await Promise.all([
      catId ? endpoints.productsByCategory(catId).catch(() => []) : [],
      endpoints.comments(id).catch(() => ({ comments: [] })),
      sellerId ? endpoints.getUser(sellerId).catch(() => null) : null,
    ]);
    related = getActiveProductsSorted(rel || [])
      .filter((p) => p._id !== id)
      .slice(0, 12);
    comments = Array.isArray(com) ? com : com?.comments || com?.data || [];
    if (user?.image) {
      sellerAvatar = user.image.startsWith("http")
        ? user.image
        : imageLiveUrl(user.image);
    }
    if (user?.username) seller.username = user.username;
    if (user?.phone) seller.phone = user.phone;
  } catch {
    /* ignore */
  }

  const ratings = comments.map((c) => Number(c.rating) || 0).filter(Boolean);
  let avg = ratings.length
    ? ratings.reduce((a, b) => a + b, 0) / ratings.length
    : 0;
  let reviewCount = comments.length;
  const inStock = String(product?.status || "").toLowerCase() === "active";
  const saleActive = productHasSalePrice(product);
  const discountPct = productDiscountPercent(product);
  let savingsAmount = null;
  if (saleActive) {
    const p = parsePriceNumber(product.price);
    const o = parsePriceNumber(product.originalPrice ?? product.oldPrice);
    if (!Number.isNaN(p) && !Number.isNaN(o) && o - p > 0) {
      savingsAmount = `${getProductCurrencySymbol(product)} ${formatPriceAmount(
        String(Math.round(o - p))
      )}`;
    }
  }

  const images = (product.images || [])
    .map((img) => (String(img).startsWith("http") ? img : imageLiveUrl(img)))
    .filter(Boolean);
  if (!images.length) images.push("/assets/images/imagecard.webp");

  const phone = seller?.phone || product?.phone || "";
  const wa = phoneDigits(phone);
  const catName = product?.Category?.name || "";
  const sellerName = seller?.username || seller?.name || "Seller";
  let qty = 1;
  let activeTab = "description";
  let activeImg = 0;
  let showReviewForm = false;
  let replyCommentId = "";
  let lightboxOpen = false;
  let lbZoom = { scale: 1, x: 0, y: 0 };
  const LB_MIN = 1;
  const LB_MAX = 3;

  function goCategory() {
    if (!product.Category) return;
    storeCategoryForListing({
      category: product.Category,
      _id: product.Category._id,
      name: product.Category.name,
    });
    window.location.href = categoryUrl({
      _id: product.Category._id,
      name: product.Category.name,
    });
  }

  function openChat() {
    if (!requireAuth()) return;
    sessionStorage.setItem("chardata", JSON.stringify(seller));
    window.location.href = "/Chat.html";
  }

  function goSeller() {
    storeSellerForListing(seller);
    window.location.href = `/Productlist.html?id=${encodeURIComponent(
      sellerId || ""
    )}`;
  }

  function renderTabs() {
    const tabs = [
      { id: "description", label: "Description" },
      { id: "additional", label: "Additional Information" },
      { id: "reviews", label: `Reviews (${reviewCount})` },
      { id: "shipping", label: "Shipping & Returns" },
    ];
    const list = tabs
      .map(
        (t) =>
          `<button type="button" role="tab" aria-selected="${activeTab === t.id}" id="pdp-tab-${t.id}" class="pdp-tabs__btn ${
            activeTab === t.id ? "pdp-tabs__btn--active" : ""
          }" data-tab="${t.id}">${escapeHtml(t.label)}</button>`
      )
      .join("");

    let panel = "";
    if (activeTab === "description") {
      panel = `<div class="pdp-tabs__panel pdp-tabs__panel--description" role="tabpanel" aria-labelledby="pdp-tab-description">
        <div class="pdp-description">${
          product.description
            ? `<p class="text-productdesc mb-0 w-full"><span>${product.description}</span></p>`
            : `<p class="pdp-tabs__empty">No description provided.</p>`
        }</div>
      </div>`;
    } else if (activeTab === "additional") {
      panel = `<div class="pdp-tabs__panel" role="tabpanel" aria-labelledby="pdp-tab-additional">
        <dl class="pdp-additional">
          <div class="pdp-additional__row"><dt class="pdp-additional__dt">Category</dt><dd class="pdp-additional__dd">${escapeHtml(catName || "—")}</dd></div>
          <div class="pdp-additional__row"><dt class="pdp-additional__dt">Location</dt><dd class="pdp-additional__dd">${escapeHtml(product.location || "—")}</dd></div>
          <div class="pdp-additional__row"><dt class="pdp-additional__dt">Status</dt><dd class="pdp-additional__dd">${escapeHtml(product.status || "—")}</dd></div>
          <div class="pdp-additional__row"><dt class="pdp-additional__dt">Price</dt><dd class="pdp-additional__dd">${escapeHtml(formatProductPriceDisplay(product))}</dd></div>
        </dl>
      </div>`;
    } else if (activeTab === "reviews") {
      const dist = ratingDist(comments);
      const distRows = [5, 4, 3, 2, 1]
        .map((star) => {
          const count = dist[star] || 0;
          const pct = reviewCount ? (count / reviewCount) * 100 : 0;
          return `<div class="pdp-reviews-dist-row">
            <span class="pdp-reviews-dist-label">${star} <span class="pdp-reviews-dist-star" aria-hidden="true">★</span></span>
            <div class="pdp-reviews-dist-track"><div class="pdp-reviews-dist-fill" style="width:${pct}%"></div></div>
            <span class="pdp-reviews-dist-count">${count}</span>
          </div>`;
        })
        .join("");

      const reviewForm = `
        <form id="review-form" class="pdp-review-form">
          <label class="pdp-review-label">Your review</label>
          <div class="pdp-review-stars" id="review-star-pick" data-rating="5">${starsHtml(5, "1.35rem")}</div>
          <input type="hidden" name="rating" id="review-rating-val" value="5" />
          <label class="pdp-review-label" for="pdp-review-text">Comment</label>
          <textarea id="pdp-review-text" name="comment" class="pdp-review-textarea" rows="3" required placeholder="Share your experience with this product"></textarea>
          <button type="submit" class="pdp-review-submit">Post review</button>
        </form>`;

      const listHtml = comments.length
        ? comments
            .map((c) => {
              const uid = c.userId?._id || c.userId || "";
              const uname = c.userId?.username || c.username || "Customer";
              const uimg = c.userId?.image
                ? String(c.userId.image).startsWith("http")
                  ? c.userId.image
                  : imageLiveUrl(c.userId.image)
                : "/assets/images/profile.png";
              const dateStr = c.createdAt
                ? new Date(c.createdAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })
                : "";
              const replies = (c.replies || [])
                .map((r) => {
                  const rname = r.userId?.username || "Customer";
                  const rimg = r.userId?.image
                    ? String(r.userId.image).startsWith("http")
                      ? r.userId.image
                      : imageLiveUrl(r.userId.image)
                    : "/assets/images/profile.png";
                  return `<div class="pdp-review-reply-row">
                    <img src="${escapeHtml(rimg)}" alt="" class="pdp-review-avatar" />
                    <div><div class="pdp-review-name">${escapeHtml(rname)}</div>
                    <p class="pdp-review-body">${escapeHtml(r.commentText || r.replyText || "")}</p></div>
                  </div>`;
                })
                .join("");
              return `<article class="pdp-review-item" data-comment-id="${escapeHtml(c._id || "")}">
                <div class="pdp-review-item-head">
                  <div class="pdp-review-item-left">
                    <img src="${escapeHtml(uimg)}" alt="" class="pdp-review-avatar" />
                    <div>
                      <div class="pdp-review-name">${escapeHtml(uname)}</div>
                      <div class="pdp-review-date">${escapeHtml(dateStr)}</div>
                    </div>
                  </div>
                  <div>${starsHtml(c.rating, "0.95rem")}</div>
                </div>
                <p class="pdp-review-body">${escapeHtml(c.commentText || c.comment || "")}</p>
                <button type="button" class="pdp-review-reply-link" data-reply="${escapeHtml(c._id || "")}">Reply</button>
                ${
                  replyCommentId === c._id
                    ? `<div class="pdp-review-reply-box">
                        <textarea class="pdp-review-textarea" id="reply-text" rows="2" placeholder="Write your reply..."></textarea>
                        <button type="button" class="pdp-review-submit pdp-review-submit--sm" data-post-reply="${escapeHtml(c._id || "")}">Post Reply</button>
                      </div>`
                    : ""
                }
                ${replies}
              </article>`;
            })
            .join("")
        : `<p class="pdp-tabs__empty">No reviews yet. Be the first.</p>`;

      panel = `<div class="pdp-tabs__panel" role="tabpanel" aria-labelledby="pdp-tab-reviews">
        <div class="pdp-reviews-split">
          <div class="pdp-reviews-split__grid">
            <div class="pdp-reviews-left">
              <h3 class="pdp-reviews-heading">Ratings</h3>
              <div class="pdp-reviews-summary-card">
                <div class="pdp-reviews-summary-top">
                  <span class="pdp-reviews-average">${reviewCount ? avg.toFixed(1) : "—"}</span>
                  ${starsHtml(avg)}
                </div>
                <p class="pdp-reviews-sub">${reviewCount} ${reviewCount === 1 ? "Product Rating" : "Product Ratings"}</p>
                <div class="pdp-reviews-dist">${distRows}</div>
                <p class="pdp-reviews-cta-text">Share your thoughts with other customers</p>
                <button type="button" class="pdp-reviews-write-btn" id="toggle-review-form">Write a review</button>
                ${showReviewForm ? reviewForm : ""}
              </div>
            </div>
            <div class="pdp-reviews-right">
              <h3 class="pdp-reviews-heading">Customer Reviews (${comments.length})</h3>
              <div class="pdp-reviews-list">${listHtml}</div>
            </div>
          </div>
        </div>
      </div>`;
    } else {
      panel = `<div class="pdp-tabs__panel" role="tabpanel" aria-labelledby="pdp-tab-shipping">
        <div class="pdp-shipping-tab">
          <h3>Shipping</h3>
          <p>Delivery times depend on the seller and your location. Contact the seller before purchase to confirm shipping options and costs.</p>
          <h3>Returns</h3>
          <p>Return and refund policies vary by listing. Use Chat on the product page to agree on terms with the seller before you buy.</p>
          <h3>Support</h3>
          <p>For issues after purchase, reach out to the seller via the in-app chat or the contact options on this listing.</p>
        </div>
      </div>`;
    }

    return `<section class="pdp-tabs" aria-label="Product details">
      <div class="pdp-tabs__list" role="tablist">${list}</div>
      ${panel}
    </section>`;
  }

  function resetLbZoom() {
    lbZoom = { scale: 1, x: 0, y: 0 };
    applyLbZoom();
  }

  function applyLbZoom() {
    const wrap = document.getElementById("lightbox-pan");
    if (!wrap) return;
    wrap.style.transform = `translate(${lbZoom.x}px, ${lbZoom.y}px) scale(${lbZoom.scale})`;
    wrap.classList.toggle("is-zoomed", lbZoom.scale > 1);
    const stage = document.getElementById("lightbox-stage");
    if (stage) stage.style.cursor = lbZoom.scale > 1 ? "grab" : "zoom-in";
  }

  function setLbZoom(nextScale, originX, originY) {
    const stage = document.getElementById("lightbox-stage");
    const scale = Math.min(LB_MAX, Math.max(LB_MIN, nextScale));
    if (!stage || scale === lbZoom.scale) {
      lbZoom.scale = scale;
      if (scale <= 1) {
        lbZoom.x = 0;
        lbZoom.y = 0;
      }
      applyLbZoom();
      return;
    }
    const rect = stage.getBoundingClientRect();
    const cx = originX != null ? originX - rect.left - rect.width / 2 : 0;
    const cy = originY != null ? originY - rect.top - rect.height / 2 : 0;
    const ratio = scale / lbZoom.scale;
    lbZoom.x = cx - (cx - lbZoom.x) * ratio;
    lbZoom.y = cy - (cy - lbZoom.y) * ratio;
    lbZoom.scale = scale;
    if (scale <= 1) {
      lbZoom.x = 0;
      lbZoom.y = 0;
    }
    applyLbZoom();
  }

  function renderLightbox() {
    if (!lightboxOpen) return "";
    return `<div id="imageModal" class="pdp-modal" role="dialog" aria-modal="true">
      <div class="pdp-modal__toolbar">
        <button type="button" class="pdp-modal__icon" id="lb-zoom-out" aria-label="Zoom out">−</button>
        <button type="button" class="pdp-modal__icon" id="lb-zoom-in" aria-label="Zoom in">+</button>
        <button type="button" class="pdp-modal__icon" id="lb-fullscreen" aria-label="Toggle fullscreen" title="Fullscreen">${icon("expand")}</button>
        <button type="button" class="pdp-modal__icon" id="lightbox-close" aria-label="Close">×</button>
      </div>
      <button type="button" class="pdp-modal__nav pdp-modal__nav--prev" id="lb-prev" aria-label="Previous">${icon("chevL")}</button>
      <button type="button" class="pdp-modal__nav pdp-modal__nav--next" id="lb-next" aria-label="Next">${icon("chevR")}</button>
      <div class="pdp-modal__stage" id="lightbox-stage">
        <div class="pdp-modal__pan" id="lightbox-pan">
          <img id="lightbox-img" src="${escapeHtml(images[activeImg])}" alt="" draggable="false" />
        </div>
      </div>
      <div class="pdp-modal__dots" role="tablist">
        ${images
          .map(
            (_, i) =>
              `<button type="button" class="pdp-modal__dot ${i === activeImg ? "is-active" : ""}" data-lb="${i}" aria-label="Image ${i + 1}"></button>`
          )
          .join("")}
      </div>
    </div>`;
  }

  function render() {
    main.innerHTML = `
    <div class="pdp-page pdp-page--pt" dir="ltr">
      <div class="pdp-topbar">
        <nav class="pdp-breadcrumbs" aria-label="Breadcrumb">
          <a href="/">Home</a>
          <span class="pdp-breadcrumbs__sep">/</span>
          ${
            catName
              ? `<button type="button" class="pdp-breadcrumbs__current" id="bc-cat" style="color:#6b7280;background:transparent;border:0;padding:0;cursor:pointer;font:inherit;text-align:left">${escapeHtml(
                  catName
                )}</button><span class="pdp-breadcrumbs__sep">/</span>`
              : ""
          }
          <span class="pdp-breadcrumbs__current">${escapeHtml(product.name || "Product")}</span>
        </nav>
        <div class="pdp-util">
          <button type="button" id="btn-share">${icon("share")} Share</button>
        </div>
      </div>

      <div class="pdp-grid">
        <div class="pdp-gallery">
          <div class="pdp-gallery__main-wrap">
            <div class="pdp-gallery__main-swiper" id="pdp-gallery-track">
              ${images
                .map(
                  (src, i) =>
                    `<div class="pdp-gallery__main-slide" data-slide="${i}">
                      <img class="pdp-gallery__main-img" src="${escapeHtml(src)}" alt="${escapeHtml(product.name || "")}" data-open-lb="${i}" />
                    </div>`
                )
                .join("")}
            </div>
            <button type="button" class="pdp-gallery__expand" id="btn-expand" aria-label="Expand image">${icon("expand")}</button>
          </div>
          ${
            images.length > 1
              ? `<div class="pdp-thumbs" role="tablist" aria-label="Product images">
              ${images
                .map(
                  (src, i) =>
                    `<button type="button" class="pdp-thumb ${
                      i === activeImg ? "pdp-thumb--active" : ""
                    }" data-img="${i}" aria-label="Image ${i + 1}" aria-selected="${i === activeImg}">
                      <img src="${escapeHtml(src)}" alt="" loading="lazy" />
                    </button>`
                )
                .join("")}
            </div>`
              : ""
          }
        </div>

        <div class="pdp-info">
          ${saleActive && discountPct ? `<span class="pdp-discount-badge">-${discountPct}%</span>` : ""}
          <h1 class="pdp-title">${escapeHtml(product.name || "")}</h1>
          <div class="pdp-meta">
            ${
              catName
                ? `<span class="pdp-meta__cat">in <button type="button" id="meta-cat">${escapeHtml(catName)}</button></span>`
                : ""
            }
            <span class="pdp-meta__reviews" style="display:inline-flex;align-items:center;gap:0.35rem">
              ${starsHtml(avg, "0.95rem")}
              <span>(${reviewCount} ${reviewCount === 1 ? "Review" : "Reviews"})</span>
            </span>
          </div>

          <div class="pdp-price-row">
            <div class="pdp-price-block">
              <span class="pdp-price-current">${escapeHtml(formatProductPriceDisplay(product))}</span>
              ${saleActive ? `<span class="pdp-price-old">${escapeHtml(formatProductOldPriceDisplay(product))}</span>` : ""}
              ${savingsAmount ? `<span class="pdp-price-save">Save: ${escapeHtml(savingsAmount)}</span>` : ""}
            </div>
            <span class="pdp-stock ${inStock ? "" : "pdp-stock--out"}">${inStock ? "Available in stock" : "Unavailable"}</span>
          </div>

          <div class="pdp-qty" aria-label="Quantity">
            <button type="button" id="qty-minus" ${qty <= 1 ? "disabled" : ""}>−</button>
            <span id="qty-val">${qty}</span>
            <button type="button" id="qty-plus" ${qty >= 99 ? "disabled" : ""}>+</button>
          </div>

          <div class="pdp-actions">
            <button type="button" class="pdp-btn-whatsapp" id="btn-wa" ${wa ? "" : "disabled"}>${icon("wa")} WhatsApp</button>
            <button type="button" class="pdp-btn-chat" id="btn-chat">Chat</button>
          </div>

          <div class="pdp-secondary-actions">
            <button type="button" id="btn-compare">${icon("compare")} Add To Compare</button>
            <button type="button" id="btn-wish">${icon("heart")} Add To Wishlist</button>
          </div>

          <div class="pdp-store-card">
            <button type="button" class="pdp-store-card__avatar" id="seller-avatar" aria-label="View seller">
              ${
                sellerAvatar
                  ? `<img src="${escapeHtml(sellerAvatar)}" alt="" width="56" height="56" />`
                  : `<span>${escapeHtml(sellerName.charAt(0).toUpperCase())}</span>`
              }
            </button>
            <div class="pdp-store-card__body">
              <div class="pdp-store-card__head">
                <p class="pdp-store-card__name">${escapeHtml(sellerName)}</p>
                <button type="button" class="pdp-store-card__chat" id="seller-chat">Chat</button>
              </div>
              <div class="pdp-store-card__rating">
                ${starsHtml(avg, "0.95rem")}
                <span>${avg ? avg.toFixed(2) : "—"} (${reviewCount} ${reviewCount === 1 ? "Review" : "Reviews"})</span>
              </div>
            </div>
          </div>

          <div class="pdp-ship-block">
            <div class="pdp-ship-row">
              <div class="pdp-ship-row__left">
                <span class="pdp-ship-row__icon">${icon("ship")}</span>
                <div class="pdp-ship-row__text">
                  <strong>Free Shipping &amp; Returns</strong>
                  <span>On many items — check with the seller.</span>
                </div>
              </div>
              <button type="button" class="pdp-ship-row__link" data-goto-tab="shipping">See Details</button>
            </div>
            <div class="pdp-ship-row">
              <div class="pdp-ship-row__left">
                <span class="pdp-ship-row__icon">${icon("lock")}</span>
                <div class="pdp-ship-row__text">
                  <strong>Delivery within 3–5 business days</strong>
                  <span>Estimated — varies by location.</span>
                </div>
              </div>
              <button type="button" class="pdp-ship-row__link" data-goto-tab="shipping">See Details</button>
            </div>
            <div class="pdp-ship-row">
              <div class="pdp-ship-row__left">
                <span class="pdp-ship-row__icon">${icon("pin")}</span>
                <div class="pdp-ship-row__text">
                  <strong>Location</strong>
                  <span>${escapeHtml(product.location || "Not specified")}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      ${renderTabs()}

      <div class="pdp-section pdp-related-block">
        <h2 class="pdp-related-title">Related ads</h2>
        <div class="pdp-related-wrap">
          <div class="pdp-related-carousel home-cat-swiper-wrap">
            <button type="button" class="home-cat-nav home-cat-nav--prev" id="rel-prev" aria-label="Previous related ads">${icon("chevL")}</button>
            <button type="button" class="home-cat-nav home-cat-nav--next" id="rel-next" aria-label="Next related ads">${icon("chevR")}</button>
            <div class="home-cat-track pdp-related-track" id="related-track">
              ${
                related.length
                  ? related
                      .map(
                        (p) =>
                          `<div class="pdp-related-slide"><div class="pdp-related-card">${renderProductCard(p)}</div></div>`
                      )
                      .join("")
                  : `<p class="pdp-tabs__empty" style="padding:1rem">No related ads.</p>`
              }
            </div>
          </div>
        </div>
      </div>
    </div>
    ${renderLightbox()}`;

    bind();
  }

  function syncGalleryTo(index, smooth = true, { resetZoom = false } = {}) {
    activeImg = Math.max(0, Math.min(images.length - 1, index));
    const track = document.getElementById("pdp-gallery-track");
    if (track) {
      const slide = track.children[activeImg];
      if (slide) {
        track.scrollTo({
          left: slide.offsetLeft,
          behavior: smooth ? "smooth" : "auto",
        });
      }
    }
    main.querySelectorAll(".pdp-thumb").forEach((btn) => {
      const i = Number(btn.dataset.img);
      btn.classList.toggle("pdp-thumb--active", i === activeImg);
      btn.setAttribute("aria-selected", String(i === activeImg));
    });
    const lbImg = document.getElementById("lightbox-img");
    if (lbImg) lbImg.src = images[activeImg];
    main.querySelectorAll(".pdp-modal__dot").forEach((dot) => {
      dot.classList.toggle("is-active", Number(dot.dataset.lb) === activeImg);
    });
    // Prev/next/dots: show next image at normal fit (no leftover zoom/pan)
    if (resetZoom) resetLbZoom();
  }

  function bind() {
    const track = document.getElementById("pdp-gallery-track");
    if (track) {
      // Jump without animation on first paint
      syncGalleryTo(activeImg, false);
      let ticking = false;
      track.addEventListener("scroll", () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          const i = Math.round(track.scrollLeft / Math.max(track.clientWidth, 1));
          if (i !== activeImg && i >= 0 && i < images.length) {
            activeImg = i;
            main.querySelectorAll(".pdp-thumb").forEach((btn) => {
              const idx = Number(btn.dataset.img);
              btn.classList.toggle("pdp-thumb--active", idx === activeImg);
            });
          }
          ticking = false;
        });
      });
    }

    main.querySelectorAll("[data-img]").forEach((btn) => {
      btn.addEventListener("click", () => syncGalleryTo(Number(btn.dataset.img)));
    });

    main.querySelectorAll("[data-open-lb]").forEach((img) => {
      img.addEventListener("click", () => {
        activeImg = Number(img.dataset.openLb);
        lightboxOpen = true;
        render();
      });
    });

    document.getElementById("qty-minus")?.addEventListener("click", () => {
      qty = Math.max(1, qty - 1);
      const el = document.getElementById("qty-val");
      if (el) el.textContent = String(qty);
      const minus = document.getElementById("qty-minus");
      if (minus) minus.disabled = qty <= 1;
    });
    document.getElementById("qty-plus")?.addEventListener("click", () => {
      qty = Math.min(99, qty + 1);
      const el = document.getElementById("qty-val");
      if (el) el.textContent = String(qty);
      const minus = document.getElementById("qty-minus");
      if (minus) minus.disabled = qty <= 1;
    });

    document.getElementById("btn-wa")?.addEventListener("click", () => {
      if (!wa) {
        toastError("Seller phone is not available for WhatsApp.");
        return;
      }
      const text = encodeURIComponent(
        `Hi, I'm interested in: ${product.name || "this product"}\n${window.location.href}`
      );
      window.open(`https://wa.me/${wa}?text=${text}`, "_blank", "noopener");
    });
    document.getElementById("btn-chat")?.addEventListener("click", openChat);
    document.getElementById("seller-chat")?.addEventListener("click", openChat);
    document.getElementById("seller-avatar")?.addEventListener("click", goSeller);
    document.getElementById("bc-cat")?.addEventListener("click", goCategory);
    document.getElementById("meta-cat")?.addEventListener("click", goCategory);

    document.getElementById("btn-wish")?.addEventListener("click", async () => {
      if (!isLoggedIn()) {
        window.location.href = "/LoginForm.html";
        return;
      }
      try {
        await toggleWishlist(id);
        toastSuccess("Product has been added successfully!");
      } catch (e) {
        toastError(e.message || "Failed to add to wishlist.");
      }
    });
    document.getElementById("btn-compare")?.addEventListener("click", () => {
      addToCompare(id);
      toastSuccess("Added to compare");
    });
    document.getElementById("btn-share")?.addEventListener("click", async () => {
      const url = window.location.href;
      try {
        if (navigator.share) await navigator.share({ title: product.name, url });
        else {
          await navigator.clipboard.writeText(url);
          toastSuccess("Link copied");
        }
      } catch {
        /* cancel */
      }
    });

    const openLb = () => {
      lbZoom = { scale: 1, x: 0, y: 0 };
      lightboxOpen = true;
      render();
    };
    const closeLb = () => {
      lightboxOpen = false;
      lbZoom = { scale: 1, x: 0, y: 0 };
      document.body.style.overflow = "";
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      render();
    };
    document.getElementById("btn-expand")?.addEventListener("click", openLb);
    if (lightboxOpen) {
      document.body.style.overflow = "hidden";
      applyLbZoom();

      document.getElementById("lightbox-close")?.addEventListener("click", closeLb);
      document.getElementById("lb-zoom-in")?.addEventListener("click", (e) => {
        e.stopPropagation();
        setLbZoom(lbZoom.scale + 0.5);
      });
      document.getElementById("lb-zoom-out")?.addEventListener("click", (e) => {
        e.stopPropagation();
        setLbZoom(lbZoom.scale - 0.5);
      });
      document.getElementById("lb-fullscreen")?.addEventListener("click", (e) => {
        e.stopPropagation();
        const modal = document.getElementById("imageModal");
        if (!document.fullscreenElement) modal?.requestFullscreen?.().catch(() => {});
        else document.exitFullscreen().catch(() => {});
      });

      const goPrev = () =>
        syncGalleryTo((activeImg - 1 + images.length) % images.length, false, {
          resetZoom: true,
        });
      const goNext = () =>
        syncGalleryTo((activeImg + 1) % images.length, false, { resetZoom: true });

      document.getElementById("lb-prev")?.addEventListener("click", (e) => {
        e.stopPropagation();
        goPrev();
      });
      document.getElementById("lb-next")?.addEventListener("click", (e) => {
        e.stopPropagation();
        goNext();
      });
      main.querySelectorAll("[data-lb]").forEach((dot) => {
        dot.addEventListener("click", (e) => {
          e.stopPropagation();
          syncGalleryTo(Number(dot.dataset.lb), false, { resetZoom: true });
        });
      });

      const stage = document.getElementById("lightbox-stage");
      if (stage) {
        stage.addEventListener(
          "wheel",
          (e) => {
            e.preventDefault();
            const delta = e.deltaY < 0 ? 0.25 : -0.25;
            setLbZoom(lbZoom.scale + delta, e.clientX, e.clientY);
          },
          { passive: false }
        );

        stage.addEventListener("dblclick", (e) => {
          e.preventDefault();
          if (lbZoom.scale <= 1) setLbZoom(1.5, e.clientX, e.clientY);
          else resetLbZoom();
        });

        let dragging = false;
        let lastX = 0;
        let lastY = 0;
        stage.addEventListener("pointerdown", (e) => {
          if (lbZoom.scale <= 1) return;
          if (e.target.closest("button")) return;
          dragging = true;
          lastX = e.clientX;
          lastY = e.clientY;
          stage.setPointerCapture?.(e.pointerId);
          stage.style.cursor = "grabbing";
        });
        stage.addEventListener("pointermove", (e) => {
          if (!dragging) return;
          lbZoom.x += e.clientX - lastX;
          lbZoom.y += e.clientY - lastY;
          lastX = e.clientX;
          lastY = e.clientY;
          applyLbZoom();
        });
        const endDrag = (e) => {
          if (!dragging) return;
          dragging = false;
          stage.style.cursor = lbZoom.scale > 1 ? "grab" : "zoom-in";
          try {
            stage.releasePointerCapture?.(e.pointerId);
          } catch {
            /* ignore */
          }
        };
        stage.addEventListener("pointerup", endDrag);
        stage.addEventListener("pointercancel", endDrag);

        // Pinch-to-zoom
        let pinchStart = 0;
        let pinchScale = 1;
        stage.addEventListener(
          "touchstart",
          (e) => {
            if (e.touches.length === 2) {
              const [a, b] = e.touches;
              pinchStart = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
              pinchScale = lbZoom.scale;
            }
          },
          { passive: true }
        );
        stage.addEventListener(
          "touchmove",
          (e) => {
            if (e.touches.length !== 2 || !pinchStart) return;
            e.preventDefault();
            const [a, b] = e.touches;
            const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
            const midX = (a.clientX + b.clientX) / 2;
            const midY = (a.clientY + b.clientY) / 2;
            setLbZoom(pinchScale * (dist / pinchStart), midX, midY);
          },
          { passive: false }
        );
        stage.addEventListener("touchend", () => {
          pinchStart = 0;
        });
      }

      document.getElementById("imageModal")?.addEventListener("click", (e) => {
        if (e.target.id === "imageModal" || e.target.id === "lightbox-stage") {
          if (lbZoom.scale > 1) resetLbZoom();
          else closeLb();
        }
      });
      document.addEventListener("keydown", function onKey(e) {
        if (!lightboxOpen) {
          document.removeEventListener("keydown", onKey);
          return;
        }
        if (e.key === "Escape") {
          closeLb();
          document.removeEventListener("keydown", onKey);
        }
        if (e.key === "ArrowLeft") goPrev();
        if (e.key === "ArrowRight") goNext();
        if (e.key === "+" || e.key === "=") setLbZoom(lbZoom.scale + 0.5);
        if (e.key === "-" || e.key === "_") setLbZoom(lbZoom.scale - 0.5);
      });
    }

    main.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.tab;
        render();
      });
    });
    main.querySelectorAll("[data-goto-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.gotoTab;
        render();
        document.querySelector(".pdp-tabs")?.scrollIntoView({ behavior: "smooth" });
      });
    });

    document.getElementById("toggle-review-form")?.addEventListener("click", () => {
      showReviewForm = !showReviewForm;
      render();
    });

    const starPick = document.getElementById("review-star-pick");
    if (starPick) {
      starPick.addEventListener("click", (e) => {
        const rect = starPick.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const rating = Math.min(5, Math.max(1, Math.ceil((x / rect.width) * 5)));
        document.getElementById("review-rating-val").value = String(rating);
        starPick.innerHTML = starsHtml(rating, "1.35rem");
        starPick.dataset.rating = String(rating);
      });
    }

    document.getElementById("review-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!requireAuth()) return;
      const fd = new FormData(e.target);
      try {
        await endpoints.addComment({
          userId: getUserId(),
          productId: id,
          commentText: fd.get("comment"),
          rating: Number(fd.get("rating")),
        });
        toastSuccess("Comment added successfully.");
        const refreshed = await endpoints.comments(id).catch(() => ({ comments: [] }));
        comments = Array.isArray(refreshed)
          ? refreshed
          : refreshed?.comments || [];
        const rs = comments.map((c) => Number(c.rating) || 0).filter(Boolean);
        avg = rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : 0;
        reviewCount = comments.length;
        showReviewForm = false;
        render();
      } catch (err) {
        toastError(err.message || "Failed to submit review");
      }
    });

    main.querySelectorAll("[data-reply]").forEach((btn) => {
      btn.addEventListener("click", () => {
        replyCommentId = btn.dataset.reply;
        render();
      });
    });

    main.querySelectorAll("[data-post-reply]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!requireAuth()) return;
        const text = document.getElementById("reply-text")?.value?.trim();
        if (!text) return;
        try {
          await endpoints.replyComment({
            userId: getUserId(),
            commentId: btn.dataset.postReply,
            replyText: text,
          });
          toastSuccess("Reply posted");
          replyCommentId = "";
          const refreshed = await endpoints.comments(id).catch(() => ({ comments: [] }));
          comments = Array.isArray(refreshed)
            ? refreshed
            : refreshed?.comments || [];
          render();
        } catch (err) {
          toastError(err.message || "Failed to reply");
        }
      });
    });

    const relTrack = document.getElementById("related-track");
    document.getElementById("rel-prev")?.addEventListener("click", () => {
      relTrack?.scrollBy({ left: -relTrack.clientWidth * 0.85, behavior: "smooth" });
    });
    document.getElementById("rel-next")?.addEventListener("click", () => {
      relTrack?.scrollBy({ left: relTrack.clientWidth * 0.85, behavior: "smooth" });
    });
  }

  render();
  if (ssr) ssr.remove();
}
