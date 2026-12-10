import { endpoints } from "../api.js";
import { requireAuth } from "../authentication.js";
import { getQueryParam, escapeHtml, stripHtml } from "../utils.js";
import { toastError, toastSuccess } from "../toast.js";
import { setMeta, setNoIndex } from "../seo.js";
import { SITE_NAME } from "../config.js";

export default async function initUpdateProduct() {
  setNoIndex();
  setMeta({ title: `Edit ad | ${SITE_NAME}`, robots: "noindex, nofollow" });
  if (!requireAuth()) return;
  const id = getQueryParam("id");
  const main = document.querySelector("main.site-main");
  if (!id) {
    main.innerHTML = `<div class="container empty-state"><p>Missing product id</p></div>`;
    return;
  }
  main.innerHTML = `<div class="container"><div class="loading-spinner"></div></div>`;
  let product;
  try {
    const cached = JSON.parse(sessionStorage.getItem("ProductData") || "null");
    if (cached?.ProductData?._id === id) {
      product = cached.ProductData;
    } else {
      product = await endpoints.product(id);
    }
  } catch (e) {
    main.innerHTML = `<div class="container empty-state"><p>${escapeHtml(
      e.message
    )}</p></div>`;
    return;
  }

  main.innerHTML = `
  <div class="container" style="padding:1rem 1rem 3rem;max-width:720px">
    <a href="/MyProduct.html">← My ads</a>
    <form class="form-card" id="edit-form" style="max-width:none">
      <h1 class="page-title">Edit ad</h1>
      <label>Title <input name="name" required value="${escapeHtml(
        product.name || ""
      )}" /></label>
      <label>Description <textarea name="description" rows="6" required>${escapeHtml(
        stripHtml(product.description || "")
      )}</textarea></label>
      <label>Price <input name="price" required value="${escapeHtml(
        String(product.price ?? "")
      )}" /></label>
      <label>Currency <input name="currency" value="${escapeHtml(
        product.currency || "₨"
      )}" /></label>
      <label>Location <input name="location" required value="${escapeHtml(
        product.location || ""
      )}" /></label>
      <label>Add images <input name="images" type="file" accept="image/*" multiple /></label>
      <button class="btn btn-primary" type="submit">Save</button>
    </form>
  </div>`;

  document.getElementById("edit-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target;
    const fd = new FormData();
    fd.append("name", form.name.value);
    fd.append("description", form.description.value);
    fd.append("price", form.price.value.replace(/,/g, ""));
    fd.append("currency", form.currency.value);
    fd.append("location", form.location.value);
    [...(form.images.files || [])].slice(0, 6).forEach((f) => fd.append("images", f));
    try {
      await endpoints.updateProduct(id, fd);
      toastSuccess("Updated");
      window.location.href = "/MyProduct.html";
    } catch (err) {
      toastError(err.message);
    }
  });
}