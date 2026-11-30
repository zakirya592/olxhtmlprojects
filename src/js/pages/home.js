import { endpoints } from "../api.js";
import { imageLiveUrl, escapeHtml, stripHtml } from "../utils.js";
import {
  renderProductCard,
  storeCategoryForListing,
  categoryUrl,
} from "../products.js";
import { getActiveProductsSorted, sortProductsByLatest } from "../utils.js";
import { getMainSlideCopy } from "../heroContent.js";
import { setMeta } from "../seo.js";
import { SITE_NAME } from "../config.js";

function ensureRoot() {
  let main = document.querySelector("main.site-main");
  if (!main) {
    main = document.createElement("main");
    main.className = "site-main";
    document.getElementById("site-header-root")?.after(main);
  }
  return main;
}

function isDealsName(name) {
  return /^deals$/i.test(String(name || "").trim());
}

function buildDisplayList(categories) {
  const list = [...categories];
  const dealsIdx = list.findIndex((c) => isDealsName(c.name));
  if (dealsIdx > 0) {
    const [d] = list.splice(dealsIdx, 1);
    list.unshift(d);
  } else if (dealsIdx === -1) {
    list.unshift({
      _id: "__synthetic_deals__",
      name: "Deals",
      isSyntheticDeals: true,
    });
  }
  return list;
}

function pickRandom(list, count) {
  if (!Array.isArray(list) || !list.length) return [];
  const shuffled = [...list];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, count);
}

function cleanDescription(text) {
  const plain = stripHtml(text || "");
  return plain
    .replace(/^\*?\s*product\s*name\s*\*?\s*:\s*/i, "")
    .replace(/^\s*product\s*name\s*:\s*/i, "")
    .replace(/\*?\s*product\s*description\s*\*?\s*:\s*/i, "")
    .trim();
}

const heroChevronLeft = `<svg width="11" height="18" viewBox="0 0 11 18" aria-hidden="true"><path d="M8.5 1.5L2.5 9l6 7.5" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const heroChevronRight = `<svg width="11" height="18" viewBox="0 0 11 18" aria-hidden="true"><path d="M2.5 1.5l6 7.5-6 7.5" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function renderHero(sliders, sideProducts) {
  const active = (sliders || []).filter((s) => s.status === 1);
  const showSide = sideProducts.length > 0;

  const slides =
    active.length > 0
      ? active
          .map((s, i) => {
            const copy = getMainSlideCopy(s, i);
            const src = s.image?.startsWith?.("http")
              ? s.image
              : imageLiveUrl(s.image);
            const url = s.url || "#";
            return `<div class="hero-slide ${i === 0 ? "is-active" : ""}" data-i="${i}">
              <div class="hero-motta-slide">
                <div class="hero-motta-slide__copy">
                  <span class="hero-motta-slide__label">${escapeHtml(copy.label)}</span>
                  <h2 class="hero-motta-slide__title">${escapeHtml(copy.title)}</h2>
                  <p class="hero-motta-slide__desc">${escapeHtml(cleanDescription(copy.description).slice(0, 160))}</p>
                  <a class="hero-motta-slide__cta" href="${escapeHtml(url)}" ${url.startsWith("http") ? 'target="_blank" rel="noopener"' : ""}>Shop Now</a>
                </div>
                <div class="hero-motta-slide__media">
                  <img src="${escapeHtml(src || "")}" alt="" ${i === 0 ? "" : 'loading="lazy"'} />
                </div>
              </div>
            </div>`;
          })
          .join("")
      : `<div class="hero-slide is-active hero-slide--empty"><div class="hero-motta-slide"><div class="hero-motta-slide__copy"><h2 class="hero-motta-slide__title">Welcome to ${SITE_NAME}</h2></div></div></div>`;

  const dots = active
    .map(
      (_, i) =>
        `<button type="button" class="${i === 0 ? "is-active" : ""}" data-dot="${i}" aria-label="Slide ${i + 1}"></button>`
    )
    .join("");

  const side = sideProducts
    .map((p) => {
      const img = p.images?.[0]
        ? String(p.images[0]).startsWith("http")
          ? p.images[0]
          : imageLiveUrl(p.images[0])
        : "";
      const desc = cleanDescription(
        p.description || p.shortDescription || ""
      ).slice(0, 90);
      return `<button type="button" class="hero-motta-side-card" data-product-id="${escapeHtml(
        p._id
      )}" data-product='${escapeHtml(JSON.stringify(p))}'>
        <div class="hero-motta-side-card__text">
          <span class="hero-side-cat">${escapeHtml(p.__categoryName || "Featured")}</span>
          <strong class="hero-side-title">${escapeHtml(p.name || "Featured Product")}</strong>
          <p class="hero-side-desc">${escapeHtml(
            desc || "Explore this product and discover more details."
          )}</p>
          <span class="hero-motta-shop-link">Shop Now</span>
        </div>
        <div class="hero-motta-side-card__img">${img ? `<img src="${escapeHtml(img)}" alt="" loading="lazy" />` : ""}</div>
      </button>`;
    })
    .join("");

  return `
  <section class="hero-motta-wrap">
    <div class="hero-motta-grid ${showSide ? "hero-motta-grid--with-side" : ""}">
      <div class="hero-motta-main">
        <div class="hero-swiper-wrap" id="hero">
          ${slides}
          ${
            active.length > 1
              ? `<button type="button" class="hero-motta-arrow hero-motta-arrow--prev" data-dir="-1" aria-label="Previous">${heroChevronLeft}</button>
                 <button type="button" class="hero-motta-arrow hero-motta-arrow--next" data-dir="1" aria-label="Next">${heroChevronRight}</button>
                 <div class="hero-dots">${dots}</div>`
              : ""
          }
        </div>
      </div>
      ${showSide ? `<div class="hero-motta-side">${side}</div>` : ""}
    </div>
  </section>`;
}

