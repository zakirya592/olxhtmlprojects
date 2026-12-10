import { endpoints } from "../api.js";
import { escapeHtml } from "../utils.js";
import { setMeta, breadcrumbJsonLd } from "../seo.js";
import { SITE_NAME, SITE_ORIGIN } from "../config.js";

const HERO_BG = "/assets/images/ContactUsbg.jpg";
const SECTION_IMG = "/assets/images/ContactUs.jpg";

function asList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (payload && typeof payload === "object") return [payload];
  return [];
}

export default async function initContact() {
  setMeta({
    title: `Contact Us | ${SITE_NAME}`,
    description: `Get in touch with ${SITE_NAME} support.`,
    canonical: `${SITE_ORIGIN}/contactus.html`,
    image: `${SITE_ORIGIN}/assets/images/ContactUsbg.jpg`,
    jsonLd: breadcrumbJsonLd([
      { name: "Home", url: `${SITE_ORIGIN}/` },
      { name: "Contact Us", url: `${SITE_ORIGIN}/contactus.html` },
    ]),
  });

  const main =
    document.querySelector("main.site-main") ||
    document.getElementById("page-root");

  main.innerHTML = `
  <div class="contactus-page">
    <div class="contactus-inner">
      <div class="contactus-hero">
        <img src="${HERO_BG}" class="contactus-hero__img" alt="" />
        <div class="contactus-hero__copy">
          <h1 class="contactus-hero__title">Contact Us</h1>
          <p class="contactus-hero__subtitle">Reach us</p>
        </div>
      </div>
      <div class="contactus-body">
        <div class="contactus-panel">
          <div class="contactus-copy" id="contactus-copy">
            <div class="loading-spinner" aria-label="Loading"></div>
          </div>
          <div class="contactus-media">
            <img src="${SECTION_IMG}" alt="Contact ${SITE_NAME}" class="contactus-media__img" loading="lazy" />
          </div>
        </div>
      </div>
    </div>
  </div>`;

  const copyEl = document.getElementById("contactus-copy");
  try {
    const data = await endpoints.contact();
    const list = asList(data);
    if (!list.length) {
      copyEl.innerHTML = `<p class="contactus-fallback">We would love to hear from you.</p>`;
      return;
    }
    copyEl.innerHTML = list
      .map((item) => {
        const html = item?.caption || item?.description || item?.content || "";
        if (html) {
          return `<div class="contactus-caption">${html}</div>`;
        }
        const bits = [];
        if (item?.email) {
          bits.push(
            `<p><strong>Email:</strong> <a href="mailto:${escapeHtml(
              item.email
            )}">${escapeHtml(item.email)}</a></p>`
          );
        }
        if (item?.phone) {
          bits.push(
            `<p><strong>Phone:</strong> <a href="tel:${escapeHtml(
              item.phone
            )}">${escapeHtml(item.phone)}</a></p>`
          );
        }
        if (item?.location || item?.address) {
          bits.push(
            `<p><strong>Address:</strong> ${escapeHtml(
              item.location || item.address
            )}</p>`
          );
        }
        return bits.join("") || `<p class="contactus-fallback">Reach us anytime.</p>`;
      })
      .join("");
  } catch (e) {
    copyEl.innerHTML = `<p class="contactus-fallback">${escapeHtml(
      e.message || "Unable to load contact details."
    )}</p>`;
  }
}
