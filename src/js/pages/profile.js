import { endpoints } from "../api.js";
import { getUserId, requireAuth } from "../authentication.js";
import { escapeHtml, imageLiveUrl } from "../utils.js";
import { toastError, toastSuccess } from "../toast.js";
import { setMeta, setNoIndex } from "../seo.js";
import { SITE_NAME } from "../config.js";

const eyeOpen = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
const eyeOff = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M17.94 17.94A10.94 10.94 0 0112 20c-7 0-11-8-11-8a21.8 21.8 0 015.06-5.94M9.9 4.24A10.94 10.94 0 0112 4c7 0 11 8 11 8a21.9 21.9 0 01-2.16 3.19M1 1l22 22M14.12 14.12A3 3 0 019.88 9.88"/></svg>`;

export default async function initProfile() {
  setNoIndex();
  setMeta({
    title: `Profile | ${SITE_NAME}`,
    description: "Manage your profile.",
    robots: "noindex, nofollow",
  });
  if (!requireAuth()) return;
  const main = document.querySelector("main.site-main");
  const uid = getUserId();
  main.innerHTML = `<div class="profile-shell"><div class="loading-spinner"></div></div>`;

  let user;
  try {
    const data = await endpoints.getUser(uid);
    user = data?.data || data || {};
  } catch (e) {
    // Fall back to session user so the React-style form still renders
    const sessionUser =
      JSON.parse(localStorage.getItem("userResponse") || "null")?.data?.user ||
      {};
    if (!sessionUser?._id && !sessionUser?.username) {
      main.innerHTML = `<div class="profile-shell empty-state"><p>${escapeHtml(
        e.message || "User not found"
      )}</p></div>`;
      return;
    }
    user = sessionUser;
  }

  let avatar = user?.image
    ? user.image.startsWith("http")
      ? user.image
      : imageLiveUrl(user.image)
    : "/assets/images/profile.png";
  let selectedFile = null;
  let showPassword = false;
  let phoneError = "";

  const render = () => {
    const phoneDigits = String(user.phone || "").replace(/\D/g, "");
    main.innerHTML = `
    <div class="profile-shell">
      <div class="profile-banner">
        <h1 class="profile-banner__title">Edit Profile</h1>
        <p class="profile-banner__sub">Keep your account details updated to build trust with buyers and sellers.</p>
      </div>
      <form class="profile-card" id="profile-form">
        <div class="profile-grid">
          <aside class="profile-aside">
            <h2 class="profile-aside__label">Profile Picture</h2>
            <div class="profile-aside__body">
              <div class="profile-avatar-wrap">
                <img id="profile-avatar" src="${escapeHtml(avatar)}" alt="Profile" class="profile-avatar" />
              </div>
              <label for="file-inputs" class="profile-choose-btn">Choose Image</label>
              <input id="file-inputs" name="image" type="file" accept="image/*" class="profile-file-input" />
              <p class="profile-aside__hint">Use a clear photo for a more trusted profile.</p>
            </div>
          </aside>
          <div class="profile-fields">
            <div class="profile-fields__grid">
              <label class="profile-field" for="name">User Name
                <input id="name" name="username" value="${escapeHtml(user.username || "")}" placeholder="Enter user name" required />
              </label>
              <label class="profile-field" for="email">Email
                <input id="email" name="email" type="email" value="${escapeHtml(user.email || "")}" placeholder="Enter your email" required />
              </label>
              <label class="profile-field" for="dateOfBirth">Date Of Birth
                <input id="dateOfBirth" name="dateOfBirth" type="date" value="${escapeHtml((user.dateOfBirth || "").slice(0, 10))}" required />
              </label>
              <label class="profile-field" for="address">Address
                <input id="address" name="address" value="${escapeHtml(user.address || "")}" placeholder="Enter your address" required />
              </label>
              <label class="profile-field" for="landline">Phone Number
                <div class="profile-phone-row">
                  <span class="profile-phone-prefix" title="Pakistan">🇵🇰 +92</span>
                  <input id="landline" name="phone" value="${escapeHtml(phoneDigits)}" placeholder="Enter your phone number" inputmode="numeric" autocomplete="off" />
                </div>
                ${phoneError ? `<span class="profile-field-error">${escapeHtml(phoneError)}</span>` : ""}
              </label>
              <label class="profile-field profile-field--password" for="password">Password
                <input id="password" name="password" type="${showPassword ? "text" : "password"}" placeholder="Enter password" autocomplete="new-password" />
                <button type="button" class="profile-eye" id="toggle-pass" aria-label="${showPassword ? "Hide password" : "Show password"}">${showPassword ? eyeOpen : eyeOff}</button>
              </label>
              <label class="profile-field profile-field--full" for="aboutMe">About Me
                <textarea id="aboutMe" name="aboutMe" rows="4" placeholder="Tell people a little about yourself">${escapeHtml(user.aboutMe || "")}</textarea>
              </label>
            </div>
            <div class="profile-actions">
              <button class="profile-submit" type="submit">Update Profile</button>
            </div>
          </div>
        </div>
      </form>
    </div>`;

    document.getElementById("file-inputs")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      selectedFile = file;
      avatar = URL.createObjectURL(file);
      const img = document.getElementById("profile-avatar");
      if (img) img.src = avatar;
    });

    document.getElementById("toggle-pass")?.addEventListener("click", () => {
      showPassword = !showPassword;
      const input = document.getElementById("password");
      const btn = document.getElementById("toggle-pass");
      if (input) input.type = showPassword ? "text" : "password";
      if (btn) {
        btn.innerHTML = showPassword ? eyeOpen : eyeOff;
        btn.setAttribute("aria-label", showPassword ? "Hide password" : "Show password");
      }
    });

    document.getElementById("landline")?.addEventListener("input", (e) => {
      let v = e.target.value.replace(/\D/g, "");
      if (v.startsWith("92") && v.length > 12) {
        phoneError = "Number must be a maximum of 12 digits";
        v = v.slice(0, 12);
      } else {
        phoneError = "";
      }
      e.target.value = v;
      const err = document.querySelector(".profile-field-error");
      if (phoneError && !err) {
        e.target.parentElement?.insertAdjacentHTML(
          "afterend",
          `<span class="profile-field-error">${escapeHtml(phoneError)}</span>`
        );
      } else if (!phoneError && err) err.remove();
    });

    document.getElementById("profile-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (phoneError) {
        toastError(phoneError);
        return;
      }
      const form = e.target;
      const fd = new FormData();
      fd.append("username", form.username.value || "");
      fd.append("email", form.email.value || "");
      fd.append("password", form.password.value || "");
      fd.append("dateOfBirth", form.dateOfBirth.value || "");
      fd.append("aboutMe", form.aboutMe.value || "");
      fd.append("phone", form.phone.value || "");
      fd.append("address", form.address.value || "");
      if (selectedFile) fd.append("image", selectedFile);
      else if (user.image) fd.append("image", user.image);
      const btn = form.querySelector(".profile-submit");
      if (btn) {
        btn.disabled = true;
        btn.textContent = "Updating…";
      }
      try {
        await endpoints.updateUser(uid, fd);
        toastSuccess("Profile has been updated successfully.");
        user = {
          ...user,
          username: form.username.value,
          email: form.email.value,
          dateOfBirth: form.dateOfBirth.value,
          aboutMe: form.aboutMe.value,
          phone: form.phone.value,
          address: form.address.value,
        };
      } catch (err) {
        toastError(err.message || "Error");
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.textContent = "Update Profile";
        }
      }
    });
  };

  render();
}
