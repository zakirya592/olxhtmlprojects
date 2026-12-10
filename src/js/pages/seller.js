import { endpoints } from "../api.js";
import {
  getQueryParam,
  escapeHtml,
  imageLiveUrl,
  getActiveProductsSorted,
} from "../utils.js";
import { renderProductCard, readSellerForListing } from "../products.js";
import { setMeta } from "../seo.js";
import { SITE_NAME, SITE_ORIGIN } from "../config.js";

export default async function initSeller() {
  const id = getQueryParam("id") || readSellerForListing()?._id || "";
  const main = document.querySelector("main.site-main");
  if (!id) {
    main.innerHTML = `<div class="container empty-state"><p>Seller not found.</p></div>`;
    return;
  }
  main.innerHTML = `<div class="container"><div class="loading-spinner"></div></div>`;
  try {
    const [user, products] = await Promise.all([
      endpoints.getUser(id),
      endpoints.productsByUser(id),
    ]);
    setMeta({
      title: `${user?.username || "Seller"} | ${SITE_NAME}`,
      description: `Ads by ${user?.username || "seller"} on ${SITE_NAME}.`,
      canonical: `${SITE_ORIGIN}/Productlist.html?id=${encodeURIComponent(id)}`,
    });
    const avatar = user?.image
      ? user.image.startsWith("http")
        ? user.image
        : imageLiveUrl(user.image)
      : "/assets/images/profile.png";
    const list = getActiveProductsSorted(
      Array.isArray(products) ? products : products?.products || []
    );
    main.innerHTML = `
    <div class="container" style="padding:1rem 1rem 2rem">
      <div style="display:flex;gap:1rem;align-items:center;margin-bottom:1.5rem">
        <img src="${escapeHtml(avatar)}" alt="" width="72" height="72" style="border-radius:50%;object-fit:cover" />
        <div>
          <h1 class="page-title" style="margin:0">${escapeHtml(
            user.username || "Seller"
          )}</h1>
          ${user.phone ? `<a href="tel:${escapeHtml(user.phone)}">${escapeHtml(user.phone)}</a>` : ""}
          ${user.email ? `<div><a href="mailto:${escapeHtml(user.email)}">${escapeHtml(user.email)}</a></div>` : ""}
        </div>
      </div>
      <h2>Ads (${list.length})</h2>
      <div class="grid-products">${
        list.length
          ? list.map((p) => renderProductCard(p)).join("")
          : "<p class='empty-state'>No ads.</p>"
      }</div>
    </div>`;
  } catch (e) {
    main.innerHTML = `<div class="container empty-state"><p>${escapeHtml(
      e.message
    )}</p></div>`;
  }
}