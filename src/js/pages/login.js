import {
  facebookStub,
  googleLogin,
  handleGoogleCallbackFromUrl,
  loginWithEmail,
} from "../authentication.js";
import { toastError } from "../toast.js";
import { FOOTER_LOGO_SRC, SITE_NAME, GOOGLE_ICON } from "../config.js";
import { setMeta, setNoIndex } from "../seo.js";
import { navigate } from "../router.js";

const eyeOpen = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
const eyeOff = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M17.94 17.94A10.94 10.94 0 0112 20c-7 0-11-8-11-8a21.8 21.8 0 015.06-5.94M9.9 4.24A10.94 10.94 0 0112 4c7 0 11 8 11 8a21.9 21.9 0 01-2.16 3.19M1 1l22 22M14.12 14.12A3 3 0 019.88 9.88"/></svg>`;
const fbIcon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 8h3V5h-3c-2.2 0-4 1.8-4 4v2H7v3h3v7h3v-7h3.1l.4-3H13V9c0-.6.4-1 1-1z"/></svg>`;

export default async function initLogin() {
  setNoIndex();
  setMeta({
    title: `Sign in | ${SITE_NAME}`,
    description: `Sign in to ${SITE_NAME} to chat with sellers, save favourites and post ads.`,
    robots: "noindex, nofollow",
  });

  if (handleGoogleCallbackFromUrl()) {
    navigate("/", { replace: true });
    return;
  }

  const remembered = localStorage.getItem("rememberEmail") || "";
  const root =
    document.getElementById("page-root") || document.querySelector("main");
  let showPassword = false;

  root.innerHTML = `
  <section class="auth-page">
    <div class="auth-page__logo-wrap">
      <a href="/"><img src="${FOOTER_LOGO_SRC}" alt="${SITE_NAME}" style="height:70px;width:auto;object-fit:contain" /></a>
    </div>
    <div class="auth-card">
      <div class="auth-card__tabs" role="tablist">
        <button type="button" role="tab" aria-selected="true" class="auth-card__tab auth-card__tab--active">Sign in</button>
        <button type="button" role="tab" aria-selected="false" class="auth-card__tab" id="tab-signup">Create Account</button>
      </div>
      <div class="auth-card__body">
        <form class="auth-form-signin" id="login-form" novalidate>
          <div class="auth-field">
            <label for="auth-email">Email</label>
            <input class="auth-input" id="auth-email" name="email" type="email" autocomplete="email" placeholder="you@example.com" required value="${remembered}" />
          </div>
          <div class="auth-field">
            <label for="auth-password">Password</label>
            <div class="auth-field__wrap">
              <input class="auth-input auth-input--password" id="auth-password" name="password" type="password" autocomplete="current-password" placeholder="••••••••" required />
              <button type="button" class="auth-field__toggle" id="toggle-pw" aria-label="Show password">${eyeOff}</button>
            </div>
          </div>
          <div class="auth-row-between">
            <label class="auth-check">
              <input type="checkbox" id="remember" ${remembered ? "checked" : ""} />
              Keep me signed in
            </label>
            <a class="auth-link" href="/forgot-password.html">Forgot password?</a>
          </div>
          <button class="auth-btn-primary" type="submit" id="login-submit">Sign in</button>
        </form>
        <div class="auth-social-row">
          <button type="button" class="auth-social-btn auth-social-btn--fb" id="fb-btn">${fbIcon} Facebook</button>
          <button type="button" class="auth-social-btn auth-social-btn--google" id="google-btn">
            <img src="${GOOGLE_ICON}" alt="" width="18" height="18" />
            Google
          </button>
        </div>
        <p class="auth-footer-link">New Customer? <button type="button" id="create-account">Create account</button></p>
      </div>
    </div>
  </section>`;

  const goSignup = () => {
    const email = document.getElementById("auth-email")?.value?.trim();
    if (email) sessionStorage.setItem("prefillEmail", email);
    navigate("/SinUpForm.html");
  };

  document.getElementById("tab-signup")?.addEventListener("click", goSignup);
  document.getElementById("create-account")?.addEventListener("click", goSignup);
  document.getElementById("toggle-pw")?.addEventListener("click", () => {
    showPassword = !showPassword;
    const input = document.getElementById("auth-password");
    const btn = document.getElementById("toggle-pw");
    if (input) input.type = showPassword ? "text" : "password";
    if (btn) {
      btn.innerHTML = showPassword ? eyeOpen : eyeOff;
      btn.setAttribute("aria-label", showPassword ? "Hide password" : "Show password");
    }
  });
  document.getElementById("google-btn")?.addEventListener("click", googleLogin);
  document.getElementById("fb-btn")?.addEventListener("click", facebookStub);

  document.getElementById("login-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("login-submit");
    btn.disabled = true;
    btn.textContent = "Signing in…";
    try {
      await loginWithEmail({
        email: document.getElementById("auth-email").value.trim(),
        password: document.getElementById("auth-password").value,
        rememberMe: document.getElementById("remember").checked,
      });
      navigate("/", { replace: true });
    } catch (err) {
      toastError(err.message || "Login failed");
      btn.disabled = false;
      btn.textContent = "Sign in";
    }
  });
}