function bindHero(root) {
  const wrap = root.querySelector("#hero");
  if (!wrap) return;
  const slides = [...wrap.querySelectorAll(".hero-slide")];
  const dots = [...wrap.querySelectorAll("[data-dot]")];
  let i = 0;
  const show = (n) => {
    if (!slides.length) return;
    i = (n + slides.length) % slides.length;
    slides.forEach((s, idx) => s.classList.toggle("is-active", idx === i));
    dots.forEach((d, idx) => d.classList.toggle("is-active", idx === i));
  };
  dots.forEach((d) => d.addEventListener("click", () => show(Number(d.dataset.dot))));
  wrap.querySelectorAll("[data-dir]").forEach((btn) => {
    btn.addEventListener("click", () => show(i + Number(btn.dataset.dir)));
  });
  if (slides.length > 1) setInterval(() => show(i + 1), 5500);

  root.querySelectorAll(".hero-motta-side-card[data-product-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.productId;
      try {
        const raw = btn.getAttribute("data-product");
        if (raw) localStorage.setItem("singleproduct", raw);
      } catch {
        /* ignore */
      }
      window.location.href = `/Singleitem.html?id=${encodeURIComponent(id)}`;
    });
  });
}

function renderShopByCategory(categories) {
  const display = buildDisplayList(categories);
  if (!display.length) return "";

  const items = display
    .map((item, idx) => {
      const isDeals = item.isSyntheticDeals || isDealsName(item.name);
      const img = item.icon || item.image;
      const src = img
        ? String(img).startsWith("http")
          ? img
          : imageLiveUrl(img)
        : "";
      return `<button type="button" class="shop-cat-item" data-cat-name="${escapeHtml(item.name)}" data-synthetic="${isDeals && item.isSyntheticDeals ? "1" : "0"}">
        <span class="shop-cat-circle ${idx === 0 || isDeals ? "shop-cat-circle--deals" : "shop-cat-circle--default"}">
          ${
            isDeals && !src
              ? `<span class="shop-cat-deals-text">Deals</span>`
              : src
                ? `<img src="${escapeHtml(src)}" alt="" loading="lazy" />`
                : `<span class="shop-cat-deals-text">${escapeHtml((item.name || "?").slice(0, 1))}</span>`
          }
        </span>
        <span class="shop-cat-label">${escapeHtml(item.name)}</span>
      </button>`;
    })
    .join("");

  return `
  <section id="shop-by-category" class="shop-cat-section">
    <div class="shop-cat-header">
      <h2 class="shop-cat-title">Shop by Category</h2>
      <button type="button" class="shop-cat-see-all" id="see-all-cats">See all</button>
    </div>
    <div class="shop-cat-row">${items}</div>
  </section>`;
}

