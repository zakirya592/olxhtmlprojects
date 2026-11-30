import { handleGoogleCallbackFromUrl } from "../authentication.js";
import { setMeta } from "../seo.js";
import { SITE_NAME } from "../config.js";

export default async function initGoogleCallback() {
  setMeta({ title: `Signing in… | ${SITE_NAME}` });
  const main = document.querySelector("main.site-main");
  if (handleGoogleCallbackFromUrl() || localStorage.getItem("authToken")) {
    if (main) main.innerHTML = `<div class="container empty-state"><p>Signed in. Redirecting…</p></div>`;
    window.location.href = "/";
    return;
  }
  if (main)
    main.innerHTML = `<div class="container empty-state"><p>Google sign-in failed.</p><a href="/LoginForm.html">Try again</a></div>`;
}