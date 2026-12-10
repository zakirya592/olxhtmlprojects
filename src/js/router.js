import { markActiveNav } from "./navigation.js";

/** Path → page module + chrome flag */
const ROUTES = [
  { test: /^\/$/, page: "home", chrome: true, path: "/" },
  { test: /^\/index\.html$/i, page: "home", chrome: true, path: "/" },
  { test: /^\/Aboutus(?:\.html)?$/i, page: "about", chrome: true, path: "/Aboutus.html" },
  { test: /^\/contactus(?:\.html)?$/i, page: "contact", chrome: true, path: "/contactus.html" },
  { test: /^\/Myfavorites(?:\.html)?$/i, page: "favorites", chrome: true, path: "/Myfavorites.html" },
  { test: /^\/Chat(?:\.html)?$/i, page: "chat", chrome: true, path: "/Chat.html" },
  { test: /^\/ProfilePage(?:\.html)?$/i, page: "profile", chrome: true, path: "/ProfilePage.html" },
  { test: /^\/MyProduct(?:\.html)?$/i, page: "myproducts", chrome: true, path: "/MyProduct.html" },
  { test: /^\/UpdateMyProduct(?:\.html)?$/i, page: "updateproduct", chrome: true, path: "/UpdateMyProduct.html" },
  { test: /^\/moreproduct(?:\.html)?$/i, page: "category", chrome: true, path: "/moreproduct.html" },
  { test: /^\/search-results(?:\.html)?$/i, page: "search", chrome: true, path: "/search-results.html" },
  { test: /^\/Singleitem(?:\.html)?$/i, page: "product", chrome: true, path: "/Singleitem.html" },
  { test: /^\/Productlist(?:\.html)?$/i, page: "seller", chrome: true, path: "/Productlist.html" },
  { test: /^\/PostAttributes(?:\.html)?$/i, page: "postattributes", chrome: false, path: "/PostAttributes.html" },
  { test: /^\/Post(?:\.html)?$/i, page: "post", chrome: false, path: "/Post.html" },
  { test: /^\/LoginForm(?:\.html)?$/i, page: "login", chrome: false, path: "/LoginForm.html" },
  { test: /^\/SinUpForm(?:\.html)?$/i, page: "signup", chrome: false, path: "/SinUpForm.html" },
  { test: /^\/forgot-password(?:\.html)?$/i, page: "forgot", chrome: false, path: "/forgot-password.html" },
  { test: /^\/Otp(?:\.html)?$/i, page: "otp", chrome: false, path: "/Otp.html" },
  { test: /^\/reset-password(?:\.html)?$/i, page: "reset", chrome: false, path: "/reset-password.html" },
  {
    test: /^\/auth\/google\/callback(?:\.html)?$/i,
    page: "googlecallback",
    chrome: true,
    path: "/auth/google/callback.html",
  },
  { test: /^\/404(?:\.html)?$/i, page: "notfound", chrome: true, path: "/404.html" },
];

const ASSET_PREFIXES = ["/css/", "/js/", "/assets/", "/seo/"];
const ASSET_EXT =
  /\.(?:css|js|mjs|map|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|eot|xml|txt|json|webmanifest)$/i;

let started = false;
let navigating = false;
let navToken = 0;
let loadPage = null;

function normalizePath(pathname) {
  if (!pathname || pathname === "") return "/";
  let p = pathname;
  if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
  return p || "/";
}

function isAssetPath(path) {
  if (ASSET_EXT.test(path)) return true;
  return ASSET_PREFIXES.some((p) => path.startsWith(p));
}

function notFoundRoute(url, path) {
  return {
    page: "notfound",
    chrome: true,
    path: path || "/404.html",
    url,
    href: `${path}${url.search}${url.hash}`,
    search: url.search,
    hash: url.hash,
    is404: true,
  };
}

export function resolveRoute(urlLike, { allowSoft404 = true } = {}) {
  let url;
  try {
    url =
      urlLike instanceof URL
        ? urlLike
        : new URL(String(urlLike), window.location.origin);
  } catch {
    return null;
  }
  if (url.origin !== window.location.origin) return null;
  const path = normalizePath(url.pathname);
  const match = ROUTES.find((r) => r.test.test(path));
  if (match) {
    return {
      ...match,
      url,
      href: `${match.path}${url.search}${url.hash}`,
      search: url.search,
      hash: url.hash,
    };
  }
  if (!allowSoft404 || isAssetPath(path)) return null;
  return notFoundRoute(url, path);
}

function ensureMain() {
  let main =
    document.querySelector("main.site-main") ||
    document.getElementById("page-root");
  if (!main) {
    main = document.createElement("main");
    main.className = "site-main";
    main.id = "page-root";
    const header = document.getElementById("site-header-root");
    if (header?.nextSibling) {
      header.after(main);
    } else {
      document.body.appendChild(main);
    }
  }
  return main;
}

