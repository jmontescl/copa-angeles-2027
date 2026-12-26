export const $ = (id) => document.getElementById(id);

export function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}

export function getValue(object, ...keys) {
  for (const key of keys) {
    if (object && object[key] !== undefined && object[key] !== null) return object[key];
  }
  return null;
}

export function category(team) {
  return String(getValue(team, "categoria", "categoría") ?? "");
}

export function prettyDate(value) {
  if (!value) return "Fecha por definir";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Fecha por definir"
    : date.toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" });
}

let toastTimer;
export function notify(message) {
  const toast = $("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.style.display = "block";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.style.display = "none"; }, 3500);
}

export function showError(error) {
  console.error(error);
  notify(error?.message || "Ocurrió un error. Revisa permisos y nombres de columnas en Supabase.");
}
