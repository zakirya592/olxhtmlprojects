import { fetchWishlist, toggleWishlist } from "../wishlist.js";
import { requireAuth } from "../authentication.js";
import { escapeHtml, imageLiveUrl, formatProductPriceDisplay } from "../utils.js";
import { productUrl } from "../products.js";
import { toastError } from "../toast.js";
import { setMeta, setNoIndex } from "../seo.js";
import { SITE_NAME } from "../config.js";

function productImage(item) {
  const src = item?.images?.[0];
  if (!src) return "/assets/images/pakardaiLogo.png";
  return String(src).startsWith("http") ? src : imageLiveUrl(src);
}

function sellerFromProduct(item) {
  const user = item?.User || item?.user;
  if (user && typeof user === "object" && user._id) return user;
  return user || null;
}

export default async function initFavorites() {
  setNoIndex();
  setMeta({
    title: `Favourites | ${SITE_NAME}`,
    description: "Your saved ads.",
    robots: "noindex, nofollow",
  });
  if (!requireAuth()) return;

  const main =
    document.querySelector("main.site-main") ||
    document.getElementById("page-root");

  const shell = (body) => `
      <div class="fav-page">
        <div class="fav-page__inner">
          <div class="fav-page__intro">
            <div class="fav-home-pill">
              <a href="/">Home</a>
            </div>
            <h1 class="fav-page__title">Favourites &amp; Saved searches</h1>
          </div>
          <div class="fav-grid-wrap">${body}</div>
        </div>
      </div>`;

  const paint = async () => {
    main.innerHTML = `<div class="fav-page"><div class="loading-spinner" aria-label="Loading"></div></div>`;
    let list = [];
    try {
      const products = await fetchWishlist();
      list = Array.isArray(products) ? products : [];
    } catch (e) {
      const msg = String(e?.message || "").toLowerCase();
      if (
        msg.includes("not found") ||
        msg.includes("wishlist") ||
        msg.includes("404")
      ) {
        list = [];
      } else {
        main.innerHTML = shell(
          `<p class="fav-empty">${escapeHtml(
            e.message || "Unable to load favourites."
          )}</p>`
        );
        return;
      }
    }

    main.innerHTML = shell(
      list.length
        ? `<div class="fav-grid">
              ${list
                .map((item) => {
                  const id = item?._id || "";
                  const img = productImage(item);
                  const price = formatProductPriceDisplay(item);
                  const name = item?.name || "Product";
                  const loc = item?.location || "";
                  return `<article class="fav-card" data-id="${escapeHtml(id)}">
                    <button type="button" class="fav-card__media" data-open-product="${escapeHtml(id)}">
                      <img src="${escapeHtml(img)}" alt="${escapeHtml(name)}" loading="lazy" />
                    </button>
                    <div class="fav-card__body">
                      <div class="fav-card__top">
                        <h3 class="fav-card__price">${escapeHtml(price)}</h3>
                        <button type="button" class="fav-card__remove" data-remove="${escapeHtml(id)}">Remove From cart</button>
                      </div>
                      <p class="fav-card__name" title="${escapeHtml(name)}">${escapeHtml(name)}</p>
                      <p class="fav-card__loc">${escapeHtml(loc)}</p>
                      <div class="fav-card__actions">
                        <button type="button" class="fav-card__chat" data-chat="${escapeHtml(id)}">Chat</button>
                      </div>
                    </div>
                  </article>`;
                })
                .join("")}
            </div>`
        : `<p class="fav-empty">No favorites yet.</p>`
    );

      const byId = Object.fromEntries(list.map((p) => [p._id, p]));

      main.querySelectorAll("[data-open-product]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = byId[btn.getAttribute("data-open-product")];
          if (!item) return;
          localStorage.setItem("singleproduct", JSON.stringify(item));
          window.location.href = productUrl(item);
        });
      });

      main.querySelectorAll("[data-remove]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = btn.getAttribute("data-remove");
          btn.disabled = true;
          try {
            await toggleWishlist(id);
            await paint();
          } catch {
            btn.disabled = false;
          }
        });
      });

      main.querySelectorAll("[data-chat]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = byId[btn.getAttribute("data-chat")];
          if (!item) return;
          const seller = sellerFromProduct(item);
          if (!seller?._id) {
            toastError("Seller info unavailable for chat");
            return;
          }
          sessionStorage.setItem("chardata", JSON.stringify(seller));
          window.location.href = "/Chat.html";
        });
      });
  };

  await paint();
}
