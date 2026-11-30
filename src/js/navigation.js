/** Small helpers for active nav highlighting */
export function markActiveNav() {
  const path = window.location.pathname.replace(/\/index\.html$/, "/");
  document.querySelectorAll("[data-nav]").forEach((el) => {
    const key = el.getAttribute("data-nav");
    const map = {
      home: path === "/" || path.endsWith("/index.html"),
      fav: path.includes("Myfavorites"),
      profile: path.includes("ProfilePage"),
    };
    el.classList.toggle("is-active", !!map[key]);
  });
}

document.addEventListener("DOMContentLoaded", markActiveNav);