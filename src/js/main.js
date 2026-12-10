import { syncDocumentDirectionFromStorage } from "./utils.js";
import { mountLayout } from "./layout.js";
import { bindWishlistButtons } from "./wishlist.js";
import { setMeta } from "./seo.js";
import { SITE_NAME } from "./config.js";
import { startRouter, resolveRoute, navigate } from "./router.js";

const pageCache = new Map();

async function importPage(page) {
  if (pageCache.has(page)) return pageCache.get(page);
  const mod = await import(`./pages/${page}.js`);
  const init = mod.default || mod.init || null;
  pageCache.set(page, init);
  return init;
}

/**
 * Boot shared layout + page module.
 * HTML pages set: <body data-page="home"> and optionally data-chrome="false"
 */
export async function boot(pageModule) {
  syncDocumentDirectionFromStorage();
  const chrome = document.body.dataset.chrome !== "false";
  await mountLayout({ withChrome: chrome });
  bindWishlistButtons(document);

  if (!document.querySelector('meta[name="description"]')) {
    setMeta({
      title: document.title || SITE_NAME,
      description: `${SITE_NAME} — buy and sell near you.`,
    });
  }

  if (typeof pageModule === "function") {
    await pageModule();
  } else if (pageModule?.init) {
    await pageModule.init();
  }
}

let wishlistBound = false;

async function runPage(route) {
  const init = await importPage(route.page);
  document.body.dataset.page = route.page;
  document.body.dataset.chrome = route.chrome ? "true" : "false";
  await mountLayout({ withChrome: route.chrome !== false });
  if (!wishlistBound) {
    bindWishlistButtons(document);
    wishlistBound = true;
  }
  if (typeof init === "function") {
    await init();
  }
}

startRouter(async (route) => {
  await runPage(route);
});

// First paint: resolve current URL (supports opening any HTML entry)
const initial = resolveRoute(window.location.href);
const pageHint = document.body?.dataset?.page;

if (initial) {
  runPage(initial).catch((err) => {
    console.warn("Initial SPA page failed", err);
    if (pageHint) {
      importPage(pageHint)
        .then((init) => boot(init))
        .catch(() => boot());
    } else {
      importPage("notfound")
        .then((init) => boot(init))
        .catch(() => boot());
    }
  });
} else if (pageHint) {
  importPage(pageHint)
    .then((init) => boot(init))
    .catch((err) => {
      console.warn(`No page module for "${pageHint}"`, err);
      boot();
    });
} else {
  importPage("notfound")
    .then((init) => boot(init))
    .catch(() => boot());
}

export { navigate };
