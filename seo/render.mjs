/**
 * Server-side SEO helpers: meta injection, JSON-LD, page SSR snippets.
 */
const API = "https://backend.pakardai.com";
const SITE_NAME = "Pakardai";
const DEFAULT_ORIGIN = "https://pakardai.com";
const DEFAULT_IMAGE = "/assets/images/pakardaiLogo.png";

const cache = {
  at: 0,
  categories: [],
  productSamples: [],
  aboutText: "",
  contactText: "",
};
const CACHE_MS = 10 * 60 * 1000;

export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function stripHtml(html) {
  return String(html || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function imageUrl(p, origin = DEFAULT_ORIGIN) {
  if (!p) return `${origin}${DEFAULT_IMAGE}`;
  if (String(p).startsWith("http")) return String(p);
  return `${API}/${String(p).replace(/\\/g, "/").replace(/^\/+/, "")}`;
}

function absUrl(origin, path) {
  if (!path) return origin;
  if (String(path).startsWith("http")) return path;
  return `${origin}${path.startsWith("/") ? path : `/${path}`}`;
}

function upsertMetaByName(html, name, content) {
  const re = new RegExp(
    `<meta\\s+[^>]*name=["']${name}["'][^>]*>`,
    "i"
  );
  const tag = `<meta name="${name}" content="${escapeHtml(content)}" />`;
  if (re.test(html)) return html.replace(re, tag);
  return html.replace(/<\/head>/i, `  ${tag}\n</head>`);
}

function upsertMetaByProperty(html, property, content) {
  const re = new RegExp(
    `<meta\\s+[^>]*property=["']${property}["'][^>]*>`,
    "i"
  );
  const tag = `<meta property="${property}" content="${escapeHtml(content)}" />`;
  if (re.test(html)) return html.replace(re, tag);
  return html.replace(/<\/head>/i, `  ${tag}\n</head>`);
}

function upsertCanonical(html, href) {
  const re = /<link\s+[^>]*rel=["']canonical["'][^>]*>/i;
  const tag = `<link rel="canonical" href="${escapeHtml(href)}" />`;
  if (re.test(html)) return html.replace(re, tag);
  return html.replace(/<\/head>/i, `  ${tag}\n</head>`);
}

function upsertTitle(html, title) {
  if (/<title>[\s\S]*?<\/title>/i.test(html)) {
    return html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  }
  return html.replace(/<\/head>/i, `  <title>${escapeHtml(title)}</title>\n</head>`);
}

function upsertJsonLd(html, jsonLd, id = "json-ld-primary") {
  if (!jsonLd) return html;
  const payload = JSON.stringify(jsonLd);
  const re = new RegExp(
    `<script[^>]*id=["']${id}["'][^>]*>[\\s\\S]*?<\\/script>`,
    "i"
  );
  const tag = `<script type="application/ld+json" id="${id}">${payload}</script>`;
  if (re.test(html)) return html.replace(re, tag);
  return html.replace(/<\/head>/i, `  ${tag}\n</head>`);
}

/**
 * Inject SEO head tags into an HTML shell.
 */
export function injectSeo(
  html,
  {
    title,
    description,
    canonical,
    image,
    origin = DEFAULT_ORIGIN,
    type = "website",
    robots,
    jsonLd,
    jsonLdExtra,
  }
) {
  let out = html;
  const canon = absUrl(origin, canonical || "/");
  const img = absUrl(origin, image || DEFAULT_IMAGE);
  const desc = description || `${SITE_NAME} marketplace.`;

  if (title) {
    out = upsertTitle(out, title);
    out = upsertMetaByProperty(out, "og:title", title);
    out = upsertMetaByName(out, "twitter:title", title);
  }
  if (description != null && description !== "") {
    out = upsertMetaByName(out, "description", desc);
    out = upsertMetaByProperty(out, "og:description", desc);
    out = upsertMetaByName(out, "twitter:description", desc);
  }
  if (canonical) {
    out = upsertCanonical(out, canon);
    out = upsertMetaByProperty(out, "og:url", canon);
  }
  out = upsertMetaByProperty(out, "og:type", type);
  out = upsertMetaByProperty(out, "og:site_name", SITE_NAME);
  out = upsertMetaByProperty(out, "og:image", img);
  out = upsertMetaByName(out, "twitter:card", "summary_large_image");
  out = upsertMetaByName(out, "twitter:image", img);
  if (robots) out = upsertMetaByName(out, "robots", robots);
  if (jsonLd) out = upsertJsonLd(out, jsonLd, "json-ld-primary");
  if (jsonLdExtra) out = upsertJsonLd(out, jsonLdExtra, "json-ld-secondary");
  return out;
}

export function injectMain(html, ssrInner) {
  const re = /<main class="site-main" id="page-root"\s*>/;
  if (!re.test(html)) return html;
  return html.replace(
    re,
    `<main class="site-main" id="page-root">${ssrInner}`
  );
}

async function apiGet(path) {
  const res = await fetch(`${API}${path}`, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`API ${path} → ${res.status}`);
  return res.json();
}

function asList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.products)) return payload.products;
  return [];
}

