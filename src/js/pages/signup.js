import { endpoints } from "../api.js";
import { facebookStub, googleSignup } from "../authentication.js";
import { toastError, toastSuccess } from "../toast.js";
import { GOOGLE_ICON, SITE_NAME } from "../config.js";
import { setMeta, setNoIndex } from "../seo.js";
import { escapeHtml } from "../utils.js";

const CNIC_FRONT = "/assets/images/CNICfront.jpg";
const CNIC_BACK = "/assets/images/CNICback.jpg";

const eyeOpen = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
const eyeOff = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M17.94 17.94A10.94 10.94 0 0112 20c-7 0-11-8-11-8a21.8 21.8 0 015.06-5.94M9.9 4.24A10.94 10.94 0 0112 4c7 0 11 8 11 8a21.9 21.9 0 01-2.16 3.19M1 1l22 22M14.12 14.12A3 3 0 019.88 9.88"/></svg>`;

function previewUrl(file, fallback) {
  if (file instanceof File) return URL.createObjectURL(file);
  return fallback || "";
}

export default async function initSignup() {
  setNoIndex();
  setMeta({
    title: `Create account | ${SITE_NAME}`,
    description: `Join ${SITE_NAME} to post ads and message buyers and sellers.`,
    robots: "noindex, nofollow",
  });

  const prefill = sessionStorage.getItem("prefillEmail") || "";
  sessionStorage.removeItem("prefillEmail");

  const root =
    document.getElementById("page-root") || document.querySelector("main");

  let state = {
    status: "",
    isChecked: false,
    showPassword: false,
    phone: "92",
    phoneError: "",
    idCardNo: "",
    taxNo: "",
    bizFile: null,
    frontCnic: null,
    backCnic: null,
    termsOpen: false,
  };

  function formatIdCard(raw) {
    const digits = String(raw || "").replace(/\D/g, "").slice(0, 13);
    if (digits.length <= 5) return digits;
    if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
    return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
  }

  function render() {
    const isBiz = state.status === "Gemstone" || state.status === "wholesale";
    const bizImg = previewUrl(state.bizFile, "");
    const frontImg = previewUrl(state.frontCnic, CNIC_FRONT);
    const backImg = previewUrl(state.backCnic, CNIC_BACK);

    root.innerHTML = `
    <section class="auth-signup-page">
      <div class="auth-signup-card">
        <h1 class="auth-signup-title">Create a new account</h1>
        <form id="signup-form" novalidate>
          <div class="auth-signup-field">
            <label for="name">User Name</label>
            <input type="text" required id="name" name="username" placeholder="User Name" class="auth-signup-input" />
          </div>
          <div class="auth-signup-field">
            <label for="email">Email</label>
            <input type="email" id="email" name="email" required value="${escapeHtml(prefill)}" placeholder="Enter your Email" class="auth-signup-input" />
          </div>
          <div class="auth-signup-field auth-signup-phone-wrap">
            <label for="landline">Phone Number</label>
            <div class="auth-signup-phone-row">
              <span class="auth-signup-phone-prefix">+92</span>
              <input type="tel" id="landline" name="phone" class="auth-signup-input" placeholder="3XXXXXXXXX" inputmode="numeric" value="${escapeHtml(state.phone.replace(/^92/, ""))}" />
            </div>
            ${state.phoneError ? `<p class="auth-signup-error">${escapeHtml(state.phoneError)}</p>` : ""}
          </div>
          <div class="auth-signup-field">
            <label for="password">Password</label>
            <div class="auth-signup-pass-wrap">
              <input type="${state.showPassword ? "text" : "password"}" id="password" name="password" required minlength="6" placeholder="Enter password" class="auth-signup-input auth-signup-input--password" />
              <button type="button" class="auth-signup-eye" id="toggle-pw" aria-label="${state.showPassword ? "Hide password" : "Show password"}">${state.showPassword ? eyeOpen : eyeOff}</button>
            </div>
          </div>
          <div class="auth-signup-field">
            <label for="dateOfBirth">Date of birth</label>
            <input type="date" id="dateOfBirth" name="dateOfBirth" class="auth-signup-input" />
          </div>
          <div class="auth-signup-field">
            <label for="address">Address</label>
            <input type="text" id="address" name="address" placeholder="Address" class="auth-signup-input" />
          </div>
          <div class="auth-signup-field">
            <label for="aboutMe">About me</label>
            <textarea id="aboutMe" name="aboutMe" rows="2" class="auth-signup-input" placeholder="About me"></textarea>
          </div>
          <div class="auth-signup-field">
            <label for="status">Status</label>
            <select id="status" name="status" class="auth-signup-input auth-signup-select">
              <option value="">-- status --</option>
              <option value="Gemstone" ${state.status === "Gemstone" ? "selected" : ""}>Gemstone</option>
              <option value="wholesale" ${state.status === "wholesale" ? "selected" : ""}>Wholesale</option>
            </select>
          </div>

          ${
            isBiz
              ? `<div class="auth-signup-extra">
                  <p class="auth-signup-extra-title">Business Details</p>
                  <div class="auth-signup-field">
                    <label for="idCardNumber">ID card / Passport Number</label>
                    <input type="text" id="idCardNumber" class="auth-signup-input" placeholder="Enter your ID card / Passport Number" value="${escapeHtml(state.idCardNo)}" />
                  </div>
                  <div class="auth-signup-field">
                    <label for="taxNumber">Tax No</label>
                    <input type="text" id="taxNumber" class="auth-signup-input" placeholder="Enter Tax No" value="${escapeHtml(state.taxNo)}" />
                  </div>
                  <div class="auth-signup-upload-grid">
                    <div class="auth-signup-upload-box">
                      <label>Business Certificate</label>
                      <img src="${escapeHtml(bizImg || CNIC_FRONT)}" alt="Business Certificate" id="biz-preview" />
                      <label for="file-inputs" class="auth-signup-choose">Choose file</label>
                      <input id="file-inputs" type="file" accept="image/*" style="display:none" />
                    </div>
                    <div class="auth-signup-upload-box">
                      <label>Front CNIC</label>
                      <img src="${escapeHtml(frontImg)}" alt="Front CNIC" />
                      <label for="frontCNIC" class="auth-signup-choose">Upload</label>
                      <input id="frontCNIC" type="file" accept="image/*" style="display:none" />
                    </div>
                    <div class="auth-signup-upload-box">
                      <label>Back CNIC</label>
                      <img src="${escapeHtml(backImg)}" alt="Back CNIC" />
                      <label for="backcnic" class="auth-signup-choose">Upload</label>
                      <input id="backcnic" type="file" accept="image/*" style="display:none" />
                    </div>
                  </div>
                </div>`
              : ""
          }

          <div class="auth-signup-terms">
            <input id="remember" type="checkbox" ${state.isChecked ? "checked" : ""} />
            <label for="remember">Accept Term &amp; Conditions</label>
          </div>

          <button type="submit" class="auth-signup-btn" id="signup-submit">Sign Up</button>
        </form>

        <div class="auth-signup-divider"><span>OR</span></div>
        <button type="button" class="auth-signup-google" id="google-btn">
          <img src="${GOOGLE_ICON}" alt="" />
          Signup with Google
        </button>
        <p class="auth-signup-footer">
          Already have an account?
          <button type="button" id="go-login">Login</button>
        </p>
      </div>

      ${
        state.termsOpen
          ? `<div class="auth-terms-overlay" id="terms-overlay" role="dialog" aria-modal="true">
              <div class="auth-terms-modal">
                <button type="button" class="auth-terms-close" id="terms-close" aria-label="Close">×</button>
                <h2 class="auth-terms-title">Terms &amp; Conditions</h2>
                <hr />
                <div class="auth-terms-body">
                  <p><strong>Terms and Conditions for Sellers on pakardai.com</strong></p>
                  <p>Welcome to pakardai.com. These Terms and Conditions govern your use of our website as a seller. By registering as a seller on pakardai.com, you agree to the following terms.</p>
                  <p><strong>1. Seller Registration</strong><br/>You must provide accurate, current, and complete information during registration. pakardai.com may verify seller identity.</p>
                  <p><strong>2. Seller Responsibilities</strong><br/>Provide accurate listings. Misrepresentation and prohibited items are not allowed.</p>
                  <p><strong>3. Fees &amp; Payments</strong><br/>Any applicable fees will be disclosed on the platform.</p>
                  <p><strong>4. Account Termination</strong><br/>We may suspend or terminate accounts that violate these terms.</p>
                </div>
                <div class="auth-terms-actions">
                  <button type="button" class="auth-terms-decline" id="terms-decline">Decline</button>
                  <button type="button" class="auth-terms-accept" id="terms-accept">Accept</button>
                </div>
              </div>
            </div>`
          : ""
      }
    </section>`;

    bind();
  }

  function bind() {
    document.getElementById("go-login")?.addEventListener("click", () => {
      window.location.href = "/LoginForm.html";
    });
    document.getElementById("google-btn")?.addEventListener("click", googleSignup);
    document.getElementById("toggle-pw")?.addEventListener("click", () => {
      state.showPassword = !state.showPassword;
      const input = document.getElementById("password");
      const btn = document.getElementById("toggle-pw");
      if (input) input.type = state.showPassword ? "text" : "password";
      if (btn) {
        btn.innerHTML = state.showPassword ? eyeOpen : eyeOff;
        btn.setAttribute("aria-label", state.showPassword ? "Hide password" : "Show password");
      }
    });

    document.getElementById("status")?.addEventListener("change", (e) => {
      const form = document.getElementById("signup-form");
      const snap = snapshotForm(form);
      state.status = e.target.value;
      render();
      restoreForm(snap);
    });

    document.getElementById("landline")?.addEventListener("input", (e) => {
      const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
      e.target.value = digits;
      state.phone = "92" + digits;
      state.phoneError = "";
      if (state.phone.length > 12) {
        state.phoneError = "Number must be a maximum of 12 digits";
      }
    });

    document.getElementById("remember")?.addEventListener("click", (e) => {
      e.preventDefault();
      if (state.isChecked) {
        state.isChecked = false;
        e.target.checked = false;
        return;
      }
      state.termsOpen = true;
      const form = document.getElementById("signup-form");
      const snap = snapshotForm(form);
      render();
      restoreForm(snap);
    });

    document.getElementById("terms-accept")?.addEventListener("click", () => {
      state.isChecked = true;
      state.termsOpen = false;
      const form = document.getElementById("signup-form");
      const snap = snapshotForm(form);
      render();
      restoreForm(snap);
    });
    document.getElementById("terms-decline")?.addEventListener("click", () => {
      state.isChecked = false;
      state.termsOpen = false;
      const form = document.getElementById("signup-form");
      const snap = snapshotForm(form);
      render();
      restoreForm(snap);
    });
    document.getElementById("terms-close")?.addEventListener("click", () => {
      state.isChecked = false;
      state.termsOpen = false;
      const form = document.getElementById("signup-form");
      const snap = snapshotForm(form);
      render();
      restoreForm(snap);
    });

    document.getElementById("idCardNumber")?.addEventListener("input", (e) => {
      state.idCardNo = formatIdCard(e.target.value);
      e.target.value = state.idCardNo;
    });
    document.getElementById("taxNumber")?.addEventListener("input", (e) => {
      state.taxNo = e.target.value;
    });

    document.getElementById("file-inputs")?.addEventListener("change", (e) => {
      state.bizFile = e.target.files?.[0] || null;
      const form = document.getElementById("signup-form");
      const snap = snapshotForm(form);
      render();
      restoreForm(snap);
    });
    document.getElementById("frontCNIC")?.addEventListener("change", (e) => {
      state.frontCnic = e.target.files?.[0] || null;
      const form = document.getElementById("signup-form");
      const snap = snapshotForm(form);
      render();
      restoreForm(snap);
    });
    document.getElementById("backcnic")?.addEventListener("change", (e) => {
      state.backCnic = e.target.files?.[0] || null;
      const form = document.getElementById("signup-form");
      const snap = snapshotForm(form);
      render();
      restoreForm(snap);
    });

    document.getElementById("signup-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!state.isChecked) {
        toastError("Please accept the Terms & Conditions.");
        return;
      }
      const form = e.target;
      const phone = "92" + String(form.phone?.value || "").replace(/\D/g, "");
      const fd = new FormData();
      fd.append("username", form.username.value.trim());
      fd.append("email", form.email.value.trim());
      fd.append("password", form.password.value);
      fd.append("dateOfBirth", form.dateOfBirth?.value || "");
      fd.append("aboutMe", form.aboutMe?.value || "");
      fd.append("phone", phone);
      fd.append("address", form.address?.value || "");
      fd.append("image", null);

      const isBiz = state.status === "Gemstone" || state.status === "wholesale";
      if (isBiz) {
        fd.append("isGemstone", "true");
        if (state.bizFile) fd.append("pictureBusinessCertificate", state.bizFile);
        if (state.frontCnic) fd.append("frontImage", state.frontCnic);
        if (state.backCnic) fd.append("backImage", state.backCnic);
        fd.append("taxNo", state.taxNo || "");
        fd.append("id_cardNo", state.idCardNo || "");
      }

      const btn = document.getElementById("signup-submit");
      if (btn) {
        btn.disabled = true;
        btn.textContent = "Signing up…";
      }
      try {
        await endpoints.register(fd);
        toastSuccess("Sign Up has been successfully.");
        window.location.href = "/LoginForm.html";
      } catch (err) {
        toastError(err.message || "Error");
        if (btn) {
          btn.disabled = false;
          btn.textContent = "Sign Up";
        }
      }
    });
  }

  function snapshotForm(form) {
    if (!form) return {};
    const data = {};
    ["username", "email", "password", "dateOfBirth", "address", "aboutMe"].forEach((k) => {
      if (form[k]) data[k] = form[k].value;
    });
    return data;
  }

  function restoreForm(data) {
    const form = document.getElementById("signup-form");
    if (!form || !data) return;
    Object.entries(data).forEach(([k, v]) => {
      if (form[k] != null) form[k].value = v;
    });
  }

  render();
}
