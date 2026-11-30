import { BASE_URL } from "./config.js";

async function request(path, options = {}) {
  const url = path.startsWith("http") ? path : `${BASE_URL}${path}`;
  const headers = { ...(options.headers || {}) };

  if (options.body && !(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(url, {
    ...options,
    headers,
    body:
      options.body && !(options.body instanceof FormData) && typeof options.body !== "string"
        ? JSON.stringify(options.body)
        : options.body,
  });

  let data = null;
  const text = await res.text();
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    const err = new Error(
      (data && (data.error || data.message)) || `Request failed (${res.status})`
    );
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  get: (path) => request(path),
  post: (path, body, opts) => request(path, { method: "POST", body, ...opts }),
  put: (path, body, opts) => request(path, { method: "PUT", body, ...opts }),
  delete: (path) => request(path, { method: "DELETE" }),
};

export const endpoints = {
  login: (body) => api.post("/users/login", body),
  register: (formData) => api.post("/users", formData),
  getUser: (id) => api.get(`/users/${id}`),
  updateUser: (id, formData) => api.put(`/users/${id}`, formData),
  sendOtp: (email) => api.post("/otp/sendOtpForPasswordChange", { email }),
  verifyOtp: (body) => api.post("/otp/passwordOtpVarify", body),
  changePassword: (body) => api.post("/otp/changePassword", body),
  categories: () => api.get("/category"),
  subCategories: () => api.get("/subCategory"),
  footerCategories: () => api.get("/footerCategory"),
  megamenu: () => api.get("/footerCategory/megamenu"),
  brandsByFooter: (id) => api.get(`/brand/getAllModelsByFooterCategory/${id}`),
  filterMaster: (subCatId) =>
    api.get(`/brand/filter_masterdata_in_subcategory/${subCatId}`),
  categoryProducts: () => api.get("/product/getcategoryproduct"),
  productsByCategoryId: (id, page = 1, limit = 20) =>
    api.get(`/product/getProductsByCategoryId/${id}?page=${page}&limit=${limit}`),
  productsByCategory: (id) => api.get(`/product/getProductsByCategory/${id}`),
  productsByUser: (id) => api.get(`/product/getProductsByUserId/${id}`),
  product: (id) => api.get(`/product/${id}`),
  createProduct: (formData) => api.post("/product", formData),
  updateProduct: (id, formData) => api.put(`/product/${id}`, formData),
  deleteProduct: (id) => api.delete(`/product/${id}`),
  searchProduct: (query) => api.post("/product/searchProduct", { query }),
  wishlist: (userId) => api.get(`/wishlist/${userId}`),
  toggleWishlist: (userId, productId) =>
    api.post(`/wishlist/${userId}`, { productId }),
  comments: (productId) => api.get(`/comment/replay/${productId}`),
  addComment: (body) => api.post("/comment", body),
  replyComment: (body) => api.post("/comment/replay", body),
  chatHistory: (userId, contactId) =>
    api.get(`/chat?userId=${userId}&contactId=${contactId}`),
  myChats: (userId) => api.get(`/chat/getmychat?userId=${userId}`),
  sendChat: (body) => api.post("/chat", body),
  readChat: (senderId, receiverId) =>
    api.post(`/chat/read?senderId=${senderId}&receiverId=${receiverId}`),
  deliverChat: (receiverId) => api.post("/chat/deliver", { receiverId }),
  notifications: (userId) => api.post(`/chat/notification?userId=${userId}`),
  sliders: () => api.get("/slider"),
  about: () => api.get("/about"),
  contact: () => api.get("/about/contact"),
  footerContent: async () => {
    try {
      return await api.get("/api/footerContent");
    } catch {
      return api.get("/footerContent");
    }
  },
};

export default api;