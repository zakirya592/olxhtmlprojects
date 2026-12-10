import { endpoints } from "../api.js";
import {
  escapeHtml,
  getQueryParam,
  imageLiveUrl,
  getActiveProductsSorted,
} from "../utils.js";
import {
  renderProductCard,
  readCategoryForListing,
  storeCategoryForListing,
  sortProducts,
  categoryUrl,
} from "../products.js";
import { setMeta, breadcrumbJsonLd } from "../seo.js";
import { SITE_NAME, SITE_ORIGIN } from "../config.js";

function ensureRoot() {
  let main = document.querySelector("main.site-main");
  if (!main) {
    main = document.createElement("main");
    main.className = "site-main";
    document.getElementById("site-header-root")?.after(main);
  }
  return main;
}

function skeletonCards(n = 4) {
  return Array.from({ length: n })
    .map(
      () => `<div class="mpv-card mpv-skeleton-card" aria-hidden="true">
        <div class="mpv-skeleton-block mpv-skeleton-block--img"></div>
        <div class="mpv-skeleton-block mpv-skeleton-block--line"></div>
        <div class="mpv-skeleton-block mpv-skeleton-block--line short"></div>
        <div class="mpv-skeleton-block mpv-skeleton-block--btn"></div>
      </div>`
    )
    .join("");
}

async function fetchRatings(products) {
  const meta = {};
  await Promise.all(
    (products || []).map(async (p) => {
      if (!p?._id) return;
      try {
        const res = await endpoints.comments(p._id);
        const comments = Array.isArray(res) ? res : res?.comments || [];
        const total = comments.reduce((a, c) => a + (Number(c.rating) || 0), 0);
        meta[p._id] = {
          avg: comments.length ? total / comments.length : 0,
          count: comments.length,
        };
      } catch {
        meta[p._id] = { avg: 0, count: 0 };
      }
    })
  );
  return meta;
}