const chevronLeft = `<svg class="home-cat-chevron" width="11" height="18" viewBox="0 0 11 18" aria-hidden="true"><path d="M8.5 1.5L2.5 9l6 7.5" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const chevronRight = `<svg class="home-cat-chevron" width="11" height="18" viewBox="0 0 11 18" aria-hidden="true"><path d="M2.5 1.5l6 7.5-6 7.5" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function slidesPerView() {
  const w = window.innerWidth;
  if (w >= 1024) return 5;
  if (w >= 768) return 4;
  return 2;
}

function renderCarousels(categories) {
  return categories
    .map((group, idx) => {
      const cat = group.category || group;
      const name = cat?.name || group.name || "Products";
      const products = getActiveProductsSorted(
        sortProductsByLatest(group.products || [])
      ).slice(0, 12);
      if (!products.length) return "";
      const payload = {
        ...group,
        category: cat,
        _id: cat?._id || group._id,
        name,
      };
      return `
      <section class="home-cat-section" data-carousel="${idx}">
        <div class="home-cat-head">
          <h2 class="home-cat-title">${escapeHtml(name)}</h2>
          <button type="button" class="home-cat-viewmore" data-cat='${escapeHtml(
            JSON.stringify(payload)
          )}'>View more</button>
        </div>
        <div class="home-cat-panel">
          <div class="home-cat-swiper-wrap">
            <button type="button" class="home-cat-nav home-cat-nav--prev" data-carousel-prev="${idx}" aria-label="Previous products">${chevronLeft}</button>
            <div class="home-cat-track" id="carousel-track-${idx}">
              ${products
                .map(
                  (p) =>
                    `<div class="home-cat-slide-card">${renderProductCard(p, {
                      titleMaxChars: 50,
                    })}</div>`
                )
                .join("")}
            </div>
            <button type="button" class="home-cat-nav home-cat-nav--next" data-carousel-next="${idx}" aria-label="Next products">${chevronRight}</button>
            <div class="home-cat-dots" id="carousel-dots-${idx}" aria-label="Carousel pages"></div>
          </div>
        </div>
      </section>`;
    })
    .join("");
}

