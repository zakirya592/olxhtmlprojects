import { endpoints } from "../api.js";
import { toastError, toastSuccess } from "../toast.js";
import { FOOTER_LOGO_SRC, SITE_NAME } from "../config.js";
import { setMeta, setNoIndex } from "../seo.js";

export default async function initForgot() {
  setNoIndex();
  setMeta({ title: `Forgot password | ${SITE_NAME}`, robots: "noindex, nofollow" });
  const root = document.getElementById("page-root") || document.querySelector("main");
  root.innerHTML = `
  <section class="auth-page">
    <div class="auth-page__logo-wrap">
      <a href="/"><img src="${FOOTER_LOGO_SRC}" alt="${SITE_NAME}" style="height:70px;width:auto;object-fit:contain" /></a>
    </div>
    <div class="auth-card">
      <div class="auth-card__body">
        <h1 class="auth-card__heading">Forgot password</h1>
        <p class="auth-card__sub">Enter your email and we’ll send a one-time code.</p>
        <form id="forgot-form">
          <div class="auth-field"><label>Email</label><input class="auth-input" name="email" type="email" required placeholder="you@example.com" /></div>
          <button class="auth-btn-primary" type="submit">Send OTP</button>
        </form>
        <p class="auth-footer-link"><a href="/LoginForm.html">Back to sign in</a></p>
      </div>
    </div>
  </section>`;
  document.getElementById("forgot-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = e.target.email.value.trim();
    try {
      await endpoints.sendOtp(email);
      localStorage.setItem("emailget", email);
      toastSuccess("OTP sent");
      window.location.href = "/Otp.html";
    } catch (err) {
      toastError(err.message);
    }
  });
}