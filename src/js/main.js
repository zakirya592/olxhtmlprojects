import { syncDocumentDirectionFromStorage } from "./utils.js";
import { mountLayout } from "./layout.js";
import { bindWishlistButtons } from "./wishlist.js";
import { setMeta } from "./seo.js";
import { SITE_NAME } from "./config.js";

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

const page = document.body?.dataset?.page;
if (page) {
  import(`./pages/${page}.js`)
    .then((mod) => boot(mod.default || mod.init || mod))
    .catch((err) => {
      console.warn(`No page module for "${page}"`, err);
      boot();
    });
}