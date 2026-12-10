/**
 * Lightweight static server + SEO HTML rendering (SSR meta + crawlable content).
 * Backend API remains https://backend.pakardai.com
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  escapeHtml,
  stripHtml,
  imageUrl,
  injectSeo,
  injectMain,
  getSeoData,
  organizationJsonLd,
  websiteJsonLd,
  breadcrumbJsonLd,
  productJsonLd,
  ssrHome,
  ssrAbout,
  ssrContact,
  ssrCategory,
  ssrProduct,
  buildSitemapXml,
  SEO_DEFAULTS,
} from "./seo/render.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(__dirname, "public");
const CSS = path.join(__dirname, "src", "css");
const JS = path.join(__dirname, "src", "js");
const API = SEO_DEFAULTS.API;
const PORT = Number(process.env.PORT) || 5920;
const SITE_NAME = SEO_DEFAULTS.SITE_NAME;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
};

const ROUTE_MAP = {
  "/": "index.html",
  "/index.html": "index.html",
  "/Aboutus": "Aboutus.html",
  "/Aboutus.html": "Aboutus.html",
  "/contactus": "contactus.html",
  "/contactus.html": "contactus.html",
  "/LoginForm": "LoginForm.html",
  "/LoginForm.html": "LoginForm.html",
  "/SinUpForm": "SinUpForm.html",
  "/SinUpForm.html": "SinUpForm.html",
  "/forgot-password": "forgot-password.html",
  "/forgot-password.html": "forgot-password.html",
  "/Otp": "Otp.html",
  "/Otp.html": "Otp.html",
  "/reset-password": "reset-password.html",
  "/reset-password.html": "reset-password.html",
  "/Singleitem.html": "Singleitem.html",
  "/moreproduct": "moreproduct.html",
  "/moreproduct.html": "moreproduct.html",
  "/Myfavorites": "Myfavorites.html",
  "/Myfavorites.html": "Myfavorites.html",
  "/search-results": "search-results.html",
  "/search-results.html": "search-results.html",
  "/Chat": "Chat.html",
  "/Chat.html": "Chat.html",
  "/ProfilePage": "ProfilePage.html",
  "/ProfilePage.html": "ProfilePage.html",
  "/MyProduct": "MyProduct.html",
  "/MyProduct.html": "MyProduct.html",
  "/Productlist.html": "Productlist.html",
  "/Post": "Post.html",
  "/Post.html": "Post.html",
  "/Post/Attributes": "PostAttributes.html",
  "/PostAttributes.html": "PostAttributes.html",
  "/UpdateMyProduct.html": "UpdateMyProduct.html",
  "/auth/google/callback": "auth/google/callback.html",
  "/auth/google/callback.html": "auth/google/callback.html",
  "/404": "404.html",
  "/404.html": "404.html",
};

const NOINDEX_PAGES = new Set([
  "Chat.html",
  "ProfilePage.html",
  "MyProduct.html",
  "Myfavorites.html",
  "Post.html",
  "PostAttributes.html",
  "UpdateMyProduct.html",
  "Otp.html",
  "reset-password.html",
  "forgot-password.html",
  "LoginForm.html",
  "SinUpForm.html",
  "404.html",
  "auth/google/callback.html",
]);

function send(res, status, body, type = "text/plain; charset=utf-8", extra = {}) {
  res.writeHead(status, {
    "Content-Type": type,
    "Cache-Control": type.includes("text/html")
      ? "no-cache"
      : type.includes("xml")
        ? "public, max-age=3600"
        : "public, max-age=86400",
    ...extra,
  });
  res.end(body);
}

function safeJoin(root, reqPath) {
  const cleaned = decodeURIComponent(reqPath.split("?")[0]).replace(/^\/+/, "");
  const full = path.normalize(path.join(root, cleaned));
  if (!full.startsWith(root)) return null;
  return full;
}

function readShell(name) {
  return fs.readFileSync(path.join(PUBLIC, name), "utf8");
}

async function renderProductHtml(id, origin) {
  const res = await fetch(`${API}/product/${id}`);
  if (!res.ok) throw new Error("Product not found");
  const product = await res.json();
  const title = `${product.name || "Product"} | ${SITE_NAME}`;
  const desc = stripHtml(product.description || "").slice(0, 160);
  const img = imageUrl(product.images?.[0], origin);
  const canonical = `${origin}/Singleitem.html?id=${encodeURIComponent(id)}`;

  let shell = readShell("Singleitem.html");
  shell = injectSeo(shell, {
    title,
    description: desc || `${product.name || "Product"} for sale on ${SITE_NAME}.`,
    canonical,
    image: img,
    origin,
    type: "product",
    jsonLd: productJsonLd(product, origin),
    jsonLdExtra: breadcrumbJsonLd([
      { name: "Home", url: `${origin}/` },
      { name: product.name || "Product", url: canonical },
    ]),
  });
  shell = injectMain(shell, ssrProduct({ origin, product }));
  return shell;
}

async function renderHomeHtml(origin) {
  const data = await getSeoData();
  let shell = readShell("index.html");
  shell = injectSeo(shell, {
    title: `${SITE_NAME} — Buy & Sell Near You`,
    description:
      "Discover deals on mobiles, vehicles, property, electronics and more on Pakardai marketplace.",
    canonical: `${origin}/`,
    origin,
    image: SEO_DEFAULTS.DEFAULT_IMAGE,
    jsonLd: websiteJsonLd(origin),
    jsonLdExtra: organizationJsonLd(origin),
  });
  shell = injectMain(
    shell,
    ssrHome({
      origin,
      categories: data.categories,
      products: data.productSamples,
    })
  );
  return shell;
}

async function renderAboutHtml(origin) {
  const data = await getSeoData();
  let shell = readShell("Aboutus.html");
  shell = injectSeo(shell, {
    title: `About Us | ${SITE_NAME}`,
    description:
      data.aboutText?.slice(0, 160) ||
      `Learn more about ${SITE_NAME} marketplace.`,
    canonical: `${origin}/Aboutus.html`,
    origin,
    jsonLd: breadcrumbJsonLd([
      { name: "Home", url: `${origin}/` },
      { name: "About Us", url: `${origin}/Aboutus.html` },
    ]),
    jsonLdExtra: organizationJsonLd(origin),
  });
  shell = injectMain(
    shell,
    ssrAbout({ origin, text: data.aboutText })
  );
  return shell;
}

async function renderContactHtml(origin) {
  const data = await getSeoData();
  let shell = readShell("contactus.html");
  shell = injectSeo(shell, {
    title: `Contact Us | ${SITE_NAME}`,
    description:
      data.contactText?.slice(0, 160) ||
      `Get in touch with ${SITE_NAME} support.`,
    canonical: `${origin}/contactus.html`,
    origin,
    jsonLd: breadcrumbJsonLd([
      { name: "Home", url: `${origin}/` },
      { name: "Contact Us", url: `${origin}/contactus.html` },
    ]),
  });
  shell = injectMain(
    shell,
    ssrContact({ origin, text: data.contactText })
  );
  return shell;
}

async function renderCategoryHtml(origin, name, id) {
  const data = await getSeoData();
  let products = [];
  if (id) {
    try {
      const res = await fetch(
        `${API}/product/getProductsByCategoryId/${encodeURIComponent(id)}?page=1&limit=40`
      );
      if (res.ok) {
        const json = await res.json();
        products = Array.isArray(json?.data)
          ? json.data
          : Array.isArray(json?.products)
            ? json.products
            : Array.isArray(json)
              ? json
              : [];
      }
    } catch {
      products = data.productSamples.filter(
        (p) =>
          String(p.category || "").toLowerCase() ===
          String(name || "").toLowerCase()
      );
    }
  }

  const titleName = name || "Category";
  const canonical = `${origin}/moreproduct.html?name=${encodeURIComponent(
    name || ""
  )}&id=${encodeURIComponent(id || "")}`;
  let shell = readShell("moreproduct.html");
  shell = injectSeo(shell, {
    title: `${titleName} | ${SITE_NAME}`,
    description: `Browse ${titleName} listings for sale on ${SITE_NAME} marketplace.`,
    canonical,
    origin,
    jsonLd: breadcrumbJsonLd([
      { name: "Home", url: `${origin}/` },
      { name: titleName, url: canonical },
    ]),
  });
  shell = injectMain(
    shell,
    ssrCategory({ origin, name: titleName, id, products })
  );
  return shell;
}

function applyNoindexIfNeeded(html, fileName) {
  if (!NOINDEX_PAGES.has(fileName) && !fileName.endsWith("/callback.html")) {
    return html;
  }
  const re = /<meta\s+[^>]*name=["']robots["'][^>]*>/i;
  const tag = `<meta name="robots" content="noindex, nofollow" />`;
  if (re.test(html)) return html.replace(re, tag);
  return html.replace(/<\/head>/i, `  ${tag}\n</head>`);
}

function renderNotFoundHtml(origin, requestedPath = "") {
  let shell = readShell("404.html");
  shell = injectSeo(shell, {
    title: `Page not found | ${SITE_NAME}`,
    description: `This page does not exist on ${SITE_NAME}.`,
    canonical: `${origin}/404.html`,
    origin,
    robots: "noindex, nofollow",
  });
  const safePath = escapeHtml(requestedPath || "/");
  shell = injectMain(
    shell,
    `<section id="ssr-404" class="ssr-seo notfound-page">
      <div class="notfound-page__inner">
        <p class="notfound-page__visual" aria-hidden="true"><span class="notfound-page__digit">4</span><span class="notfound-page__digit">0</span><span class="notfound-page__digit">4</span></p>
        <h1 class="notfound-page__title">Lost this listing?</h1>
        <p class="notfound-page__text">The page you’re looking for isn’t here anymore — or the link never was.</p>
        <p class="notfound-page__path-wrap"><span class="notfound-page__path-label">Tried</span><span class="notfound-page__path">${safePath}</span></p>
        <p class="notfound-page__actions"><a class="btn btn-primary" href="/">Back to home</a></p>
        <nav class="notfound-page__nav" aria-label="Helpful links"><a href="/Aboutus.html">About</a> · <a href="/contactus.html">Contact</a></nav>
      </div>
    </section>`
  );
  return shell;
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    let pathname = url.pathname;
    const origin = url.origin;

    // Product SEO routes
    const singleMatch = pathname.match(/^\/Singleitem\/([^/]+)\/?$/i);
    if (
      singleMatch ||
      (pathname === "/Singleitem.html" && url.searchParams.get("id"))
    ) {
      const id = singleMatch ? singleMatch[1] : url.searchParams.get("id");
      try {
        const html = await renderProductHtml(id, origin);
        return send(res, 200, html, MIME[".html"]);
      } catch {
        return send(
          res,
          404,
          renderNotFoundHtml(origin, pathname + url.search),
          MIME[".html"]
        );
      }
    }

    const productPretty = pathname.match(/^\/products\/([^/]+)\/?$/i);
    if (productPretty) {
      try {
        const html = await renderProductHtml(productPretty[1], origin);
        return send(res, 200, html, MIME[".html"]);
      } catch {
        return send(
          res,
          404,
          renderNotFoundHtml(origin, pathname),
          MIME[".html"]
        );
      }
    }

    if (pathname.startsWith("/css/")) {
      const file = safeJoin(CSS, pathname.slice(4));
      if (file && fs.existsSync(file) && fs.statSync(file).isFile()) {
        return send(
          res,
          200,
          fs.readFileSync(file),
          MIME[path.extname(file)] || "text/css"
        );
      }
      return send(res, 404, "Not found");
    }

    if (pathname.startsWith("/js/")) {
      const file = safeJoin(JS, pathname.slice(3));
      if (file && fs.existsSync(file) && fs.statSync(file).isFile()) {
        return send(
          res,
          200,
          fs.readFileSync(file),
          MIME[path.extname(file)] || "text/javascript"
        );
      }
      return send(res, 404, "Not found");
    }

    if (pathname === "/robots.txt") {
      return send(
        res,
        200,
        fs.readFileSync(path.join(__dirname, "seo", "robots.txt")),
        MIME[".txt"]
      );
    }

    if (pathname === "/sitemap.xml") {
      try {
        const data = await getSeoData();
        const xml = buildSitemapXml(origin, {
          categories: data.categories,
          products: data.productSamples,
        });
        return send(res, 200, xml, MIME[".xml"]);
      } catch {
        return send(
          res,
          200,
          fs.readFileSync(path.join(__dirname, "seo", "sitemap.xml")),
          MIME[".xml"]
        );
      }
    }

    // React-compatible path aliases
    const mapped = ROUTE_MAP[pathname];
    if (mapped) pathname = "/" + mapped;

    // /moreproduct/:name
    let categoryNameFromPath = "";
    if (/^\/moreproduct\//i.test(pathname)) {
      categoryNameFromPath = decodeURIComponent(pathname.split("/")[2] || "");
      pathname = "/moreproduct.html";
    }
    if (/^\/Productlist\//i.test(pathname)) {
      const id = pathname.split("/")[2];
      pathname = "/Productlist.html";
      url.searchParams.set("id", id);
    }
    if (/^\/UpdateMyProduct\//i.test(pathname)) pathname = "/UpdateMyProduct.html";

    if (pathname === "/404.html" || pathname === "/404") {
      return send(
        res,
        404,
        renderNotFoundHtml(origin, pathname),
        MIME[".html"]
      );
    }

    // SSR key public pages
    if (pathname === "/" || pathname === "/index.html") {
      try {
        return send(res, 200, await renderHomeHtml(origin), MIME[".html"]);
      } catch (err) {
        console.error("Home SSR failed", err);
      }
    }
    if (pathname === "/Aboutus.html") {
      try {
        return send(res, 200, await renderAboutHtml(origin), MIME[".html"]);
      } catch (err) {
        console.error("About SSR failed", err);
      }
    }
    if (pathname === "/contactus.html") {
      try {
        return send(res, 200, await renderContactHtml(origin), MIME[".html"]);
      } catch (err) {
        console.error("Contact SSR failed", err);
      }
    }
    if (pathname === "/moreproduct.html") {
      const name =
        url.searchParams.get("name") || categoryNameFromPath || "";
      const id = url.searchParams.get("id") || "";
      try {
        return send(
          res,
          200,
          await renderCategoryHtml(origin, name, id),
          MIME[".html"]
        );
      } catch (err) {
        console.error("Category SSR failed", err);
      }
    }

    let file = safeJoin(PUBLIC, pathname === "/" ? "index.html" : pathname);
    if (file && fs.existsSync(file) && fs.statSync(file).isDirectory()) {
      file = path.join(file, "index.html");
    }
    if (file && fs.existsSync(file) && fs.statSync(file).isFile()) {
      const ext = path.extname(file).toLowerCase();
      let body = fs.readFileSync(file);
      if (ext === ".html") {
        const rel = path.relative(PUBLIC, file).replace(/\\/g, "/");
        let html = body.toString("utf8");
        html = applyNoindexIfNeeded(html, rel);
        // Absolute-ish defaults for static shells
        if (!NOINDEX_PAGES.has(rel)) {
          html = injectSeo(html, {
            title: undefined,
            description: undefined,
            canonical: `${origin}${pathname === "/index.html" ? "/" : pathname}`,
            origin,
            image: SEO_DEFAULTS.DEFAULT_IMAGE,
          });
        }
        return send(res, 200, html, MIME[".html"]);
      }
      return send(res, 200, body, MIME[ext] || "application/octet-stream");
    }

    return send(
      res,
      404,
      renderNotFoundHtml(origin, pathname + (url.search || "")),
      MIME[".html"]
    );
  } catch (err) {
    console.error(err);
    send(res, 500, "Server error");
  }
});

server.listen(PORT, () => {
  console.log(`Pakardai vanilla frontend: http://localhost:${PORT}`);
  console.log(`API backend (unchanged): ${API}`);
});