function setChromeVisible(show) {
  const header = document.getElementById("site-header-root");
  const footer = document.getElementById("site-footer-root");
  const bottom = document.querySelector(".motta-mobile-bottom-nav");
  const drawer = document.getElementById("mobile-drawer");
  [header, footer, bottom, drawer].forEach((el) => {
    if (!el) return;
    el.style.display = show ? "" : "none";
  });
  document.body.classList.toggle("auth-standalone", !show);
  document.body.dataset.chrome = show ? "true" : "false";
}

function updateMobileActive(path) {
  const isHome = path === "/" || /index\.html$/i.test(path);
  const isFav = /Myfavorites/i.test(path);
  document.querySelectorAll(".motta-mobile-bottom-item").forEach((el) => {
    const href = el.getAttribute("href") || "";
    const home = href === "/" || /index\.html$/i.test(href);
    const fav = /Myfavorites/i.test(href);
    el.classList.toggle(
      "is-active",
      (home && isHome) || (fav && isFav && !home)
    );
  });
}

/**
 * Client navigate without full page reload.
 * @param {string|URL} to
 * @param {{ replace?: boolean, scroll?: boolean }} [opts]
 */
export async function navigate(to, opts = {}) {
  const route = resolveRoute(to);
  if (!route) {
    window.location.href = String(to);
    return;
  }

  // Keep the requested path in the address bar for soft 404s
  const nextUrl = route.is404
    ? `${route.url.pathname}${route.url.search}${route.url.hash}`
    : route.href;
  const current =
    window.location.pathname + window.location.search + window.location.hash;

  if (opts.replace) {
    history.replaceState({ spa: true }, "", nextUrl);
  } else if (current !== nextUrl) {
    history.pushState({ spa: true }, "", nextUrl);
  }

  await renderRoute(route, opts);
}

async function renderRoute(route, opts = {}) {
  const token = ++navToken;
  navigating = true;

  document.body.dataset.page = route.page;
  setChromeVisible(route.chrome !== false);
  updateMobileActive(route.path);
  markActiveNav();
  document.getElementById("mobile-drawer")?.classList.add("hidden");
  document
    .querySelectorAll(".motta-simple-pop, .motta-cat-popover, #account-pop")
    .forEach((p) => p.classList.add("hidden"));

  const main = ensureMain();
  main.innerHTML = `<div class="container" style="padding:2rem;display:flex;justify-content:center"><div class="loading-spinner" aria-label="Loading"></div></div>`;

  try {
    if (typeof loadPage === "function") {
      await loadPage(route, { token, main });
    }
    if (token !== navToken) return;
    if (opts.scroll !== false) {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    }
  } catch (err) {
    if (token !== navToken) return;
    console.error(err);
    main.innerHTML = `<div class="container empty-state" style="padding:2rem;text-align:center"><p>Couldn’t open this page.</p><button type="button" class="btn btn-primary" id="spa-reload">Reload</button></div>`;
    document.getElementById("spa-reload")?.addEventListener("click", () => {
      window.location.reload();
    });
  } finally {
    if (token === navToken) navigating = false;
  }
}

function shouldIntercept(anchor, event) {
  if (!anchor) return false;
  if (event.defaultPrevented) return false;
  if (event.button !== 0) return false;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  if (anchor.hasAttribute("download")) return false;
  const target = (anchor.getAttribute("target") || "").toLowerCase();
  if (target && target !== "_self") return false;
  const rel = (anchor.getAttribute("rel") || "").toLowerCase();
  if (rel.includes("external")) return false;
  const href = anchor.getAttribute("href");
  if (!href || href.startsWith("mailto:") || href.startsWith("tel:")) return false;
  if (href.startsWith("#")) return false;
  const route = resolveRoute(href);
  return !!route;
}

function onDocumentClick(event) {
  const hrefBtn = event.target.closest("[data-href]");
  if (hrefBtn) {
    const to = hrefBtn.getAttribute("data-href");
    if (to && resolveRoute(to)) {
      event.preventDefault();
      navigate(to);
      return;
    }
  }

  const anchor = event.target.closest("a[href]");
  if (!shouldIntercept(anchor, event)) return;
  event.preventDefault();
  navigate(anchor.getAttribute("href"));
}

function onPopState() {
  const route = resolveRoute(window.location.href);
  if (!route) {
    window.location.reload();
    return;
  }
  renderRoute(route, { scroll: true });
}

/** Open the dedicated 404 page (optional hard path). */
export function navigateTo404(opts = {}) {
  return navigate("/404.html", { replace: true, ...opts });
}

/**
 * @param {(route: object, ctx: {token:number, main:HTMLElement}) => Promise<void>} loader
 */
export function startRouter(loader) {
  if (started) return;
  started = true;
  loadPage = loader;
  document.addEventListener("click", onDocumentClick);
  window.addEventListener("popstate", onPopState);
  if (!history.state || !history.state.spa) {
    history.replaceState({ spa: true }, "", window.location.href);
  }
}

export function isSpaNavigating() {
  return navigating;
}
