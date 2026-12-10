import {
  escapeHtml,
  formatProductPriceDisplay,
  formatProductOldPriceDisplay,
  productHasSalePrice,
  productDiscountPercent,
  productImage,
  getActiveProductsSorted,
  parsePriceNumber,
  imageLiveUrl,
} from "./utils.js";

export function productUrl(product) {
  const id = product?._id || product?.id || "";
  return `/Singleitem.html?id=${encodeURIComponent(id)}`;
}

export function categoryUrl(category) {
  const name = encodeURIComponent(
    category?.name || category?.category?.name || category?.title || "category"
  );
  const id = category?._id || category?.category?._id || category?.categoryId || "";
  return `/moreproduct.html?name=${name}&id=${encodeURIComponent(id)}`;
}

function sellerInfo(product) {
  const rawUser = product?.User ?? product?.user;
  const user = rawUser && typeof rawUser === "object" ? rawUser : null;
  const name =
    user?.username ||
    user?.name ||
    (typeof product?.username === "string" ? product.username : null) ||
    (typeof product?.sellerName === "string" ? product.sellerName : null) ||
    "Store";
  const img = user?.image
    ? user.image.startsWith("http")
      ? user.image
      : imageLiveUrl(user.image)
    : "";
  return { name, img };
}

function starsHtml(avg = 0) {
  const full = Math.round(Number(avg) || 0);
  let html = "";
  for (let i = 1; i <= 5; i++) {
    html += `<span class="${i <= full ? "pcard__star" : "pcard__star pcard__star--empty"}">★</span>`;
  }
  return html;
}

function truncateTitle(raw, maxChars) {
  const full = String(raw || "Product").trim();
  if (!maxChars || full.length <= maxChars) return full;
  return `${full.slice(0, maxChars)}…`;
}

/** Motta-style product card (matches React ProductCarouselCard) */
export function renderProductCard(
  product,
  {
    ratingAverage = 0,
    reviewCount = 0,
    titleMaxChars = null,
    // Horizontal carousels break native image lazy-load — prefer eager there
    imageLoading = "lazy",
  } = {}
) {
  const img = productImage(product);
  const price = formatProductPriceDisplay(product);
  const old = productHasSalePrice(product)
    ? formatProductOldPriceDisplay(product)
    : "";
  const discount = productDiscountPercent(product);
  const hot = Boolean(product?.isHot ?? product?.hot ?? product?.featured);
  const fullTitle = product?.name || product?.title || "Product";
  const title = escapeHtml(truncateTitle(fullTitle, titleMaxChars));
  const titleAttr = escapeHtml(fullTitle);
  const id = product?._id || "";
  const seller = sellerInfo(product);
  const loadingAttr =
    imageLoading === "eager" ? 'loading="eager"' : 'loading="lazy"';

  return `
  <a href="${productUrl(product)}" class="pcard group" data-product-id="${escapeHtml(id)}">
    <div class="pcard__image-wrap">
      ${
        discount != null || hot
          ? `<div class="pcard__badges">${
              discount != null
                ? `<span class="pcard__badge pcard__badge--discount">−${discount}%</span>`
                : ""
            }${hot ? `<span class="pcard__badge pcard__badge--hot">Hot</span>` : ""}</div>`
          : ""
      }
      <img class="pcard__img" src="${escapeHtml(img)}" alt="${titleAttr}" ${loadingAttr} decoding="async" width="220" height="220" />
    </div>
    <h3 class="pcard__title" title="${titleAttr}">${title}</h3>
    <div class="pcard__rating">${starsHtml(ratingAverage)}<span class="pcard__reviews">(${reviewCount})</span></div>
    <div class="pcard__price-row">
      <span class="pcard__price">${escapeHtml(price)}</span>
      ${old ? `<span class="pcard__price-old">${escapeHtml(old)}</span>` : ""}
    </div>
    <div class="pcard__vendor">
      ${
        seller.img
          ? `<img src="${escapeHtml(seller.img)}" alt="" width="22" height="22" style="border-radius:50%;object-fit:cover" />`
          : `<span class="pcard__avatar">${escapeHtml(
              (seller.name || "S").charAt(0).toUpperCase()
            )}</span>`
      }
      <span class="pcard__vendor-name">${escapeHtml(seller.name)}</span>
    </div>
  </a>`;
}

export function sortProducts(products, mode = "default") {
  const list = [...(products || [])];
  switch (mode) {
    case "price-asc":
      return list.sort(
        (a, b) => parsePriceNumber(a.price) - parsePriceNumber(b.price)
      );
    case "price-desc":
      return list.sort(
        (a, b) => parsePriceNumber(b.price) - parsePriceNumber(a.price)
      );
    case "name-asc":
      return list.sort((a, b) =>
        String(a.name || "").localeCompare(String(b.name || ""))
      );
    case "name-desc":
      return list.sort((a, b) =>
        String(b.name || "").localeCompare(String(a.name || ""))
      );
    case "rating":
      return list.sort(
        (a, b) => (b.avgRating || b.rating || 0) - (a.avgRating || a.rating || 0)
      );
    default:
      return getActiveProductsSorted(list).length
        ? getActiveProductsSorted(list)
        : list;
  }
}

export function storeCategoryForListing(category) {
  // Match React shape when possible: { category: { name, _id }, products: [] }
  const normalized =
    category?.category
      ? category
      : {
          category: {
            _id: category?._id,
            name: category?.name,
          },
          _id: category?._id,
          name: category?.name,
          products: category?.products || [],
        };
  sessionStorage.setItem("productmore", JSON.stringify(normalized));
}

export function readCategoryForListing() {
  try {
    const raw = JSON.parse(sessionStorage.getItem("productmore") || "null");
    if (!raw) return null;
    if (raw.category) {
      return {
        _id: raw.category._id || raw._id,
        name: raw.category.name || raw.name,
        ...raw,
      };
    }
    return raw;
  } catch {
    return null;
  }
}

export function storeSellerForListing(seller) {
  sessionStorage.setItem("productlist", JSON.stringify(seller));
}

export function readSellerForListing() {
  try {
    return JSON.parse(sessionStorage.getItem("productlist") || "null");
  } catch {
    return null;
  }
}

export function addToCompare(productId) {
  let list = [];
  try {
    list = JSON.parse(localStorage.getItem("compareProducts") || "[]");
  } catch {
    list = [];
  }
  if (list.includes(productId)) return list;
  if (list.length >= 4) list.shift();
  list.push(productId);
  localStorage.setItem("compareProducts", JSON.stringify(list));
  return list;
}
