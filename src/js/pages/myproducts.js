import { endpoints } from "../api.js";
import { getUserId, requireAuth } from "../authentication.js";
import {
  escapeHtml,
  formatProductPriceDisplay,
  imageLiveUrl,
} from "../utils.js";
import { toastError, toastSuccess } from "../toast.js";
import { setMeta, setNoIndex } from "../seo.js";
import { SITE_NAME } from "../config.js";
import { icons } from "../icons.js";

const STRUCTURED_KEYS = new Set([
  "name",
  "description",
  "price",
  "currency",
  "location",
  "images",
  "Category",
  "SubCategory",
  "FooterCategory",
  "Condition",
  "DeviceType",
  "User",
  "_id",
  "__v",
  "status",
  "phone",
  "createdAt",
  "updatedAt",
  "originalPrice",
  "oldPrice",
]);

function humanizeKey(key) {
  return String(key)
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (s) => s.toUpperCase())
    .trim();
}

function isEmptyDescription(html) {
  if (!html || typeof html !== "string") return true;
  const text = html
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .trim();
  return text.length === 0;
}

function resolveImg(src) {
  if (!src) return "";
  const s = String(src);
  if (s.startsWith("http") || s.startsWith("data:") || s.startsWith("/")) {
    return s;
  }
  return imageLiveUrl(s) || "";
}

function buildExtraRows(item) {
  const rows = [];
  for (const key of Object.keys(item || {})) {
    if (STRUCTURED_KEYS.has(key)) continue;
    const val = item[key];
    if (val === null || val === undefined) continue;

    if (Array.isArray(val)) {
      if (val.length === 0) continue;
      const allNamed = val.every(
        (v) => v && typeof v === "object" && v.name != null
      );
      if (allNamed) {
        rows.push({
          key,
          label: humanizeKey(key),
          value: val.map((v) => v.name).join(", "),
        });
        continue;
      }
      const primitives = val.every(
        (v) =>
          v === null || ["string", "number", "boolean"].includes(typeof v)
      );
      if (primitives) {
        rows.push({
          key,
          label: humanizeKey(key),
          value: val.map(String).join(", "),
        });
      }
      continue;
    }

    if (typeof val === "object" && val !== null && val.name != null) {
      rows.push({ key, label: humanizeKey(key), value: String(val.name) });
      continue;
    }

    if (typeof val === "object") continue;
    rows.push({ key, label: humanizeKey(key), value: String(val) });
  }
  return rows;
}

function categoryTrailHtml(item) {
  const parts = [];
  if (item?.Category?.name) parts.push(item.Category.name);
  if (item?.SubCategory?.name) parts.push(item.SubCategory.name);
  if (item?.FooterCategory?.name) parts.push(item.FooterCategory.name);
  if (!parts.length) {
    return `<p class="mp-breadcrumb mp-crumb">—</p>`;
  }
  return `<div class="mp-breadcrumb" aria-label="Category path">${parts
    .map(
      (text, i) =>
        `${i > 0 ? `<span aria-hidden="true">/</span>` : ""}<span class="mp-crumb">${escapeHtml(
          text
        )}</span>`
    )
    .join("")}</div>`;
}

function detailAttrsHtml(item) {
  const pairs = [];
  if (item?.Condition?.name) {
    pairs.push({ label: "Condition", value: item.Condition.name });
  }
  if (item?.DeviceType?.name) {
    pairs.push({ label: "Device type", value: item.DeviceType.name });
  }
  if (!pairs.length) return "";
  return `<section class="mp-section">
    <h3 class="mp-section-label">Product details</h3>
    <dl class="mp-dl">${pairs
      .map(
        (p) =>
          `<dt>${escapeHtml(p.label)}</dt><dd>${escapeHtml(p.value)}</dd>`
      )
      .join("")}</dl>
  </section>`;
}

function extraRowsHtml(item) {
  const rows = buildExtraRows(item);
  if (!rows.length) return "";
  return `<section class="mp-section mp-extra">
    <h3 class="mp-section-label">More information</h3>
    <dl class="mp-dl">${rows
      .map(
        (row) =>
          `<dt>${escapeHtml(row.label)}</dt><dd>${escapeHtml(row.value)}</dd>`
      )
      .join("")}</dl>
  </section>`;
}

