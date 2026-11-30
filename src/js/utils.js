import { BASE_URL } from "./config.js";

export function imageLiveUrl(documentPath) {
  if (typeof documentPath !== "string" || !documentPath) return null;
  if (documentPath.startsWith("https://") || documentPath.startsWith("http://")) {
    return documentPath;
  }
  let cleanedPath = documentPath.replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
  return `${BASE_URL.replace(/\/+$/, "")}/${cleanedPath}`;
}

export function productImage(product) {
  const img =
    product?.images?.[0] ||
    product?.image ||
    (Array.isArray(product?.images) ? product.images[0] : null);
  return imageLiveUrl(img) || "/assets/images/imagecard.webp";
}

export function parsePriceNumber(value) {
  if (value === undefined || value === null || value === "") return NaN;
  const s = String(value).replace(/,/g, "").replace(/[^\d.-]/g, "").trim();
  if (s === "") return NaN;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

export function getProductCurrencySymbol(product) {
  const c = product?.currency;
  if (c == null || String(c).trim() === "") return "₨";
  return String(c).trim();
}

export function formatPriceAmount(value) {
  if (value === undefined || value === null || value === "") return "";
  const n = parsePriceNumber(value);
  if (Number.isNaN(n)) return String(value).trim();
  return n.toLocaleString("en-PK");
}

export function formatProductPriceDisplay(product) {
  const sym = getProductCurrencySymbol(product);
  const amt = formatPriceAmount(product?.price);
  if (!amt) return sym ? `${sym} ` : "";
  return `${sym} ${amt}`.trim();
}

export function formatProductOldPriceDisplay(product) {
  const sym = getProductCurrencySymbol(product);
  const old = product?.originalPrice ?? product?.oldPrice;
  const amt = formatPriceAmount(old);
  if (!amt) return "";
  return `${sym} ${amt}`.trim();
}

export function productHasSalePrice(product) {
  const price = product?.price;
  const old = product?.originalPrice ?? product?.oldPrice;
  if (old == null || price == null) return false;
  const a = parsePriceNumber(price);
  const b = parsePriceNumber(old);
  if (Number.isNaN(a) || Number.isNaN(b)) return false;
  return b > a;
}

export function productDiscountPercent(product) {
  if (!productHasSalePrice(product)) return null;
  const p = parsePriceNumber(product?.price);
  const o = parsePriceNumber(product?.originalPrice ?? product?.oldPrice);
  if (Number.isNaN(p) || Number.isNaN(o) || o <= 0) return null;
  return Math.max(1, Math.round((1 - p / o) * 100));
}

function getProductTimestamp(product) {
  const date = product?.createdAt || product?.updatedAt;
  if (date) {
    const ts = new Date(date).getTime();
    if (!Number.isNaN(ts)) return ts;
  }
  const id = product?._id;
  if (typeof id === "string" && /^[a-f0-9]{24}$/i.test(id)) {
    return parseInt(id.substring(0, 8), 16) * 1000;
  }
  return 0;
}

export function isActiveProduct(product) {
  return String(product?.status || "").toLowerCase() === "active";
}

export function sortProductsByLatest(products) {
  if (!Array.isArray(products)) return [];
  return [...products].sort(
    (a, b) => getProductTimestamp(b) - getProductTimestamp(a)
  );
}

export function getActiveProductsSorted(products) {
  return sortProductsByLatest((products || []).filter(isActiveProduct));
}

export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function stripHtml(html) {
  const tmp = document.createElement("div");
  tmp.innerHTML = html || "";
  return tmp.textContent || tmp.innerText || "";
}

export function debounce(fn, ms = 300) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

export function qs(sel, root = document) {
  return root.querySelector(sel);
}

export function qsa(sel, root = document) {
  return [...root.querySelectorAll(sel)];
}

export function syncDocumentDirectionFromStorage() {
  const rtl = localStorage.getItem("motta-rtl") === "1";
  document.documentElement.classList.toggle("directionrtl", rtl);
  document.documentElement.classList.toggle("directionltr", !rtl);
}

export function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

export function pathParam(index = 0) {
  const parts = window.location.pathname.split("/").filter(Boolean);
  return parts[index] || "";
}

/** Extract id from /Singleitem/:id or ?id= */
export function getProductIdFromUrl() {
  const q = getQueryParam("id");
  if (q) return q;
  const parts = window.location.pathname.split("/").filter(Boolean);
  const idx = parts.findIndex((p) => p.toLowerCase() === "singleitem");
  if (idx >= 0 && parts[idx + 1]) return parts[idx + 1];
  if (parts[0] === "products" && parts[1] && parts[1] !== "index.html") {
    return parts[1].replace(/\.html$/, "");
  }
  return "";
}

export function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}