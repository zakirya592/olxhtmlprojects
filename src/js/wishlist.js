import { endpoints } from "./api.js";
import { getUserId, isLoggedIn, requireAuth } from "./authentication.js";
import { toastError, toastSuccess } from "./toast.js";

export async function fetchWishlist() {
  const uid = getUserId();
  if (!uid) return [];
  const data = await endpoints.wishlist(uid);
  return data?.products || data || [];
}

export async function toggleWishlist(productId) {
  if (!requireAuth()) return null;
  const uid = getUserId();
  if (!uid) {
    toastError("Please log in again.");
    return null;
  }
  try {
    const res = await endpoints.toggleWishlist(uid, productId);
    toastSuccess(res?.message || "Wishlist updated");
    return res;
  } catch (e) {
    toastError(e.message || "Wishlist error");
    throw e;
  }
}

export function bindWishlistButtons(root = document) {
  root.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-wishlist-id]");
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    if (!isLoggedIn()) {
      import("./router.js").then(({ navigate }) => navigate("/LoginForm.html"));
      return;
    }
    const id = btn.getAttribute("data-wishlist-id");
    btn.disabled = true;
    try {
      await toggleWishlist(id);
      btn.classList.toggle("is-active");
    } finally {
      btn.disabled = false;
    }
  });
}