function cardHtml(item) {
  const images = Array.isArray(item?.images) ? item.images : [];
  const mainSrc = images.length ? resolveImg(images[0]) : "";
  const descEmpty = isEmptyDescription(item?.description);
  const status =
    item?.status != null && String(item.status).trim() !== ""
      ? `<span class="mp-badge">${escapeHtml(String(item.status))}</span>`
      : `<span class="mp-badge mp-badge--muted">No status</span>`;

  const thumbs =
    images.length > 1
      ? `<div class="mp-thumbs">${images
          .map(
            (img, i) =>
              `<button type="button" class="mp-thumb${
                i === 0 ? " mp-thumb--active" : ""
              }" data-thumb-idx="${i}" aria-label="Photo ${i + 1}">
                <img src="${escapeHtml(resolveImg(img))}" alt="" width="52" height="52" />
              </button>`
          )
          .join("")}</div>`
      : "";

  return `<article class="mp-card" data-product-id="${escapeHtml(item._id || "")}">
    <div class="mp-card-inner">
      <div class="mp-card-media">
        ${
          mainSrc
            ? `<img src="${escapeHtml(mainSrc)}" alt="${escapeHtml(
                item?.name || "Product"
              )}" class="mp-main-img" data-open role="presentation" />`
            : `<div class="mp-main-img mp-main-img--empty" data-open>No image</div>`
        }
        ${thumbs}
      </div>
      <div class="mp-card-body">
        <div class="mp-card-top">
          <div>
            <h2 class="mp-product-title" data-open role="presentation">${escapeHtml(
              item?.name || "Untitled listing"
            )}</h2>
            ${status}
          </div>
          <div class="mp-actions">
            <button type="button" class="mp-icon-btn" data-edit aria-label="Edit product">${icons.edit}</button>
            <button type="button" class="mp-icon-btn mp-icon-btn--danger" data-del aria-label="Delete product">${icons.trash}</button>
          </div>
        </div>

        <section class="mp-section">
          <h3 class="mp-section-label">Category</h3>
          ${categoryTrailHtml(item)}
        </section>

        <section class="mp-section">
          <h3 class="mp-section-label">Price</h3>
          <p class="mp-price">${escapeHtml(formatProductPriceDisplay(item))}</p>
        </section>

        ${
          item?.location
            ? `<section class="mp-section">
                <h3 class="mp-section-label">Location</h3>
                <div class="mp-location">${icons.pin}<span>${escapeHtml(
                  item.location
                )}</span></div>
              </section>`
            : ""
        }

        <section class="mp-section">
          <h3 class="mp-section-label">Description</h3>
          ${
            descEmpty
              ? `<p class="mp-desc mp-desc--empty">No description added.</p>`
              : `<div class="mp-desc mp-html-body">${item.description}</div>`
          }
        </section>

        ${detailAttrsHtml(item)}
        ${extraRowsHtml(item)}
      </div>
    </div>
  </article>`;
}

export default async function initMyProducts() {
  setNoIndex();
  setMeta({
    title: `My Product | ${SITE_NAME}`,
    description: "Manage your listings.",
    robots: "noindex, nofollow",
  });
  if (!requireAuth()) return;

  const main =
    document.querySelector("main.site-main") ||
    document.getElementById("page-root");
  const uid = getUserId();
  let products = [];

  main.innerHTML = `<div class="mp-page"><div class="mp-container"><div class="mp-state">Loading…</div></div></div>`;

  function paint(stateHtml) {
    main.innerHTML = `
    <div class="mp-page">
      <div class="mp-container">
        <div class="mp-topbar">
          <a class="mp-link-home" href="/">Home</a>
          <a class="mp-btn-add" href="/Post.html">Add Product</a>
        </div>
        <div class="mp-headline">
          <h1 class="mp-title">My Product</h1>
          <p class="mp-count"><strong>Total</strong> ${products.length}</p>
        </div>
        <div class="mp-grid">${stateHtml}</div>
      </div>
    </div>`;
  }

  function bindCards() {
    main.querySelectorAll(".mp-card").forEach((card) => {
      const id = card.getAttribute("data-product-id");
      const item = products.find((p) => String(p._id) === String(id));
      if (!item) return;

      const images = Array.isArray(item.images) ? item.images : [];
      const mainImg = card.querySelector(".mp-main-img");

      card.querySelectorAll("[data-thumb-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.getAttribute("data-thumb-idx"));
          const src = resolveImg(images[idx]);
          if (mainImg && src && mainImg.tagName === "IMG") {
            mainImg.src = src;
          }
          card
            .querySelectorAll(".mp-thumb")
            .forEach((t) => t.classList.remove("mp-thumb--active"));
          btn.classList.add("mp-thumb--active");
        });
      });

      card.querySelectorAll("[data-open]").forEach((el) => {
        el.addEventListener("click", () => {
          sessionStorage.setItem("productmore", JSON.stringify(item));
          window.location.href = `/Singleitem.html?id=${encodeURIComponent(
            item._id
          )}`;
        });
      });

      card.querySelector("[data-edit]")?.addEventListener("click", () => {
        sessionStorage.setItem(
          "ProductData",
          JSON.stringify({ ProductData: item })
        );
        window.location.href = `/UpdateMyProduct.html?id=${encodeURIComponent(
          item._id
        )}`;
      });

      card.querySelector("[data-del]")?.addEventListener("click", async () => {
        if (!confirm("Delete this product?")) return;
        try {
          await endpoints.deleteProduct(item._id);
          toastSuccess("Product has been Delete successfully");
          await load();
        } catch (e) {
          toastError(e.message || "Error");
        }
      });
    });
  }

  async function load() {
    try {
      const data = await endpoints.productsByUser(uid || "");
      products = Array.isArray(data)
        ? data
        : data?.products || data?.data || [];
      if (!products.length) {
        paint(`<div class="mp-state">No products yet.</div>`);
        return;
      }
      paint(products.map(cardHtml).join(""));
      bindCards();
    } catch (e) {
      products = [];
      paint(
        `<div class="mp-state">${escapeHtml(
          e.message || "Error loading data"
        )}</div>`
      );
    }
  }

  await load();
}
