import { SITE_NAME, SITE_ORIGIN } from "./config.js";
import { formatProductPriceDisplay, stripHtml, imageLiveUrl } from "./utils.js";

function upsertJsonLdScript(id, jsonLd) {
  let script = document.getElementById(id);
  if (!jsonLd) {
    script?.remove();
    return;
  }
  if (!script) {
    script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = id;
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(jsonLd);
}

export function setMeta({
  title,
  description,
  canonical,
  image,
  type = "website",
  robots = "index, follow",
  jsonLd,
  jsonLdExtra,
}) {
  if (title) {
    document.title = title;
    setOrCreate('meta[property="og:title"]', "property", "og:title", title);
    setOrCreate('meta[name="twitter:title"]', "name", "twitter:title", title);
  }
  if (description) {
    setOrCreate('meta[name="description"]', "name", "description", description);
    setOrCreate(
      'meta[property="og:description"]',
      "property",
      "og:description",
      description
    );
    setOrCreate(
      'meta[name="twitter:description"]',
      "name",
      "twitter:description",
      description
    );
  }
  const url = canonical || window.location.href.split("#")[0];
  setOrCreateLink('link[rel="canonical"]', "canonical", url);
  setOrCreate('meta[property="og:url"]', "property", "og:url", url);
  setOrCreate('meta[property="og:type"]', "property", "og:type", type);
  setOrCreate('meta[property="og:site_name"]', "property", "og:site_name", SITE_NAME);
  setOrCreate('meta[name="twitter:card"]', "name", "twitter:card", "summary_large_image");
  if (image) {
    setOrCreate('meta[property="og:image"]', "property", "og:image", image);
    setOrCreate('meta[name="twitter:image"]', "name", "twitter:image", image);
  }
  if (robots) {
    setOrCreate('meta[name="robots"]', "name", "robots", robots);
  }
  if (jsonLd !== undefined) upsertJsonLdScript("json-ld-primary", jsonLd);
  if (jsonLdExtra !== undefined) upsertJsonLdScript("json-ld-secondary", jsonLdExtra);
}

function setOrCreate(selector, attr, name, content) {
  let el = document.querySelector(selector);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, name);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function setOrCreateLink(selector, rel, href) {
  let el = document.querySelector(selector);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

export function productJsonLd(product) {
  const price = String(product?.price || "").replace(/,/g, "");
  const img =
    product?.images?.[0] &&
    (String(product.images[0]).startsWith("http")
      ? product.images[0]
      : imageLiveUrl(product.images[0]));
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product?.name || "",
    description: stripHtml(product?.description || "").slice(0, 500),
    image: img ? [img] : undefined,
    sku: product?._id,
    offers: {
      "@type": "Offer",
      url: `${SITE_ORIGIN}/Singleitem.html?id=${product?._id}`,
      priceCurrency: "PKR",
      price: price || "0",
      availability: "https://schema.org/InStock",
      itemCondition: "https://schema.org/UsedCondition",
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

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE_ORIGIN,
    logo: `${SITE_ORIGIN}/assets/images/pakardaiLogo.png`,
    sameAs: [
      "https://www.facebook.com/profile.php?id=61565875032026",
      "https://www.instagram.com/pakardicom",
      "https://youtube.com/shorts/i5eveUI77gc",
    ],
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_ORIGIN,
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_ORIGIN}/search-results.html?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

/** Mark private app pages so SPA navigations stay out of the index. */
export function setNoIndex() {
  setOrCreate('meta[name="robots"]', "name", "robots", "noindex, nofollow");
}

export function applyProductSeo(product) {
  const desc = stripHtml(product?.description || "").slice(0, 160);
  const img = product?.images?.[0]
    ? String(product.images[0]).startsWith("http")
      ? product.images[0]
      : imageLiveUrl(product.images[0])
    : undefined;
  setMeta({
    title: `${product?.name || "Product"} | ${SITE_NAME}`,
    description: desc || `${product?.name} for sale on ${SITE_NAME}. ${formatProductPriceDisplay(product)}`,
    canonical: `${SITE_ORIGIN}/Singleitem.html?id=${product?._id}`,
    image: img,
    type: "product",
    jsonLd: productJsonLd(product),
  });
}