import { LOGO_SRC, FOOTER_LOGO_SRC, SITE_NAME } from "./config.js";
import { endpoints } from "./api.js";
import {
  getUserId,
  handleGoogleCallbackFromUrl,
  isLoggedIn,
  logout,
} from "./authentication.js";
import { imageLiveUrl, debounce, escapeHtml } from "./utils.js";
import { storeCategoryForListing, categoryUrl } from "./products.js";
import { categoryNavIcon } from "./categoryIcons.js";
import { mountNotifications } from "./notifications.js";
import { icons } from "./icons.js";
import { navigate } from "./router.js";

let categoryProductsCache = [];
let layoutReady = false;

function headerHTML() {
  const path = window.location.pathname;
  const isHome = path === "/" || path.endsWith("/index.html");
  const isFav = path.includes("Myfavorites");

  return `
<header class="motta-header">
  <div class="motta-header__bar">
    <div class="motta-mobile-top-row">
      <button type="button" class="motta-icon-btn motta-menu-btn" id="mobile-menu-btn" aria-label="Open menu">${icons.menu}</button>
      <a href="/" class="motta-logo-mark" aria-label="${SITE_NAME} home">
        <img src="${LOGO_SRC}" alt="${SITE_NAME}" class="motta-logo-img" width="160" height="70" />
      </a>
      <div class="motta-mobile-right-icons">
        <a class="motta-icon-btn" href="/Myfavorites.html" aria-label="Wishlist">${icons.heart}</a>
        <a class="motta-icon-btn" href="/Myfavorites.html" aria-label="Shopping bag">${icons.bag}</a>
      </div>
      <nav class="motta-header__desktop-nav" aria-label="Primary">
        <div class="motta-dropdown" id="categories-dd">
          <button type="button" class="motta-nav-link" id="categories-btn" aria-expanded="false">Categories ${icons.chevron}</button>
          <div class="motta-cat-popover hidden" id="categories-pop">
            <div class="motta-cat-popover__caret" aria-hidden="true"></div>
            <div class="motta-cat-popover__panel">
              <ul class="motta-cat-list" id="category-list"><li><button type="button" class="motta-cat-list__row">Loading…</button></li></ul>
            </div>
          </div>
        </div>
        <div class="motta-dropdown">
          <button type="button" class="motta-nav-link motta-dd-toggle">Deals ${icons.chevron}</button>
          <div class="motta-simple-pop hidden">
            <button type="button" data-href="/">Featured deals</button>
            <button type="button" data-href="/">View homepage</button>
          </div>
        </div>
        <div class="motta-dropdown">
          <button type="button" class="motta-nav-link motta-dd-toggle">What's New ${icons.chevron}</button>
          <div class="motta-simple-pop hidden">
            <button type="button" data-href="/">New arrivals</button>
            <button type="button" data-href="/Aboutus.html">About us</button>
          </div>
        </div>
      </nav>
    </div>

    <div class="motta-search-area" id="header-search-area">
      <form class="motta-search-wrap" id="header-search-form" style="width:100%">
        <input type="text" class="motta-search-input" id="header-search" placeholder="Search for anything" autocomplete="off" />
        <button type="submit" class="motta-search-submit" id="header-search-btn" aria-label="Search">${icons.search}</button>
      </form>
      <div class="motta-search-suggestions hidden" id="search-suggestions"></div>
    </div>

    <div class="motta-header__actions">
      <button type="button" class="motta-signin" id="signin-btn">Sign in</button>
      <a class="motta-icon-btn" href="/Myfavorites.html" aria-label="Wishlist">${icons.heart}</a>
      <a class="motta-icon-btn" href="/Myfavorites.html" aria-label="Shopping bag">${icons.bag}</a>
      <button type="button" class="motta-icon-btn motta-msg-btn" id="nav-chat" aria-label="Messages">${icons.chat}</button>
      <button type="button" class="motta-icon-btn" id="nav-bell" aria-label="Notifications" title="Notifications">${icons.bell}</button>
      <div class="motta-account-wrap" id="account-area"></div>
      <button type="button" class="motta-sell-pill" id="sell-btn">SELL</button>
    </div>
  </div>
</header>

<aside class="motta-drawer hidden" id="mobile-drawer" aria-hidden="true">
  <div class="motta-drawer__panel">
    <div class="motta-drawer__head">
      <span style="font-weight:700;font-size:1.125rem">Menu</span>
      <button type="button" id="mobile-drawer-close" aria-label="Close">&times;</button>
    </div>
    <div style="height:1px;background:rgba(255,255,255,0.2)"></div>
    <div class="motta-drawer__links">
      <a href="/">Home</a>
      <button type="button" id="drawer-cats">All categories</button>
      <a href="/Chat.html" id="drawer-chat">Messages</a>
      <a href="/contactus.html">Contact us</a>
      <a href="/Aboutus.html">About</a>
      <button type="button" class="motta-drawer__sell" id="drawer-sell">SELL</button>
    </div>
  </div>
</aside>

<nav class="motta-mobile-bottom-nav" aria-label="Mobile">
  <a class="motta-mobile-bottom-item ${isHome ? "is-active" : ""}" href="/" aria-label="Home">${icons.home}<span>Home</span></a>
  <button type="button" class="motta-mobile-bottom-item" id="mobile-shop-btn" aria-label="Shop">${icons.widgets}<span>Shop</span></button>
  <a class="motta-mobile-bottom-item" href="/Myfavorites.html" aria-label="Cart">${icons.cart}<span>Cart</span></a>
  <a class="motta-mobile-bottom-item ${isFav ? "is-active" : ""}" href="/Myfavorites.html" aria-label="Wishlist">${icons.heart}<span>Wishlist</span></a>
  <button type="button" class="motta-mobile-bottom-item" id="mobile-account-btn" aria-label="Account">${icons.user}<span>Account</span></button>
</nav>`;
}