function bindHomeCarousels(root) {
  const sections = [...root.querySelectorAll(".home-cat-section[data-carousel]")];

  const syncCarousel = (section) => {
    const id = section.getAttribute("data-carousel");
    const track = document.getElementById(`carousel-track-${id}`);
    const dotsEl = document.getElementById(`carousel-dots-${id}`);
    const prev = section.querySelector("[data-carousel-prev]");
    const next = section.querySelector("[data-carousel-next]");
    if (!track || !dotsEl) return;

    const cards = [...track.querySelectorAll(".home-cat-slide-card")];
    const perView = slidesPerView();
    const pages = Math.max(1, Math.ceil(cards.length / perView));
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const pageWidth = maxScroll > 0 ? maxScroll / Math.max(1, pages - 1) : track.clientWidth;
    const current =
      maxScroll <= 0
        ? 0
        : Math.min(pages - 1, Math.round(track.scrollLeft / Math.max(1, pageWidth)));

    dotsEl.innerHTML = Array.from({ length: pages }, (_, i) => {
      return `<button type="button" class="home-cat-dot ${
        i === current ? "home-cat-dot--active" : ""
      }" data-page="${i}" aria-label="Go to page ${i + 1}"></button>`;
    }).join("");

    dotsEl.querySelectorAll("[data-page]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const page = Number(btn.dataset.page);
        const left =
          pages <= 1 ? 0 : (page / Math.max(1, pages - 1)) * maxScroll;
        track.scrollTo({ left, behavior: "smooth" });
      });
    });

    const atStart = track.scrollLeft <= 4;
    const atEnd = track.scrollLeft >= maxScroll - 4;
    prev?.classList.toggle("swiper-button-disabled", atStart || maxScroll <= 0);
    next?.classList.toggle("swiper-button-disabled", atEnd || maxScroll <= 0);
  };

  sections.forEach((section) => {
    const id = section.getAttribute("data-carousel");
    const track = document.getElementById(`carousel-track-${id}`);
    if (!track) return;

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        syncCarousel(section);
        ticking = false;
      });
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    syncCarousel(section);
  });

  root.querySelectorAll("[data-carousel-prev], [data-carousel-next]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.classList.contains("swiper-button-disabled")) return;
      const id =
        btn.getAttribute("data-carousel-prev") ||
        btn.getAttribute("data-carousel-next");
      const track = document.getElementById(`carousel-track-${id}`);
      if (!track) return;
      const dir = btn.hasAttribute("data-carousel-prev") ? -1 : 1;
      const step = Math.max(track.clientWidth * 0.92, 160);
      track.scrollBy({ left: dir * step, behavior: "smooth" });
    });
  });

  window.addEventListener("resize", () => {
    sections.forEach((section) => syncCarousel(section));
  });
}

export default async function initHome() {
  setMeta({
    title: `${SITE_NAME} — Buy & Sell Near You`,
    description:
      "Discover deals on mobiles, vehicles, property, electronics and more on Pakardai marketplace.",
    canonical: `${window.location.origin}/`,
  });

  const main = ensureRoot();
  main.innerHTML = `<div class="home-shell"><div class="home-panel"><div class="loading-spinner" aria-label="Loading"></div></div></div>`;

  let sliders = [];
  let categoryProducts = [];
  let categories = [];
  try {
    [sliders, categoryProducts, categories] = await Promise.all([
      endpoints.sliders().catch(() => []),
      endpoints.categoryProducts().catch(() => []),
      endpoints.categories().catch(() => []),
    ]);
  } catch (e) {
    console.error(e);
  }

  const groups = Array.isArray(categoryProducts) ? categoryProducts : [];
  const flat = groups.flatMap((g) => {
    const categoryName = g?.category?.name || g?.name || "";
    return (g.products || [])
      .filter((p) => String(p?.status || "").toLowerCase() === "active")
      .filter((p) => Array.isArray(p?.images) && p.images[0])
      .map((p) => ({ ...p, __categoryName: categoryName }));
  });
  const sideProducts = pickRandom(flat, 2);
  const catsActive = (categories || []).filter((c) => c.status === 1);

  main.innerHTML = `
    <div class="home-shell">
      <div class="home-panel">${renderHero(sliders, sideProducts)}</div>
      <div class="home-panel home-panel--cats">${renderShopByCategory(catsActive)}</div>
      ${renderCarousels(groups)}
    </div>`;

  bindHero(main);

  main.querySelectorAll(".shop-cat-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      const name = btn.dataset.catName;
      const match = groups.find((g) => (g.category?.name || g.name) === name);
      if (match) {
        storeCategoryForListing(match);
        window.location.href = categoryUrl(match);
      } else if (btn.dataset.synthetic === "1") {
        window.location.href = "/";
      }
    });
  });

  document.getElementById("see-all-cats")?.addEventListener("click", () => {
    document.getElementById("categories-btn")?.click();
  });

  main.querySelectorAll(".home-cat-viewmore").forEach((btn) => {
    btn.addEventListener("click", () => {
      try {
        const cat = JSON.parse(btn.getAttribute("data-cat"));
        storeCategoryForListing(cat);
        window.location.href = categoryUrl(cat);
      } catch {
        /* ignore */
      }
    });
  });

  bindHomeCarousels(main);
}
