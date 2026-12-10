import { endpoints } from "../api.js";
import { toastError, toastSuccess } from "../toast.js";
import { FOOTER_LOGO_SRC, SITE_NAME } from "../config.js";
import { setMeta, setNoIndex } from "../seo.js";

export default async function initReset() {
  setNoIndex();
  setMeta({ title: `Reset password | ${SITE_NAME}`, robots: "noindex, nofollow" });
  const email = localStorage.getItem("emailget") || "";
  const root = document.getElementById("page-root") || document.querySelector("main");
  root.innerHTML = `
  <section class="auth-page">
    <div class="auth-page__logo-wrap">
      <a href="/"><img src="${FOOTER_LOGO_SRC}" alt="${SITE_NAME}" style="height:70px;width:auto;object-fit:contain" /></a>
    </div>
    <div class="auth-card">
      <div class="auth-card__body">
        <h1 class="auth-card__heading">New password</h1>
        <p class="auth-card__sub">Choose a strong password for ${email || "your account"}.</p>
        <form id="reset-form">
          <div class="auth-field"><label>Password</label><input class="auth-input" name="password" type="password" required minlength="6" /></div>
          <button class="auth-btn-primary" type="submit">Update password</button>
        </form>
        <p class="auth-footer-link"><a href="/LoginForm.html">Back to sign in</a></p>
      </div>
    </div>
  </section>`;
  document.getElementById("reset-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      await endpoints.changePassword({ email, password: e.target.password.value });
      toastSuccess("Password updated");
      window.location.href = "/LoginForm.html";
    } catch (err) {
      toastError(err.message);
    }
  });
}