function footerHTML() {
  return `
<footer class="motta-footer">
  <div class="motta-footer__inner">
    <div class="motta-footer__mid">
      <div class="motta-footer__brand">
        <div class="motta-footer__logo-wrap">
          <img src="${FOOTER_LOGO_SRC}" alt="${SITE_NAME}" class="motta-footer__logo-img" width="180" height="60" loading="lazy" />
        </div>
        <p class="motta-footer__brand-tagline" id="footer-heading">Best For Shopping</p>
        <p class="motta-footer__brand-desc" id="footer-desc">Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation.</p>
        <div class="motta-footer__social">
          <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" aria-label="Twitter">${icons.twitter}</a>
          <a href="https://www.facebook.com/profile.php?id=61565875032026" target="_blank" rel="noopener noreferrer" aria-label="Facebook">${icons.facebook}</a>
          <a href="https://youtube.com/shorts/i5eveUI77gc" target="_blank" rel="noopener noreferrer" aria-label="YouTube">${icons.youtube}</a>
          <a href="https://www.instagram.com/pakardicom" target="_blank" rel="noopener noreferrer" aria-label="Instagram">${icons.instagram}</a>
          <a href="https://wa.me/" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">${icons.whatsapp}</a>
        </div>
      </div>
      <div>
        <h4 class="motta-footer__col-title">Get to Know Us</h4>
        <ul class="motta-footer__links">
          <li><a href="/Aboutus.html">About Us</a></li>
          <li><a href="#news">News &amp; Blog</a></li>
          <li><a href="#careers">Careers</a></li>
          <li><a href="#investors">Investors</a></li>
          <li><a href="/contactus.html">Contact Us</a></li>
        </ul>
      </div>
      <div>
        <h4 class="motta-footer__col-title">Customer Service</h4>
        <ul class="motta-footer__links">
          <li><a href="/contactus.html">Help Center</a></li>
          <li><a href="#faq">FAQ's</a></li>
          <li><a href="#accessibility">Accessibility</a></li>
          <li><a href="#feedback">Feedback</a></li>
          <li><a href="#size">Size Guide</a></li>
          <li><a href="#payment">Payment Method</a></li>
        </ul>
      </div>
      <div>
        <h4 class="motta-footer__col-title">Orders &amp; Returns</h4>
        <ul class="motta-footer__links">
          <li><a href="#track">Track Order</a></li>
          <li><a href="#shipping">Shipping &amp; Delivery</a></li>
          <li><a href="#return">Return &amp; Exchange</a></li>
          <li><a href="#price-match">Price Match Guarantee</a></li>
        </ul>
      </div>
    </div>
    <div class="motta-footer__bottom">
      <nav class="motta-footer__legal" aria-label="Legal">
        <a href="#privacy">Privacy Policy</a>
        <a href="#terms">Terms of Use</a>
        <a href="#legal">Legal</a>
        <a href="#sitemap">Site Map</a>
      </nav>
      <div class="motta-footer__payments" aria-label="Payment methods">
        <span class="motta-footer__pay-badge">BANK TRANSFER</span>
        <span class="motta-footer__pay-badge">VISA</span>
        <span class="motta-footer__pay-badge">MASTERCARD</span>
        <span class="motta-footer__pay-badge">PayPal</span>
      </div>
    </div>
  </div>
</footer>
<button type="button" class="motta-footer__back-top" id="scroll-top" aria-label="Back to top">${icons.top}</button>`;
}

