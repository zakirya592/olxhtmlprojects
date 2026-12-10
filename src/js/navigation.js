/** Active nav highlighting for SPA + first paint */

export function markActiveNav() {
  const path = window.location.pathname.replace(/\/index\.html$/i, "/") || "/";
  document.querySelectorAll("[data-nav]").forEach((el) => {
    const key = el.getAttribute("data-nav");
    const map = {
      home: path === "/" || path.endsWith("/index.html"),
      fav: /Myfavorites/i.test(path),
      profile: /ProfilePage/i.test(path),
      chat: /Chat/i.test(path),
      about: /Aboutus/i.test(path),
      contact: /contactus/i.test(path),
    };
    el.classList.toggle("is-active", !!map[key]);
  });

  document.querySelectorAll(".motta-mobile-bottom-item").forEach((el) => {
    const href = el.getAttribute("href") || "";
    const home = href === "/" || /index\.html$/i.test(href);
    const fav = /Myfavorites/i.test(href);
    const isHome = path === "/" || /index\.html$/i.test(path);
    const isFav = /Myfavorites/i.test(path);
    if (home) el.classList.toggle("is-active", isHome);
    else if (fav) el.classList.toggle("is-active", isFav && !isHome);
  });
}

document.addEventListener("DOMContentLoaded", markActiveNav);
