/**
 * Lightweight static server + product SEO HTML rendering.
 * Keeps the existing backend API (https://backend.pakardai.com) untouched.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(__dirname, "public");
const CSS = path.join(__dirname, "src", "css");
const JS = path.join(__dirname, "src", "js");
const API = "https://backend.pakardai.com";
const PORT = Number(process.env.PORT) || 5920;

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
};

function send(res, status, body, type = "text/plain; charset=utf-8", extra = {}) {
  res.writeHead(status, {
    "Content-Type": type,
    "Cache-Control": type.includes("text/html")
      ? "no-cache"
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

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function stripHtml(html) {
  return String(html || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function imageUrl(p) {
  if (!p) return "";
  if (String(p).startsWith("http")) return p;
  return `${API}/${String(p).replace(/\\/g, "/").replace(/^\/+/, "")}`;
}

async function renderProductHtml(id, origin) {
  const res = await fetch(`${API}/product/${id}`);
  if (!res.ok) throw new Error("Product not found");
  const product = await res.json();
  const title = `${product.name || "Product"} | Pakardai`;
  const desc = stripHtml(product.description || "").slice(0, 160);
  const img = imageUrl(product.images?.[0]);
  const price = String(product.price ?? "").replace(/,/g, "");
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: desc,
    image: img ? [img] : undefined,
    sku: product._id,
    offers: {
      "@type": "Offer",
      url: `${origin}/Singleitem.html?id=${product._id}`,
      priceCurrency: "PKR",
      price: price || "0",
      availability: "https://schema.org/InStock",
    },
  };

  const shellPath = path.join(PUBLIC, "Singleitem.html");
  let shell = fs.readFileSync(shellPath, "utf8");
  shell = shell
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`)
    .replace(
      /content="Product details on Pakardai\."/g,
      `content="${escapeHtml(desc || "Product on Pakardai.")}"`
    )
    .replace(
      /href="\/Singleitem\.html"/,
      `href="${origin}/Singleitem.html?id=${encodeURIComponent(id)}"`
    );

  const ssr = `
  <div id="ssr-product" class="container" style="padding:1rem">
    <nav aria-label="Breadcrumb"><a href="/">Home</a> / <span>${escapeHtml(
      product.name || ""
    )}</span></nav>
    <h1>${escapeHtml(product.name || "")}</h1>
    ${img ? `<img src="${escapeHtml(img)}" alt="${escapeHtml(product.name || "")}" width="600" height="600" />` : ""}
    <p><strong>${escapeHtml(product.currency || "₨")} ${escapeHtml(
      String(product.price ?? "")
    )}</strong></p>
    <p>${escapeHtml(product.location || "")}</p>
    <div>${product.description || ""}</div>
  </div>
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`;

  shell = shell.replace(
    '<main class="site-main" id="page-root" >',
    `<main class="site-main" id="page-root" >${ssr}`
  );
  return shell;
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    let pathname = url.pathname;

    // Product SEO routes
    const singleMatch = pathname.match(/^\/Singleitem\/([^/]+)\/?$/i);
    if (singleMatch || (pathname === "/Singleitem.html" && url.searchParams.get("id"))) {
      const id = singleMatch ? singleMatch[1] : url.searchParams.get("id");
      try {
        const html = await renderProductHtml(id, url.origin);
        return send(res, 200, html, MIME[".html"]);
      } catch {
        // fall through to static shell
      }
    }

    const productPretty = pathname.match(/^\/products\/([^/]+)\/?$/i);
    if (productPretty) {
      try {
        const html = await renderProductHtml(productPretty[1], url.origin);
        return send(res, 200, html, MIME[".html"]);
      } catch {
        return send(res, 404, "Product not found");
      }
    }

    if (pathname.startsWith("/css/")) {
      const file = safeJoin(CSS, pathname.slice(4));
      if (file && fs.existsSync(file) && fs.statSync(file).isFile()) {
        return send(res, 200, fs.readFileSync(file), MIME[path.extname(file)] || "text/css");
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
      return send(
        res,
        200,
        fs.readFileSync(path.join(__dirname, "seo", "sitemap.xml")),
        MIME[".xml"]
      );
    }

    // React-compatible path aliases
    const mapped = ROUTE_MAP[pathname];
    if (mapped) pathname = "/" + mapped;

    // /moreproduct/:name
    if (/^\/moreproduct\//i.test(pathname)) pathname = "/moreproduct.html";
    if (/^\/Productlist\//i.test(pathname)) {
      const id = pathname.split("/")[2];
      pathname = "/Productlist.html";
      url.searchParams.set("id", id);
    }
    if (/^\/UpdateMyProduct\//i.test(pathname)) pathname = "/UpdateMyProduct.html";

    let file = safeJoin(PUBLIC, pathname === "/" ? "index.html" : pathname);
    if (file && fs.existsSync(file) && fs.statSync(file).isDirectory()) {
      file = path.join(file, "index.html");
    }
    if (file && fs.existsSync(file) && fs.statSync(file).isFile()) {
      const ext = path.extname(file).toLowerCase();
      return send(res, 200, fs.readFileSync(file), MIME[ext] || "application/octet-stream");
    }

    send(res, 404, "Not found");
  } catch (err) {
    console.error(err);
    send(res, 500, "Server error");
  }
});

server.listen(PORT, () => {
  console.log(`Pakardai vanilla frontend: http://localhost:${PORT}`);
  console.log(`API backend (unchanged): ${API}`);
});
