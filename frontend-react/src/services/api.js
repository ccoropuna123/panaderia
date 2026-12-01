const API_URL = import.meta.env.VITE_API_URL || "https://panaderia-r08s.onrender.com/api";
const STORAGE_KEY = "panaderia_la_lucha_react_v1";

export function saveLocalState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
}

export function loadLocalState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

export function clearLocalState() {
  localStorage.removeItem(STORAGE_KEY);
}

export async function syncProductosAPI(productos) {
  try {
    await fetch(`${API_URL}/productos/sync`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productos })
    });
  } catch (_) {}
}

export async function registrarIncidenciaAPI(incidencia) {
  try {
    await fetch(`${API_URL}/incidencias`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(incidencia)
    });
  } catch (_) {}
}

export async function guardarCierreAPI(cierre) {
  try {
    await fetch(`${API_URL}/cierres`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cierre)
    });
  } catch (_) {}
}