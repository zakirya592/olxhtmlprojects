import { setMeta, setNoIndex } from "../seo.js";
import { FOOTER_LOGO_SRC, SITE_NAME } from "../config.js";
import { navigate } from "../router.js";
import { escapeHtml } from "../utils.js";

export default async function initNotFound() {
  setNoIndex();
  setMeta({
    title: `Page not found | ${SITE_NAME}`,
    description: `This page does not exist on ${SITE_NAME}.`,
    robots: "noindex, nofollow",
  });

  const main =
    document.querySelector("main.site-main") ||
    document.getElementById("page-root");
  if (!main) return;

  const rawPath = window.location.pathname + window.location.search || "/";
  const path = escapeHtml(rawPath);

  main.innerHTML = `
  <section class="notfound-page" aria-labelledby="notfound-title">
    <div class="notfound-page__glow" aria-hidden="true"></div>
    <div class="notfound-page__glow notfound-page__glow--2" aria-hidden="true"></div>

    <div class="notfound-page__inner">
      <a class="notfound-page__brand" href="/" data-spa-home aria-label="${SITE_NAME} home">
        <img src="${FOOTER_LOGO_SRC}" alt="${SITE_NAME}" width="140" height="48" />
      </a>

      <div class="notfound-page__visual" aria-hidden="true">
        <span class="notfound-page__digit">4</span>
        <span class="notfound-page__orb">
          <svg viewBox="0 0 64 64" width="72" height="72" fill="none">
            <circle cx="32" cy="32" r="28" stroke="currentColor" stroke-width="3" opacity="0.35"/>
            <circle cx="32" cy="32" r="12" fill="currentColor" opacity="0.15"/>
            <path d="M22 38c4-8 16-8 20 0" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" opacity="0.7"/>
            <circle cx="24" cy="26" r="2.5" fill="currentColor"/>
            <circle cx="40" cy="26" r="2.5" fill="currentColor"/>
          </svg>
        </span>
        <span class="notfound-page__digit">4</span>
      </div>

      <h1 id="notfound-title" class="notfound-page__title">Lost this listing?</h1>
      <p class="notfound-page__text">
        The page you’re looking for isn’t here anymore — or the link never was.
      </p>
      <p class="notfound-page__path-wrap">
        <span class="notfound-page__path-label">Tried</span>
        <span class="notfound-page__path" title="${path}">${path}</span>
      </p>

      <div class="notfound-page__actions">
        <a class="btn btn-primary notfound-page__cta" href="/" data-spa-home>Back to home</a>
      </div>

      <nav class="notfound-page__nav" aria-label="Helpful links">
        <a href="/Aboutus.html">About</a>
        <span aria-hidden="true">·</span>
        <a href="/contactus.html">Contact</a>
        <span aria-hidden="true">·</span>
        <a href="/LoginForm.html">Sign in</a>
      </nav>
    </div>
  </section>`;

  main.querySelectorAll("[data-spa-home]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      navigate("/");
    });
  });
}
