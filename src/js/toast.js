let stack;

function ensureStack() {
  if (!stack) {
    stack = document.createElement("div");
    stack.className = "toast-stack";
    stack.setAttribute("aria-live", "polite");
    document.body.appendChild(stack);
  }
  return stack;
}

export function toast(message, type = "info", ms = 2500) {
  const el = document.createElement("div");
  el.className = `toast toast--${type}`;
  el.textContent = message;
  ensureStack().appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transition = "opacity 0.2s";
    setTimeout(() => el.remove(), 200);
  }, ms);
}

export const toastSuccess = (m) => toast(m, "success");
export const toastError = (m) => toast(m, "error");
export const toastInfo = (m) => toast(m, "info");