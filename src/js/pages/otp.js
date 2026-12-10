import { endpoints } from "../api.js";
import { toastError, toastSuccess } from "../toast.js";
import { FOOTER_LOGO_SRC, SITE_NAME } from "../config.js";
import { setMeta, setNoIndex } from "../seo.js";

export default async function initOtp() {
  setNoIndex();
  setMeta({ title: `Verify OTP | ${SITE_NAME}`, robots: "noindex, nofollow" });
  const email = localStorage.getItem("emailget") || "";
  const root = document.getElementById("page-root") || document.querySelector("main");
  root.innerHTML = `
  <section class="auth-page">
    <div class="auth-page__logo-wrap">
      <a href="/"><img src="${FOOTER_LOGO_SRC}" alt="${SITE_NAME}" style="height:70px;width:auto;object-fit:contain" /></a>
    </div>
    <div class="auth-card">
      <div class="auth-card__body">
        <h1 class="auth-card__heading">Enter OTP</h1>
        <p class="auth-card__sub">Sent to ${email || "your email"}</p>
        <form id="otp-form">
          <div class="auth-field"><label>Code</label><input class="auth-input" name="code" required inputmode="numeric" autocomplete="one-time-code" /></div>
          <button class="auth-btn-primary" type="submit">Verify</button>
        </form>
        <p class="auth-footer-link"><a href="/LoginForm.html">Back to sign in</a></p>
      </div>
    </div>
  </section>`;
  document.getElementById("otp-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      await endpoints.verifyOtp({ email, code: e.target.code.value.trim() });
      toastSuccess("Verified");
      window.location.href = "/reset-password.html";
    } catch (err) {
      toastError(err.message);
    }
  });
}
