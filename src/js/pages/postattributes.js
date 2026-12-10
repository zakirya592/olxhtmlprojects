import { endpoints } from "../api.js";
import { getUser, getUserId, requireAuth } from "../authentication.js";
import { escapeHtml } from "../utils.js";
import { toastError, toastSuccess } from "../toast.js";
import { setMeta, setNoIndex } from "../seo.js";
import { FOOTER_LOGO_SRC, SITE_NAME } from "../config.js";
import { currencies } from "../data/currencies.js";

const backArrow22 = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>`;

function headerPostHtml() {
  return `
  <header class="sell-headerpost">
    <div class="sell-headerpost__inner">
      <button type="button" class="sell-headerpost__back" id="headerpost-back">
        ${backArrow22}<span>Back</span>
      </button>
      <a class="sell-headerpost__logo" href="/" aria-label="${SITE_NAME} home">
        <img src="${FOOTER_LOGO_SRC}" alt="${SITE_NAME}" />
      </a>
      <div class="sell-headerpost__spacer" aria-hidden="true"></div>
    </div>
  </header>`;
}

function formatPrice(value) {
  const cleanValue = String(value || "").replace(/\D/g, "");
  return cleanValue.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const s = document.createElement("script");
    s.src = src;
    s.onload = () => resolve();
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

function loadCss(href) {
  if (document.querySelector(`link[href="${href}"]`)) return;
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = href;
  document.head.appendChild(l);
}

async function ensureQuill() {
  if (window.Quill) return window.Quill;
  loadCss("https://cdn.jsdelivr.net/npm/quill@1.3.7/dist/quill.snow.css");
  await loadScript("https://cdn.jsdelivr.net/npm/quill@1.3.7/dist/quill.min.js");
  return window.Quill;
}

function asArray(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

export default async function initPostAttributes() {
  setNoIndex();
  setMeta({
    title: `Ad details | ${SITE_NAME}`,
    description: "Complete your ad.",
    robots: "noindex, nofollow",
  });
  if (!requireAuth()) return;

  const main =
    document.querySelector("main") || document.getElementById("page-root");
  main.classList.add("site-main");
  main.style.padding = "0";

  let category;
  let subCategory;
  let footer;
  try {
    category = JSON.parse(sessionStorage.getItem("category") || "null");
    subCategory = JSON.parse(sessionStorage.getItem("subCategories") || "null");
    footer = JSON.parse(sessionStorage.getItem("footer") || "null");
  } catch {
    /* ignore */
  }

  if (!category || !subCategory) {
    window.location.href = "/Post.html";
    return;
  }

  const state = {
    images: Array(6).fill(null),
    imageUrls: Array(6).fill(""),
    fields: [],
    conditions: [],
    deviceTypes: [],
    formModels: {},
    selectedCondition: null,
    selectedDeviceType: null,
    title: "",
    description: "",
    location: "",
    price: "",
    currency: "₨",
    displayName: getUser()?.username || "",
    phone: getUser()?.phone || "",
    loading: false,
  };

  let quill = null;

  const setLoading = (on) => {
    state.loading = on;
    const el = main.querySelector(".post-attr-loading");
    if (el) el.hidden = !on;
  };

  const bindHeader = () => {
    document.getElementById("headerpost-back")?.addEventListener("click", () => {
      if (window.history.length > 1) window.history.back();
      else window.location.href = "/Post.html";
    });
  };

  const currencyOptionsHtml = () => {
    let selectedAssigned = false;
    return currencies
      .map((c) => {
        const match = c.symbol === state.currency && !selectedAssigned;
        if (match) selectedAssigned = true;
        return `<option value="${escapeHtml(c.symbol)}" data-code="${escapeHtml(
          c.code
        )}" ${match ? "selected" : ""}>${escapeHtml(c.name)} (${escapeHtml(
          c.code
        )})</option>`;
      })
      .join("");
  };

  const pillsHtml = (options, selected, model) => {
    if (!options?.length) return `<div class="post-attr-empty">No options</div>`;
    return `<div class="post-attr-pills" data-pill-model="${escapeHtml(model)}">
      ${options
        .map(
          (option) =>
            `<button type="button" class="post-attr-pill ${
              selected === option.name ? "post-attr-pill--active" : ""
            }" data-pill-name="${escapeHtml(option.name)}">${escapeHtml(
              option.name
            )}</button>`
        )
        .join("")}
    </div>`;
  };

  const selectHtml = (field) => {
    const options = Array.isArray(field.data) ? field.data : [];
    const selected = state.formModels[field.model];
    const selectedId = selected?._id || "";
    return `<select class="post-attr-input" data-model-select="${escapeHtml(
      field.model
    )}">
      <option value="">Select ${escapeHtml(field.model)}</option>
      ${options
        .map(
          (opt) =>
            `<option value="${escapeHtml(opt._id)}" ${
              opt._id === selectedId ? "selected" : ""
            }>${escapeHtml(opt.name || "")}</option>`
        )
        .join("")}
    </select>`;
  };

  const fieldsBlockHtml = () => {
    if (!state.fields.length) return "";
    return `<div class="post-attr-section post-attr-fields-block">
      ${state.fields
        .map((field) => {
          if (!field?.model) return "";
          let control = "";
          if (field.model === "Condition") {
            control = pillsHtml(
              state.conditions,
              state.selectedCondition,
              "Condition"
            );
          } else if (field.model === "DeviceType") {
            control = pillsHtml(
              state.deviceTypes,
              state.selectedDeviceType,
              "DeviceType"
            );
          } else if (Array.isArray(field.data) && field.data.length) {
            control = selectHtml(field);
          } else {
            control = `<input type="text" class="post-attr-input" data-model-text="${escapeHtml(
              field.model
            )}" placeholder="Select ${escapeHtml(
              field.model
            )}" value="${escapeHtml(
              state.formModels[field.model]?.name ||
                state.formModels[field.model] ||
                ""
            )}" />`;
          }
          return `<div class="post-attr-row">
            <label class="post-attr-label">${escapeHtml(
              field.model
            )} <span class="post-attr-req">*</span></label>
            <div class="post-attr-field">${control}</div>
          </div>`;
        })
        .join("")}
    </div>`;
  };

  const uploadGridHtml = () => `<div class="post-attr-upload-grid">
    ${state.images
      .map((image, index) => {
        const preview = state.imageUrls[index];
        return `<div class="post-attr-upload-slot">
          <input type="file" accept="image/*" class="hidden" id="image-upload-${index}" data-img-index="${index}" multiple />
          <label for="image-upload-${index}">
            <div class="post-attr-upload-box">
              ${
                preview
                  ? `<img src="${preview}" alt="Uploaded ${index + 1}" />`
                  : `<span class="post-attr-upload-placeholder">+</span>`
              }
            </div>
          </label>
        </div>`;
      })
      .join("")}
  </div>`;

  function renderShell() {
    main.innerHTML = `
    <div class="post-attr-page">
      ${headerPostHtml()}
      <div class="post-attr-inner">
        <h1 class="post-attr-title">Create a new Ad</h1>
        <div class="post-attr-loading" ${state.loading ? "" : "hidden"}>
          <div class="post-attr-spinner" aria-label="Loading"></div>
        </div>
        <div class="post-attr-card">
          <form id="post-attr-form" novalidate>
            <div class="post-attr-section">
              <div class="post-attr-row">
                <label class="post-attr-label">Upload Images</label>
                <div class="post-attr-field" id="post-attr-uploads">${uploadGridHtml()}</div>
              </div>
            </div>
            <div id="post-attr-dynamic">${fieldsBlockHtml()}</div>
            <div class="post-attr-section">
              <div class="post-attr-row">
                <label class="post-attr-label">Ad title <span class="post-attr-req">*</span></label>
                <div class="post-attr-field">
                  <input type="text" class="post-attr-input" id="post-attr-title" placeholder="Enter title" value="${escapeHtml(
                    state.title
                  )}" />
                </div>
              </div>
              <div class="post-attr-row">
                <label class="post-attr-label">Description <span class="post-attr-req">*</span></label>
                <div class="post-attr-field post-attr-quill">
                  <div id="post-attr-editor"></div>
                </div>
              </div>
              <div class="post-attr-row">
                <label class="post-attr-label">Location <span class="post-attr-req">*</span></label>
                <div class="post-attr-field">
                  <input type="text" class="post-attr-input" id="post-attr-location" placeholder="Enter Location" value="${escapeHtml(
                    state.location
                  )}" />
                </div>
              </div>
            </div>
            <div class="post-attr-section">
              <div class="post-attr-row">
                <label class="post-attr-label" for="post-attr-currency">Select Currency</label>
                <div class="post-attr-field">
                  <select id="post-attr-currency" class="post-attr-input">
                    ${currencyOptionsHtml()}
                  </select>
                </div>
              </div>
              <div class="post-attr-row">
                <label class="post-attr-label">Price <span class="post-attr-req">*</span></label>
                <div class="post-attr-field">
                  <div class="post-attr-price-wrap">
                    <span class="post-attr-price-prefix" id="post-attr-currency-prefix">${escapeHtml(
                      state.currency
                    )}:</span>
                    <input type="text" class="post-attr-input post-attr-input--price" id="post-attr-price" placeholder="Enter price" value="${escapeHtml(
                      state.price
                    )}" />
                  </div>
                </div>
              </div>
            </div>
            <div class="post-attr-section">
              <div class="post-attr-row">
                <label class="post-attr-label">Name</label>
                <div class="post-attr-field">
                  <input type="text" class="post-attr-input" id="post-attr-name" placeholder="Enter your Name" value="${escapeHtml(
                    state.displayName
                  )}" />
                </div>
              </div>
              <div class="post-attr-row">
                <label class="post-attr-label">Your phone number</label>
                <div class="post-attr-field post-attr-phone">
                  <div class="post-attr-phone-row">
                    <span class="post-attr-phone-flag" title="Pakistan">🇵🇰 +92</span>
                    <input type="tel" class="post-attr-input" id="post-attr-phone" placeholder="Phone number" autocomplete="tel" value="${escapeHtml(
                      state.phone
                    )}" />
                  </div>
                </div>
              </div>
            </div>
            <div class="post-attr-section">
              <button type="button" class="post-attr-submit" id="post-attr-submit">Post Ad</button>
            </div>
          </form>
        </div>
      </div>
    </div>`;
    bindHeader();
    bindStatic();
    refreshDynamicBindings();
    initEditor();
  }

  function refreshUploads() {
    const host = document.getElementById("post-attr-uploads");
    if (!host) return;
    host.innerHTML = uploadGridHtml();
    bindUploads();
  }

  function refreshDynamic() {
    const host = document.getElementById("post-attr-dynamic");
    if (!host) return;
    host.innerHTML = fieldsBlockHtml();
    refreshDynamicBindings();
  }

  function bindUploads() {
    main.querySelectorAll("[data-img-index]").forEach((input) => {
      input.addEventListener("change", (e) => {
        const start = Number(e.target.dataset.imgIndex);
        const files = [...(e.target.files || [])];
        files.forEach((file, i) => {
          const idx = start + i;
          if (idx >= state.images.length) return;
          if (state.imageUrls[idx]) URL.revokeObjectURL(state.imageUrls[idx]);
          state.images[idx] = file;
          state.imageUrls[idx] = URL.createObjectURL(file);
        });
        refreshUploads();
      });
    });
  }

  function refreshDynamicBindings() {
    main.querySelectorAll("[data-pill-model]").forEach((wrap) => {
      const model = wrap.dataset.pillModel;
      wrap.querySelectorAll("[data-pill-name]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const name = btn.dataset.pillName;
          if (model === "Condition") state.selectedCondition = name;
          if (model === "DeviceType") state.selectedDeviceType = name;
          const field = state.fields.find((f) => f.model === model);
          const selected = (field?.data || []).find((item) => item.name === name);
          state.formModels[model] = selected || "";
          refreshDynamic();
        });
      });
    });

    main.querySelectorAll("[data-model-select]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const model = sel.dataset.modelSelect;
        const field = state.fields.find((f) => f.model === model);
        const selected = (field?.data || []).find((item) => item._id === sel.value);
        state.formModels[model] = selected || "";
      });
    });

    main.querySelectorAll("[data-model-text]").forEach((input) => {
      input.addEventListener("input", () => {
        state.formModels[input.dataset.modelText] = input.value;
      });
    });
  }

  function bindStatic() {
    bindUploads();

    document.getElementById("post-attr-title")?.addEventListener("input", (e) => {
      state.title = e.target.value;
    });
    document
      .getElementById("post-attr-location")
      ?.addEventListener("input", (e) => {
        state.location = e.target.value;
      });
    document.getElementById("post-attr-name")?.addEventListener("input", (e) => {
      state.displayName = e.target.value;
    });
    document.getElementById("post-attr-phone")?.addEventListener("input", (e) => {
      state.phone = e.target.value;
    });
    document.getElementById("post-attr-price")?.addEventListener("input", (e) => {
      state.price = formatPrice(e.target.value);
      e.target.value = state.price;
    });
    document
      .getElementById("post-attr-currency")
      ?.addEventListener("change", (e) => {
        state.currency = e.target.value;
        const prefix = document.getElementById("post-attr-currency-prefix");
        if (prefix) prefix.textContent = `${state.currency}:`;
      });
    document
      .getElementById("post-attr-submit")
      ?.addEventListener("click", handleSubmit);
  }

  async function initEditor() {
    const host = document.getElementById("post-attr-editor");
    if (!host) return;
    try {
      const Quill = await ensureQuill();
      quill = new Quill(host, {
        theme: "snow",
        placeholder: "Describe the item you're selling",
        modules: {
          toolbar: [
            [{ list: "ordered" }, { list: "bullet" }],
            ["link"],
            [{ color: [] }],
          ],
          clipboard: { matchVisual: false },
        },
      });
      if (state.description) {
        quill.root.innerHTML = state.description;
      }
      quill.on("text-change", () => {
        state.description = quill.root.innerHTML;
      });
    } catch {
      host.innerHTML = `<textarea class="post-attr-input" id="post-attr-description" rows="6" placeholder="Describe the item you're selling">${escapeHtml(
        state.description.replace(/<[^>]+>/g, "")
      )}</textarea>`;
      document
        .getElementById("post-attr-description")
        ?.addEventListener("input", (e) => {
          state.description = e.target.value;
        });
    }
  }

  async function applyFieldsPayload(payload) {
    const list = asArray(payload);
    state.fields = list;
    const firstWithModel = list.find((item) => item.model);
    void firstWithModel;
    const conditionData = list.find((item) => item.model === "Condition");
    state.conditions = conditionData?.data || [];
    const deviceTypeData = list.find((item) => item.model === "DeviceType");
    state.deviceTypes = deviceTypeData?.data || [];
  }

  async function fetchFields() {
    setLoading(true);
    try {
      if (footer?._id) {
        try {
          const byFooter = await endpoints.brandsByFooter(footer._id);
          await applyFieldsPayload(byFooter);
        } catch {
          /* fall through to subcategory */
        }
      }
      try {
        const bySub = await endpoints.filterMaster(subCategory._id);
        await applyFieldsPayload(bySub);
      } catch {
        /* keep footer fields if any */
      }
    } finally {
      setLoading(false);
      refreshDynamic();
    }
  }

  async function hydrateUser() {
    const id = getUserId();
    if (!id) return;
    try {
      const data = await endpoints.getUser(id);
      const user = data?.data || data || {};
      if (user.username) {
        state.displayName = user.username;
        const nameInput = document.getElementById("post-attr-name");
        if (nameInput) nameInput.value = user.username;
      }
      if (user.phone) {
        state.phone = String(user.phone);
        const phoneInput = document.getElementById("post-attr-phone");
        if (phoneInput) phoneInput.value = state.phone;
      }
    } catch {
      /* optional */
    }
  }

  async function handleSubmit() {
    const description = quill
      ? quill.root.innerHTML
      : state.description;
    const plainDesc = description.replace(/<[^>]+>/g, "").trim();

    if (!state.title.trim()) {
      toastError("Please enter an ad title");
      return;
    }
    if (!plainDesc) {
      toastError("Please enter a description");
      return;
    }
    if (!state.location.trim()) {
      toastError("Please enter a location");
      return;
    }
    if (!state.price.trim()) {
      toastError("Please enter a price");
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.append("name", state.title.trim());
    formData.append("description", description);
    formData.append("price", state.price);
    formData.append("location", state.location.trim());
    formData.append("User", getUserId() || "");
    formData.append("Category", category._id || "");
    formData.append("SubCategory", subCategory._id || "");
    formData.append("currency", state.currency);
    if (footer?._id) formData.append("FooterCategory", footer._id);

    state.images.forEach((image) => {
      if (image) formData.append("images", image);
    });

    state.fields.forEach((field) => {
      if (!field.model) return;
      const value = state.formModels[field.model];
      const id = value?._id;
      if (id) formData.append(field.model, id);
    });

    try {
      await endpoints.createProduct(formData);
      sessionStorage.removeItem("updateBrandData");
      toastSuccess("Your ad has been added successfully");
      window.location.href = "/Post.html";
    } catch (err) {
      toastError(err?.message || "Error");
    } finally {
      setLoading(false);
    }
  }

  renderShell();
  await Promise.all([fetchFields(), hydrateUser()]);
}
