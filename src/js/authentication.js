import { BASE_URL } from "./config.js";
import { endpoints } from "./api.js";
import { toastError, toastSuccess, toastInfo } from "./toast.js";

export function getAuthToken() {
  return localStorage.getItem("authToken") || sessionStorage.getItem("authToken") || "";
}

export function isLoggedIn() {
  return !!getAuthToken();
}

export function getUserResponse() {
  try {
    return JSON.parse(localStorage.getItem("userResponse") || "null");
  } catch {
    return null;
  }
}

export function getUserId() {
  const ur = getUserResponse();
  const fromResponse = ur?.data?.user?._id || ur?.user?._id;
  if (fromResponse) return fromResponse;
  const ud = localStorage.getItem("userdata");
  if (ud && ud !== "[object Object]" && !ud.startsWith("{")) return ud;
  try {
    const parsed = JSON.parse(ud || "null");
    return parsed?.user?._id || parsed?._id || "";
  } catch {
    return "";
  }
}

export function getUser() {
  const ur = getUserResponse();
  return ur?.data?.user || ur?.user || null;
}

export function requireAuth(redirect = "/LoginForm.html") {
  if (!isLoggedIn()) {
    import("./router.js")
      .then(({ navigate }) => navigate(redirect))
      .catch(() => {
        window.location.href = redirect;
      });
    return false;
  }
  return true;
}

export function saveLoginSession(apiPayload) {
  // apiPayload is the JSON body from /users/login: { token, user, ... }
  localStorage.setItem("authToken", apiPayload.token);
  localStorage.setItem("userdata", JSON.stringify(apiPayload));
  localStorage.setItem(
    "userResponse",
    JSON.stringify({ data: apiPayload })
  );
}

export function logout() {
  sessionStorage.clear();
  localStorage.clear();
  import("./router.js")
    .then(({ navigate }) => navigate("/"))
    .catch(() => {
      window.location.href = "/";
    });
}

export async function loginWithEmail({ email, password, rememberMe }) {
  const data = await endpoints.login({ email, password });
  if (data?.user?.status !== 1) {
    if (data?.token) localStorage.setItem("authToken", data.token);
    throw new Error("Your account is not Active.");
  }
  if (rememberMe) localStorage.setItem("rememberEmail", email);
  else localStorage.removeItem("rememberEmail");
  saveLoginSession(data);
  toastSuccess("Login has been successful.");
  return data;
}

export function googleLogin() {
  window.location.href = `${BASE_URL}/users/login_with_google`;
}

export function googleSignup() {
  window.location.href = `${BASE_URL}/users/signup_with_google`;
}

export function handleGoogleCallbackFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const token = params.get("token");
  const userId = params.get("userId");
  if (token && userId) {
    localStorage.setItem("authToken", token);
    localStorage.setItem("userdata", userId);
    window.history.replaceState({}, "", window.location.pathname);
    return true;
  }
  return false;
}

export function facebookStub() {
  toastInfo("Facebook sign-in is not connected yet. Please use Google or email.");
}

export { toastError, toastSuccess, toastInfo };