export async function getSeoData() {
  if (Date.now() - cache.at < CACHE_MS && cache.categories.length) {
    return cache;
  }
  try {
    const [cats, about, contact, catProducts] = await Promise.all([
      apiGet("/category").catch(() => []),
      apiGet("/about").catch(() => []),
      apiGet("/about/contact").catch(() => []),
      apiGet("/product/getcategoryproduct").catch(() => []),
    ]);

    const categories = asList(cats).filter((c) => c.status === 1 || c.status === "1");
    const aboutItem = asList(about)[0] || {};
    const contactItem = asList(contact)[0] || {};
    const groups = asList(catProducts);
    const productSamples = [];
    for (const g of groups) {
      const products = Array.isArray(g.products) ? g.products : [];
      for (const p of products) {
        if (String(p?.status || "").toLowerCase() !== "active") continue;
        productSamples.push({
          _id: p._id,
          name: p.name,
          category: g?.category?.name || g?.name || "",
        });
        if (productSamples.length >= 400) break;
      }
      if (productSamples.length >= 400) break;
    }

    cache.at = Date.now();
    cache.categories = categories;
    cache.productSamples = productSamples;
    cache.aboutText = stripHtml(
      aboutItem.caption || aboutItem.description || aboutItem.content || ""
    ).slice(0, 400);
    cache.contactText = stripHtml(
      contactItem.caption || contactItem.description || contactItem.content || ""
    ).slice(0, 400);
  } catch (err) {
    console.error("SEO data fetch failed", err.message);
  }
  return cache;
}

export function organizationJsonLd(origin) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: origin,
    logo: absUrl(origin, DEFAULT_IMAGE),
    sameAs: [
      "https://www.facebook.com/profile.php?id=61565875032026",
      "https://www.instagram.com/pakardicom",
      "https://youtube.com/shorts/i5eveUI77gc",
    ],
  };
}