function renderAccount() {
  const area = document.getElementById("account-area");
  const signin = document.getElementById("signin-btn");
  if (!area) return;

  if (isLoggedIn()) {
    if (signin) {
      signin.textContent = "Account";
      signin.onclick = () => navigate("/ProfilePage.html");
    }
    area.innerHTML = `
      <div class="motta-dropdown" style="position:relative">
        <button type="button" class="motta-icon-btn" id="account-toggle" aria-label="Account menu" style="padding:2px">
          <span id="account-avatar" style="width:32px;height:32px;border-radius:50%;background:#fff3;display:inline-flex;align-items:center;justify-content:center;overflow:hidden">${icons.user}</span>
        </button>
        <div class="motta-simple-pop hidden" id="account-pop">
          <button type="button" data-href="/ProfilePage.html">profile</button>
          <button type="button" data-href="/MyProduct.html">My Product</button>
          <button type="button" data-href="/Myfavorites.html">Favourites &amp; Saved searches</button>
          <button type="button" id="logout-btn">Logout</button>
        </div>
      </div>`;
    document.getElementById("account-toggle")?.addEventListener("click", (e) => {
      e.stopPropagation();
      document.getElementById("account-pop")?.classList.toggle("hidden");
    });
    document.getElementById("logout-btn")?.addEventListener("click", logout);
  } else {
    if (signin) {
      signin.textContent = "Sign in";
      signin.onclick = () => navigate("/LoginForm.html");
    }
    area.innerHTML = "";
  }
}

function goCategory(cat) {
  const name = cat?.name || cat?.category?.name || "";
  const selected =
    categoryProductsCache.find(
      (item) => (item?.category?.name || item?.name) === name
    ) || null;
  if (selected) {
    storeCategoryForListing(selected);
    navigate(categoryUrl(selected));
    return;
  }
  storeCategoryForListing(cat);
  navigate(categoryUrl(cat));
}

async function loadCategories() {
  const list = document.getElementById("category-list");
  try {
    const [catsData, productsData] = await Promise.all([
      endpoints.categories().catch(() => []),
      endpoints.categoryProducts().catch(() => []),
    ]);
    categoryProductsCache = Array.isArray(productsData) ? productsData : [];
    const cats = (catsData || []).filter((c) => c.status === 1);
    if (list) {
      list.innerHTML = cats.length
        ? cats
            .map(
              (c) =>
                `<li><button type="button" class="motta-cat-list__row cat-nav-item" data-cat='${escapeHtml(
                  JSON.stringify({ _id: c._id, name: c.name })
                )}'>
                  <span class="motta-cat-list__icon">${categoryNavIcon(c.name)}</span>
                  <span class="motta-cat-list__label">${escapeHtml(c.name)}</span>
                </button></li>`
            )
            .join("")
        : `<li><button type="button" class="motta-cat-list__row">No categories</button></li>`;
    }
  } catch {
    if (list)
      list.innerHTML = `<li><button type="button" class="motta-cat-list__row">Failed to load</button></li>`;
  }
}

