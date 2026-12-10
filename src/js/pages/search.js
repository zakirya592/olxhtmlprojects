import { endpoints } from "../api.js";
import { getQueryParam, escapeHtml, getActiveProductsSorted } from "../utils.js";
import { renderProductCard } from "../products.js";
import { setMeta } from "../seo.js";
import { SITE_NAME, SITE_ORIGIN } from "../config.js";

export default async function initSearch() {
  const q = getQueryParam("q") || sessionStorage.getItem("searchQuery") || "";
  const canonical = q
    ? `${SITE_ORIGIN}/search-results.html?q=${encodeURIComponent(q)}`
    : `${SITE_ORIGIN}/search-results.html`;
  setMeta({
    title: q ? `Search: ${q} | ${SITE_NAME}` : `Search | ${SITE_NAME}`,
    description: q
      ? `Search results for ${q} on ${SITE_NAME}.`
      : `Search ads on ${SITE_NAME} marketplace.`,
    canonical,
  });

  const main = document.querySelector("main.site-main");
  main.innerHTML = `<div class="home-shell"><div class="loading-spinner"></div></div>`;

  let results = [];
  try {
    const cached = sessionStorage.getItem("searchResults");
    if (cached && sessionStorage.getItem("searchQuery") === q) {
      results = JSON.parse(cached);
    } else if (q) {
      results = (await endpoints.searchProduct(q)) || [];
      sessionStorage.setItem("searchResults", JSON.stringify(results));
      sessionStorage.setItem("searchQuery", q);
    }
  } catch (e) {
    main.innerHTML = `<div class="home-shell empty-state"><p>${escapeHtml(e.message)}</p></div>`;
    return;
  }

  const list = Array.isArray(results) ? results : [];
  let relatedHtml = "";
  try {
    const cats = [
      ...new Set(
        list
          .slice(0, 3)
          .map((p) => p.Category?._id || p.Category)
          .filter(Boolean)
      ),
    ];
    const related = [];
    for (const cid of cats.slice(0, 3)) {
      const r = await endpoints.productsByCategory(cid).catch(() => []);
      related.push(...getActiveProductsSorted(r || []).slice(0, 4));
    }
    const uniq = [...new Map(related.map((p) => [p._id, p])).values()].slice(0, 8);
    if (uniq.length) {
      relatedHtml = `<section class="home-cat-section" style="margin-top:2rem">
        <div class="home-cat-head"><h2 class="home-cat-title">Related</h2></div>
        <div class="mpv-grid">${uniq.map((p) => renderProductCard(p)).join("")}</div>
      </section>`;
    }
  } catch {
    /* ignore */
  }

  main.innerHTML = `
    <div class="home-shell" style="padding-top:1rem;padding-bottom:2rem">
      <nav class="mpv-breadcrumb" aria-label="Breadcrumb">
        <a class="mpv-breadcrumb-home" href="/">Home</a>
        <span class="mpv-breadcrumb-sep">/</span>
        <span class="mpv-breadcrumb-current">Search</span>
      </nav>
      <div class="mpv-header">
        <h1 class="mpv-title">Results for “${escapeHtml(q)}”</h1>
      </div>
      <div class="mpv-toolbar" style="margin-bottom:1rem">
        <div class="mpv-results">${list.length} Results</div>
      </div>
      <div class="mpv-grid">
        ${
          list.length
            ? list.map((p) => renderProductCard(p)).join("")
            : "<p class='empty-state'>No products found.</p>"
        }
      </div>
      ${relatedHtml}
    </div>`;
}