export default async function initCategory() {
  const main = ensureRoot();
  let cat = readCategoryForListing();
  let id =
    getQueryParam("id") ||
    cat?.category?._id ||
    cat?._id ||
    cat?.categoryId ||
    "";
  let name =
    getQueryParam("name") ||
    cat?.category?.name ||
    cat?.name ||
    "Products";

  main.innerHTML = `<section class="mpv-page" dir="ltr"><div class="mpv-container"><div class="mpv-grid">${skeletonCards()}</div></div></section>`;

  // Resolve category id from name when landing via /moreproduct.html?name=…
  let categoryGroups = [];
  try {
    categoryGroups = await endpoints.categoryProducts().catch(() => []);
    if (!Array.isArray(categoryGroups)) categoryGroups = [];
  } catch {
    categoryGroups = [];
  }

  if (!id && name && name !== "Products") {
    const match = categoryGroups.find(
      (g) =>
        String(g?.category?.name || g?.name || "").toLowerCase() ===
        String(name).toLowerCase()
    );
    if (match) {
      id = match.category?._id || match._id || "";
      name = match.category?.name || match.name || name;
      cat = match;
      storeCategoryForListing(match);
    }
  }

  if (!cat && id) {
    cat = { _id: id, name, category: { _id: id, name } };
    storeCategoryForListing(cat);
  }

  const canonical = `${SITE_ORIGIN}/moreproduct.html?name=${encodeURIComponent(name)}&id=${encodeURIComponent(id || "")}`;
  setMeta({
    title: `${name} | ${SITE_NAME}`,
    description: `Browse ${name} listings for sale on ${SITE_NAME} marketplace.`,
    canonical,
    jsonLd: breadcrumbJsonLd([
      { name: "Home", url: `${SITE_ORIGIN}/` },
      { name, url: canonical },
    ]),
  });

  if (!id) {
    main.innerHTML = `<section class="mpv-page" dir="ltr"><div class="mpv-container empty-state"><p>Select a category from the home page.</p><a class="mpv-breadcrumb-home" href="/">Home</a></div></section>`;
    return;
  }

  // Category details for banner (image / banner / icon)
  let categoryDetails = cat?.category || cat || null;
  try {
    const list = await endpoints.categories().catch(() => []);
    const cats = Array.isArray(list) ? list : list?.data || [];
    const found = cats.find((c) => c._id === id && (c.status === 1 || c.status == null));
    if (found) categoryDetails = found;
  } catch {
    /* ignore */
  }

  const bannerRaw =
    categoryDetails?.image ||
    categoryDetails?.banner ||
    cat?.category?.image ||
    cat?.category?.banner ||
    categoryDetails?.icon ||
    cat?.category?.icon ||
    "";
  const bannerSrc = bannerRaw
    ? String(bannerRaw).startsWith("http")
      ? bannerRaw
      : imageLiveUrl(bannerRaw)
    : "";

  const productsByName = categoryGroups.map((item) => ({
    name: item.category?.name || item.name,
    count: Array.isArray(item.products) ? item.products.length : 0,
    id: item,
  }));
  const currentMeta = productsByName.find((c) => c.name === name);
  const currentCategoryCount = currentMeta?.count || 0;
  const allProductsCount = productsByName.reduce((a, c) => a + (c.count || 0), 0);
  const productsById = Object.fromEntries(
    (currentMeta?.id?.products || []).map((p) => [p._id, p])
  );

  let limit = 10;
  let products = [];
  let ratingMeta = {};
  let sortBy = "default";
  let viewMode = "grid";
  let filtersOpen = false;
  let hasMore = true;
  let loading = true;
  let loadingMore = false;
  let showAllCats = false;

  function mergeUsers(list) {
    return (list || []).map((p) => {
      const u = p.User ?? p.user;
      const populated =
        u && typeof u === "object" && (u.username || u.name);
      if (populated) return p;
      const fromCat = productsById[p._id];
      const merged = fromCat?.User ?? fromCat?.user;
      if (merged && typeof merged === "object") return { ...p, User: merged };
      return p;
    });
  }

  async function load({ append = false } = {}) {
    if (append) loadingMore = true;
    else loading = true;
    if (!append) render();

    try {
      const data = await endpoints.productsByCategoryId(id, 1, limit);
      const raw = Array.isArray(data?.data)
        ? data.data
        : Array.isArray(data?.products)
          ? data.products
          : Array.isArray(data)
            ? data
            : [];
      const list = getActiveProductsSorted(raw);
      // Keep prior products if a load-more response is empty/malformed
      if (list.length || !append) {
        products = mergeUsers(list);
        const needRatings = products.filter((p) => !ratingMeta[p._id]);
        if (needRatings.length) {
          ratingMeta = { ...ratingMeta, ...(await fetchRatings(needRatings)) };
        }
      }
      if (data?.pagination) {
        hasMore = Boolean(data.pagination.hasNextPage);
      } else {
        hasMore = list.length >= limit;
      }
    } catch (e) {
      if (!append) {
        main.innerHTML = `<section class="mpv-page"><div class="mpv-container empty-state"><p>${escapeHtml(
          e.message
        )}</p></div></section>`;
        return;
      }
    } finally {
      loading = false;
      loadingMore = false;
      render();
    }
  }

  function sortedList() {
    if (sortBy === "rating") {
      return [...products].sort(
        (a, b) =>
          (ratingMeta[b._id]?.avg || 0) - (ratingMeta[a._id]?.avg || 0)
      );
    }
    return sortProducts(products, sortBy);
  }

  function goCategory(meta) {
    if (!meta?.id) return;
    storeCategoryForListing(meta.id);
    window.location.href = categoryUrl({
      _id: meta.id.category?._id || meta.id._id,
      name: meta.name,
      category: meta.id.category || { _id: meta.id.category?._id, name: meta.name },
    });
  }

  function render() {
    const sorted = sortedList();
    const count = sorted.length;
    const displayCount = currentCategoryCount || count;

    main.innerHTML = `
    <section class="mpv-page" dir="ltr">
      <div class="mpv-container">
        <nav class="mpv-breadcrumb" aria-label="Breadcrumb">
          <a class="mpv-breadcrumb-home" href="/">Home</a>
          <span class="mpv-breadcrumb-sep">/</span>
          <span class="mpv-breadcrumb-current">${escapeHtml(name)}</span>
        </nav>

        <div class="mpv-layout">
          <button type="button" class="mpv-filter-trigger" id="mpv-open-filters" aria-expanded="${filtersOpen}" aria-controls="mpv-filter-panel">
            <span class="mpv-filter-trigger__icon" aria-hidden="true">◧</span>
            <span>Filters</span>
            ${name ? `<span class="mpv-filter-trigger__pill">${escapeHtml(name)}</span>` : ""}
          </button>
          ${filtersOpen ? `<div class="mpv-filter-backdrop" id="mpv-backdrop" role="presentation" aria-hidden="true"></div>` : ""}
          <aside class="mpv-sidebar ${filtersOpen ? "mpv-sidebar--open" : ""}" id="mpv-filter-panel">
            <div class="mpv-sidebar-mobile-bar">
              <span class="mpv-sidebar-mobile-title">Refine by</span>
              <div class="mpv-sidebar-mobile-actions">
                <button type="button" class="mpv-clear" id="mpv-clear">Clear All</button>
                <button type="button" class="mpv-sidebar-close" id="mpv-close-filters" aria-label="Close filters">×</button>
              </div>
            </div>
            <div class="mpv-sidebar-head">
              <div class="mpv-sidebar-title">Refine by</div>
              <button type="button" class="mpv-clear" id="mpv-clear-2">Clear All</button>
            </div>
            <div class="mpv-filter-block">
              <div class="mpv-filter-label">Filter</div>
              <div class="mpv-chip-row">
                <span class="mpv-chip">${escapeHtml(name)}
                  <button type="button" class="mpv-chip-x" id="mpv-chip-x" aria-label="Remove filter">×</button>
                </span>
              </div>
            </div>
            <div class="mpv-filter-block">
              <div class="mpv-filter-header"><span>Categories</span><span class="mpv-collapse">-</span></div>
              <div class="mpv-filter-items mpv-cat-items">
                <div class="mpv-cat-item"><span class="mpv-cat-plus">-</span><span class="mpv-cat-text">All Categories (${allProductsCount})</span></div>
                ${
                  showAllCats
                    ? productsByName
                        .map(
                          (c) =>
                            `<button type="button" class="mpv-cat-item" data-cat-name="${escapeHtml(c.name)}">
                              <span class="mpv-cat-plus">${c.name === name ? "+" : "+"}</span>
                              <span class="mpv-cat-text ${c.name === name ? "mpv-cat-text--active" : ""}">${escapeHtml(c.name)} (${c.count})</span>
                            </button>`
                        )
                        .join("")
                    : `<div class="mpv-cat-item"><span class="mpv-cat-plus">+</span><span class="mpv-cat-text mpv-cat-text--active">${escapeHtml(name)} (${displayCount})</span></div>`
                }
                <button type="button" class="mpv-lessmore" id="mpv-lessmore">${showAllCats ? "Less" : "Less More"}</button>
              </div>
            </div>
          </aside>

          <div class="mpv-main">
            <div class="mpv-header"><h1 class="mpv-title">${escapeHtml(name)}</h1></div>
            <div class="mpv-banner">
              ${
                bannerSrc
                  ? `<img class="mpv-banner-img" src="${escapeHtml(bannerSrc)}" alt="${escapeHtml(name)} category banner" />`
                  : `<div class="mpv-banner-fallback" aria-hidden="true"><span class="mpv-banner-fallback__label">${escapeHtml(name)}</span></div>`
              }
              <div class="mpv-banner-overlay" aria-hidden="true">
                <span class="mpv-banner-overlay__title">${escapeHtml(name)}</span>
                ${displayCount ? `<span class="mpv-banner-overlay__count">${displayCount} products</span>` : ""}
              </div>
            </div>

            <div class="mpv-toolbar">
              <div class="mpv-results">1-${count} of ${count} Results</div>
              <div class="mpv-toolbar-right">
                <div class="mpv-sort">
                  <label class="mpv-sort-label" for="mpv-sort-select">Sort by:</label>
                  <select id="mpv-sort-select" class="mpv-select">
                    <option value="default">Default</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                    <option value="name-asc">Name: A to Z</option>
                    <option value="name-desc">Name: Z to A</option>
                    <option value="rating">Top Rated</option>
                  </select>
                </div>
                <div class="mpv-view-icons">
                  <button type="button" class="mpv-view-btn ${viewMode === "grid" ? "mpv-view-btn--active" : ""}" data-view="grid" aria-label="Grid view" aria-pressed="${viewMode === "grid"}"><span class="mpv-view-icon" aria-hidden="true">▦</span></button>
                  <button type="button" class="mpv-view-btn ${viewMode === "list" ? "mpv-view-btn--active" : ""}" data-view="list" aria-label="List view" aria-pressed="${viewMode === "list"}"><span class="mpv-view-icon" aria-hidden="true">≡</span></button>
                </div>
              </div>
            </div>

            <div class="mpv-grid ${viewMode === "list" ? "mpv-grid--list" : ""}" id="product-grid">
              ${
                loading
                  ? skeletonCards(4)
                  : sorted.length
                    ? sorted
                        .map((p) =>
                          renderProductCard(p, {
                            ratingAverage: ratingMeta[p._id]?.avg || 0,
                            reviewCount: ratingMeta[p._id]?.count || 0,
                          })
                        )
                        .join("")
                    : `<div>No products available</div>`
              }
            </div>
            ${
              !loading && hasMore && sorted.length
                ? `<div id="infinite-sentinel" class="mpv-load-more" aria-hidden="true">
                    <div class="mpv-load-spinner" ${loadingMore ? "" : 'style="opacity:0"'}></div>
                  </div>`
                : ""
            }
          </div>
        </div>
      </div>
    </section>`;

    bind();
  }

  function bind() {
    const select = document.getElementById("mpv-sort-select");
    if (select) {
      select.value = sortBy;
      select.addEventListener("change", () => {
        sortBy = select.value;
        render();
      });
    }

    main.querySelectorAll("[data-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        viewMode = btn.dataset.view;
        render();
      });
    });

    const openFilters = () => {
      filtersOpen = true;
      document.body.style.overflow = "hidden";
      render();
    };
    const closeFilters = () => {
      filtersOpen = false;
      document.body.style.overflow = "";
      render();
    };
    document.getElementById("mpv-open-filters")?.addEventListener("click", openFilters);
    document.getElementById("mpv-close-filters")?.addEventListener("click", closeFilters);
    document.getElementById("mpv-backdrop")?.addEventListener("click", closeFilters);
    document.getElementById("mpv-clear")?.addEventListener("click", () => (window.location.href = "/"));
    document.getElementById("mpv-clear-2")?.addEventListener("click", () => (window.location.href = "/"));
    document.getElementById("mpv-chip-x")?.addEventListener("click", () => (window.location.href = "/"));
    document.getElementById("mpv-lessmore")?.addEventListener("click", () => {
      showAllCats = !showAllCats;
      render();
    });

    main.querySelectorAll("[data-cat-name]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const meta = productsByName.find((c) => c.name === btn.dataset.catName);
        if (meta) goCategory(meta);
      });
    });

    const onKey = (e) => {
      if (e.key === "Escape" && filtersOpen) closeFilters();
    };
    window.addEventListener("keydown", onKey, { once: true });

    const sentinel = document.getElementById("infinite-sentinel");
    if (sentinel && hasMore && !loading) {
      const io = new IntersectionObserver(
        async (entries) => {
          if (entries[0].isIntersecting && !loadingMore) {
            io.disconnect();
            limit += 10;
            await load({ append: true });
          }
        },
        { rootMargin: "300px" }
      );
      io.observe(sentinel);
    }
  }

  await load();
}