export function websiteJsonLd(origin) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: origin,
    potentialAction: {
      "@type": "SearchAction",
      target: `${origin}/search-results.html?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function breadcrumbJsonLd(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: it.url,
    })),
  };
}

export function productJsonLd(product, origin) {
  const price = String(product?.price ?? "").replace(/,/g, "");
  const img = product?.images?.[0] ? imageUrl(product.images[0], origin) : undefined;
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product?.name || "",
    description: stripHtml(product?.description || "").slice(0, 500),
    image: img ? [img] : undefined,
    sku: product?._id,
    offers: {
      "@type": "Offer",
      url: `${origin}/Singleitem.html?id=${product?._id}`,
      priceCurrency: "PKR",
      price: price || "0",
      availability: "https://schema.org/InStock",
    },
  };
}

export function ssrHome({ origin, categories, products }) {
  const catLinks = (categories || [])
    .slice(0, 40)
    .map((c) => {
      const href = `${origin}/moreproduct.html?name=${encodeURIComponent(
        c.name || ""
      )}&id=${encodeURIComponent(c._id || "")}`;
      return `<li><a href="${escapeHtml(href)}">${escapeHtml(c.name || "Category")}</a></li>`;
    })
    .join("");
  const productLinks = (products || [])
    .slice(0, 30)
    .map((p) => {
      const href = `${origin}/Singleitem.html?id=${encodeURIComponent(p._id || "")}`;
      return `<li><a href="${escapeHtml(href)}">${escapeHtml(p.name || "Listing")}</a></li>`;
    })
    .join("");

  return `
  <div id="ssr-home" class="ssr-seo">
    <h1>${SITE_NAME} — Buy &amp; Sell Near You</h1>
    <p>Discover deals on mobiles, vehicles, property, electronics and more on ${SITE_NAME} marketplace in Pakistan.</p>
    <nav aria-label="Categories">
      <h2>Shop by category</h2>
      <ul>${catLinks || "<li>Browse categories on Pakardai</li>"}</ul>
    </nav>
    <section>
      <h2>Popular listings</h2>
      <ul>${productLinks || "<li>Explore active ads on Pakardai</li>"}</ul>
    </section>
  </div>`;
}

export function ssrAbout({ origin, text }) {
  return `
  <div id="ssr-about" class="ssr-seo">
    <nav aria-label="Breadcrumb"><a href="${origin}/">Home</a> / About Us</nav>
    <h1>About ${SITE_NAME}</h1>
    <p>${escapeHtml(
      text ||
        `${SITE_NAME} is an online marketplace to buy and sell near you.`
    )}</p>
  </div>`;
}

export function ssrContact({ origin, text }) {
  return `
  <div id="ssr-contact" class="ssr-seo">
    <nav aria-label="Breadcrumb"><a href="${origin}/">Home</a> / Contact Us</nav>
    <h1>Contact ${SITE_NAME}</h1>
    <p>${escapeHtml(
      text || `Get in touch with ${SITE_NAME} support for help with buying or selling.`
    )}</p>
  </div>`;
}

export function ssrCategory({ origin, name, id, products }) {
  const title = name || "Category";
  const links = (products || [])
    .slice(0, 40)
    .map((p) => {
      const href = `${origin}/Singleitem.html?id=${encodeURIComponent(p._id || "")}`;
      return `<li><a href="${escapeHtml(href)}">${escapeHtml(p.name || "Listing")}</a></li>`;
    })
    .join("");
  return `
  <div id="ssr-category" class="ssr-seo">
    <nav aria-label="Breadcrumb"><a href="${origin}/">Home</a> / ${escapeHtml(title)}</nav>
    <h1>${escapeHtml(title)} on ${SITE_NAME}</h1>
    <p>Browse ${escapeHtml(title)} listings for sale on ${SITE_NAME}.</p>
    <ul>${links || `<li><a href="${origin}/">See more on Pakardai</a></li>`}</ul>
    ${id ? `<p>Category id: ${escapeHtml(id)}</p>` : ""}
  </div>`;
}

export function ssrProduct({ origin, product }) {
  const img = product?.images?.[0] ? imageUrl(product.images[0], origin) : "";
  return `
  <div id="ssr-product" class="ssr-seo">
    <nav aria-label="Breadcrumb"><a href="${origin}/">Home</a> / <span>${escapeHtml(
      product.name || ""
    )}</span></nav>
    <h1>${escapeHtml(product.name || "")}</h1>
    ${
      img
        ? `<img src="${escapeHtml(img)}" alt="${escapeHtml(
            product.name || ""
          )}" width="600" height="600" />`
        : ""
    }
    <p><strong>${escapeHtml(product.currency || "₨")} ${escapeHtml(
      String(product.price ?? "")
    )}</strong></p>
    <p>${escapeHtml(product.location || "")}</p>
    <div>${product.description || ""}</div>
  </div>`;
}

export function buildSitemapXml(origin, { categories, products }) {
  const urls = [
    { loc: `${origin}/`, changefreq: "daily", priority: "1.0" },
    { loc: `${origin}/Aboutus.html`, changefreq: "monthly", priority: "0.6" },
    { loc: `${origin}/contactus.html`, changefreq: "monthly", priority: "0.6" },
  ];

  for (const c of categories || []) {
    if (!c?._id && !c?.name) continue;
    const loc = `${origin}/moreproduct.html?name=${encodeURIComponent(
      c.name || ""
    )}&id=${encodeURIComponent(c._id || "")}`;
    urls.push({ loc, changefreq: "daily", priority: "0.8" });
  }

  for (const p of products || []) {
    if (!p?._id) continue;
    urls.push({
      loc: `${origin}/Singleitem.html?id=${encodeURIComponent(p._id)}`,
      changefreq: "weekly",
      priority: "0.7",
    });
  }

  const body = urls
    .map(
      (u) => `  <url>
    <loc>${escapeHtml(u.loc)}</loc>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
}

export const SEO_DEFAULTS = {
  API,
  SITE_NAME,
  DEFAULT_ORIGIN,
  DEFAULT_IMAGE,
};