function bindSearch() {
  const input = document.getElementById("header-search");
  const box = document.getElementById("search-suggestions");
  const form = document.getElementById("header-search-form");
  if (!input || !form) return;

  const runSearch = async (q) => {
    sessionStorage.setItem("searchQuery", q);
    try {
      const results = await endpoints.searchProduct(q);
      sessionStorage.setItem("searchResults", JSON.stringify(results || []));
    } catch {
      sessionStorage.setItem("searchResults", "[]");
    }
    navigate(`/search-results.html?q=${encodeURIComponent(q)}`);
  };

  const suggest = debounce(async () => {
    const q = input.value.trim();
    if (q.length < 2) {
      box?.classList.add("hidden");
      return;
    }
    box.classList.remove("hidden");
    box.innerHTML = `<div class="motta-search-suggestion-status"><span class="motta-search-spinner motta-search-spinner--small"></span> Searching products...</div>`;
    try {
      const results = await endpoints.searchProduct(q);
      const names = [
        ...new Set((results || []).map((p) => p.name).filter(Boolean)),
      ].slice(0, 7);
      box.innerHTML = names.length
        ? names
            .map(
              (n) =>
                `<button type="button" class="motta-search-suggestion-item" data-q="${escapeHtml(
                  n
                )}">${escapeHtml(n)}</button>`
            )
            .join("")
        : `<div class="motta-search-suggestion-status">No matching products found</div>`;
    } catch {
      box.innerHTML = `<div class="motta-search-suggestion-status">No matching products found</div>`;
    }
  }, 300);

  input.addEventListener("input", suggest);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (q) runSearch(q);
  });
  box?.addEventListener("click", (e) => {
    const b = e.target.closest("[data-q]");
    if (b) runSearch(b.getAttribute("data-q"));
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#header-search-area")) box?.classList.add("hidden");
  });
}

async function loadFooterContent() {
  try {
    const data = await endpoints.footerContent();
    const payload = Array.isArray(data)
      ? data[0]
      : Array.isArray(data?.data)
        ? data.data[0]
        : data?.data || data;
    if (payload?.heading)
      document.getElementById("footer-heading").textContent = payload.heading;
    if (payload?.description)
      document.getElementById("footer-desc").textContent = payload.description;
  } catch {
    /* ignore */
  }
}

async function loadAvatarHint() {
  const uid = getUserId();
  if (!uid || !isLoggedIn()) return;
  try {
    const user = await endpoints.getUser(uid);
    const img = user?.image?.startsWith?.("https")
      ? user.image
      : imageLiveUrl(user?.image);
    const slot = document.getElementById("account-avatar");
    if (slot && img) {
      slot.innerHTML = `<img src="${img}" alt="" width="32" height="32" style="width:100%;height:100%;object-fit:cover" />`;
    }
  } catch {
    /* ignore */
  }
}

function bindDropdowns() {
  document.querySelectorAll(".motta-dd-toggle").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const pop = btn.parentElement.querySelector(".motta-simple-pop");
      document
        .querySelectorAll(".motta-simple-pop, .motta-cat-popover")
        .forEach((p) => {
          if (p !== pop) p.classList.add("hidden");
        });
      pop?.classList.toggle("hidden");
    });
  });

  document.getElementById("categories-btn")?.addEventListener("click", (e) => {
    e.stopPropagation();
    const btn = document.getElementById("categories-btn");
    const pop = document.getElementById("categories-pop");
    document
      .querySelectorAll(".motta-simple-pop")
      .forEach((p) => p.classList.add("hidden"));
    const willOpen = pop?.classList.contains("hidden");
    pop?.classList.toggle("hidden");
    btn?.setAttribute("aria-expanded", willOpen ? "true" : "false");
  });

  document.addEventListener("click", (e) => {
    const hrefBtn = e.target.closest(".motta-simple-pop [data-href]");
    if (hrefBtn) {
      e.preventDefault();
      const to = hrefBtn.getAttribute("data-href");
      document
        .querySelectorAll(".motta-simple-pop, .motta-cat-popover, #account-pop")
        .forEach((p) => p.classList.add("hidden"));
      if (to) navigate(to);
      return;
    }
    if (!e.target.closest(".motta-dropdown")) {
      document
        .querySelectorAll(".motta-simple-pop, .motta-cat-popover, #account-pop")
        .forEach((p) => p.classList.add("hidden"));
    }
  });
}

