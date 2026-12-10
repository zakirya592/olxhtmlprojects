import { endpoints } from "../api.js";
import { escapeHtml } from "../utils.js";
import { setMeta, breadcrumbJsonLd, organizationJsonLd } from "../seo.js";
import { SITE_NAME, SITE_ORIGIN } from "../config.js";

const HERO_IMG = "/assets/images/Aboutimage.jpg";

function asList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (payload && typeof payload === "object") return [payload];
  return [];
}

export default async function initAbout() {
  setMeta({
    title: `About Us | ${SITE_NAME}`,
    description: `Learn more about ${SITE_NAME} marketplace.`,
    canonical: `${SITE_ORIGIN}/Aboutus.html`,
    image: `${SITE_ORIGIN}/assets/images/Aboutimage.jpg`,
    jsonLd: breadcrumbJsonLd([
      { name: "Home", url: `${SITE_ORIGIN}/` },
      { name: "About Us", url: `${SITE_ORIGIN}/Aboutus.html` },
    ]),
    jsonLdExtra: organizationJsonLd(),
  });

  const main =
    document.querySelector("main.site-main") ||
    document.getElementById("page-root");

  main.innerHTML = `
  <div class="aboutus-page">
    <div class="aboutus-inner">
      <div class="aboutus-hero">
        <img src="${HERO_IMG}" class="aboutus-hero__img" alt="" />
        <div class="aboutus-hero__copy">
          <h1 class="aboutus-hero__title">About pakardai</h1>
        </div>
      </div>
      <div class="aboutus-body">
        <div class="aboutus-panel">
          <div class="aboutus-copy" id="aboutus-copy">
            <div class="loading-spinner" aria-label="Loading"></div>
          </div>
        </div>
      </div>
    </div>
  </div>`;

  const copyEl = document.getElementById("aboutus-copy");
  try {
    const data = await endpoints.about();
    const list = asList(data);
    if (!list.length) {
      copyEl.innerHTML = `<p class="aboutus-fallback">Welcome to ${escapeHtml(
        SITE_NAME
      )}.</p>`;
      return;
    }
    copyEl.innerHTML = list
      .map((item) => {
        const html =
          item?.caption || item?.description || item?.content || "";
        if (html) {
          return `<div class="aboutus-caption">${html}</div>`;
        }
        const heading = item?.heading || item?.title;
        if (heading) {
          return `<div class="aboutus-caption"><p>${escapeHtml(
            heading
          )}</p></div>`;
        }
        return `<p class="aboutus-fallback">Welcome to ${escapeHtml(
          SITE_NAME
        )}.</p>`;
      })
      .join("");
  } catch (e) {
    copyEl.innerHTML = `<p class="aboutus-fallback">${escapeHtml(
      e.message || "Unable to load about content."
    )}</p>`;
  }
}
