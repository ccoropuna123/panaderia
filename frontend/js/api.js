const API_URL = "http://localhost:3000/api";
const STORAGE_KEY = "panaderia_la_lucha_state_v4";

function saveLocalState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {}
}

function loadLocalState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    return null;
  }
}

function clearLocalState() {
  localStorage.removeItem(STORAGE_KEY);
}

// Funciones listas para conectar con Express (y luego con SQLite al final)
async function fetchProductosAPI() {
  try {
    const res = await fetch(`${API_URL}/productos`);
    if (!res.ok) throw new Error("Sin respuesta de /api/productos");
    return await res.json();
  } catch (err) {
    return null;
  }
}

async function enviarCierreAPI(cierreData) {
  try {
    const res = await fetch(`${API_URL}/cierres`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cierreData)
    });
    if (!res.ok) throw new Error("Sin respuesta de /api/cierres");
    return await res.json();
  } catch (err) {
    return null;
  }
}