export async function mountLayout({ withChrome = true } = {}) {
  handleGoogleCallbackFromUrl();

  let headerRoot = document.getElementById("site-header-root");
  let footerRoot = document.getElementById("site-footer-root");

  if (!withChrome) {
    if (headerRoot) headerRoot.style.display = "none";
    if (footerRoot) footerRoot.style.display = "none";
    document.querySelector(".motta-mobile-bottom-nav") &&
      (document.querySelector(".motta-mobile-bottom-nav").style.display = "none");
    const drawer = document.getElementById("mobile-drawer");
    if (drawer) drawer.style.display = "none";
    return;
  }

  if (!headerRoot) {
    headerRoot = document.createElement("div");
    headerRoot.id = "site-header-root";
    document.body.prepend(headerRoot);
  }
  if (!footerRoot) {
    footerRoot = document.createElement("div");
    footerRoot.id = "site-footer-root";
    document.body.appendChild(footerRoot);
  }

  headerRoot.style.display = "";
  footerRoot.style.display = "";
  const bottomNav = document.querySelector(".motta-mobile-bottom-nav");
  if (bottomNav) bottomNav.style.display = "";
  const drawerEl = document.getElementById("mobile-drawer");
  if (drawerEl) drawerEl.style.display = "";

  // Keep header/footer across SPA navigations — only build once
  if (layoutReady) {
    renderAccount();
    loadAvatarHint();
    return;
  }

  headerRoot.innerHTML = headerHTML();
  footerRoot.innerHTML = footerHTML();

  renderAccount();
  bindSearch();
  bindDropdowns();
  mountNotifications();
  await loadCategories();
  loadFooterContent();
  loadAvatarHint();

  document.body.addEventListener("click", (e) => {
    const btn = e.target.closest(".cat-nav-item");
    if (!btn) return;
    document.getElementById("categories-pop")?.classList.add("hidden");
    document
      .getElementById("categories-btn")
      ?.setAttribute("aria-expanded", "false");
    try {
      goCategory(JSON.parse(btn.getAttribute("data-cat")));
    } catch {
      /* ignore */
    }
  });

  const goSell = () => {
    navigate(isLoggedIn() ? "/Post.html" : "/LoginForm.html");
  };
  const goChat = () => {
    navigate(isLoggedIn() ? "/Chat.html" : "/LoginForm.html");
  };

  document.getElementById("sell-btn")?.addEventListener("click", goSell);
  document.getElementById("drawer-sell")?.addEventListener("click", goSell);
  document.getElementById("nav-chat")?.addEventListener("click", goChat);
  document.getElementById("drawer-chat")?.addEventListener("click", (e) => {
    if (!isLoggedIn()) {
      e.preventDefault();
      navigate("/LoginForm.html");
    }
  });
  document.getElementById("scroll-top")?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  document.getElementById("mobile-account-btn")?.addEventListener("click", () => {
    navigate(isLoggedIn() ? "/ProfilePage.html" : "/LoginForm.html");
  });

  const drawer = document.getElementById("mobile-drawer");
  const openDrawer = () => {
    drawer?.classList.remove("hidden");
    drawer?.setAttribute("aria-hidden", "false");
  };
  const closeDrawer = () => {
    drawer?.classList.add("hidden");
    drawer?.setAttribute("aria-hidden", "true");
  };
  document.getElementById("mobile-menu-btn")?.addEventListener("click", openDrawer);
  document.getElementById("mobile-shop-btn")?.addEventListener("click", () => {
    document.getElementById("categories-btn")?.click();
    if (window.matchMedia("(max-width: 1023px)").matches) openDrawer();
  });
  document.getElementById("drawer-cats")?.addEventListener("click", () => {
    closeDrawer();
    document.getElementById("categories-btn")?.click();
  });
  document.getElementById("mobile-drawer-close")?.addEventListener("click", closeDrawer);
  drawer?.addEventListener("click", (e) => {
    if (e.target === drawer) closeDrawer();
  });

  layoutReady = true;
}
