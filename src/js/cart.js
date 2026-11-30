/**
 * This marketplace has no shopping cart / checkout.
 * Compare-list helpers are provided for feature parity with the React app.
 */
export function getCompareList() {
  try {
    return JSON.parse(localStorage.getItem("compareProducts") || "[]");
  } catch {
    return [];
  }
}

export function clearCompareList() {
  localStorage.removeItem("compareProducts");
}