const BASE_PRODUCTS = [
  { id: 1, name: "Café Americano", category: "Bebidas", price: 4.00, icon: "☕" },
  { id: 2, name: "Croissant", category: "Panes", price: 2.50, icon: "🥐" },
  { id: 3, name: "Empanada de Carne", category: "Panes", price: 3.50, icon: "🥐" },
  { id: 4, name: "Empanada de Pollo", category: "Panes", price: 3.50, icon: "🥐" },
  { id: 5, name: "Jugo de Naranja", category: "Bebidas", price: 6.00, icon: "🍹" },
  { id: 6, name: "Torta de Chocolate", category: "Tortas", price: 45.00, icon: "🎂" }
];

function createZeroProducts() {
  return BASE_PRODUCTS.map((item) => ({
    ...item,
    initialStock: 0,
    addedStock: 0,
    incidentQty: 0,
    stock: 0,
    sold: 0,
    customImg: null
  }));
}

let currentUser = "Margarita (Vendedora)";
let currentShift = "Turno Mañana";
let selectedCategory = "Todos";
let viewMode = "list";
let selectedEmoji = "🥖";
let customImageData = null;
let incType = "Devolución";
let products = [];
let incidents = [];

function saveState() {
  saveLocalState({
    currentUser,
    currentShift,
    products,
    incidents
  });
}

function loadState() {
  const parsed = loadLocalState();
  if (!parsed) {
    products = createZeroProducts();
    incidents = [];
    return;
  }
  currentUser = parsed.currentUser || "Margarita (Vendedora)";
  currentShift = parsed.currentShift || "Turno Mañana";
  products = Array.isArray(parsed.products) ? parsed.products : createZeroProducts();
  incidents = Array.isArray(parsed.incidents) ? parsed.incidents : [];
}

function resetDemoData() {
  clearLocalState();
  currentUser = "Margarita (Vendedora)";
  currentShift = "Turno Mañana";
  products = createZeroProducts();
  incidents = [];
  document.getElementById("closing-user").textContent = currentUser;
  const icon = currentShift === "Turno Mañana" ? "☀️" : "🌤️";
  document.getElementById("shift-badge").textContent = `${icon} ${currentShift}`;
  renderInventory();
  showToast("Demo reiniciada con stock en 0.");
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => el.classList.add("hidden"), 2500);
}

function switchAuthTab(tab) {
  const isLogin = tab === "login";
  document.getElementById("tab-login").classList.toggle("active", isLogin);
  document.getElementById("tab-register").classList.toggle("active", !isLogin);
  document.getElementById("form-login").classList.toggle("hidden", !isLogin);
  document.getElementById("form-register").classList.toggle("hidden", isLogin);
}

function togglePassword(inputId, show) {
  document.getElementById(inputId).type = show ? "text" : "password";
}

function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById("login-email").value.trim();
  currentUser = email ? `${email.split("@")[0]} (Vendedora)` : "Margarita (Vendedora)";
  saveState();
  enterApp();
}

function handleRegister(e) {
  e.preventDefault();
  const name = document.getElementById("reg-name").value.trim();
  const role = document.getElementById("reg-role").value;
  currentUser = `${name} (${role})`;
  saveState();
  showToast(`Usuario registrado: ${currentUser}`);
  enterApp();
}

function enterApp() {
  document.getElementById("view-auth").classList.add("hidden");
  document.getElementById("app-shell").classList.remove("hidden");
  document.getElementById("closing-user").textContent = currentUser;
  const icon = currentShift === "Turno Mañana" ? "☀️" : "🌤️";
  document.getElementById("shift-badge").textContent = `${icon} ${currentShift}`;
  navigateTo("inventario");
}

function logout() {
  document.getElementById("app-shell").classList.add("hidden");
  document.getElementById("view-auth").classList.remove("hidden");
}

function cycleShift() {
  currentShift = currentShift === "Turno Mañana" ? "Turno Tarde" : "Turno Mañana";
  const icon = currentShift === "Turno Mañana" ? "☀️" : "🌤️";
  document.getElementById("shift-badge").textContent = `${icon} ${currentShift}`;
  document.getElementById("closing-title").textContent = `Resumen de Cierre - ${currentShift}`;
  saveState();
  showToast(`Cambiado a ${currentShift}`);
}

function navigateTo(viewName) {
  ["inventario", "producto", "historial", "cierre"].forEach((v) => {
    document.getElementById(`view-${v}`).classList.toggle("hidden", v !== viewName);
  });
  ["inventario", "historial", "cierre"].forEach((v) => {
    const navBtn = document.getElementById(`nav-${v}`);
    if (navBtn) navBtn.classList.toggle("active", v === viewName);
  });
  if (viewName === "inventario") renderInventory();
  if (viewName === "historial") renderIncidents();
  if (viewName === "cierre") renderClosing();
}

function setCategory(cat, btn) {
  selectedCategory = cat;
  document.querySelectorAll(".pill-btn").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
  renderInventory();
}

function setViewMode(mode) {
  viewMode = mode;
  document.getElementById("btn-grid").classList.toggle("active", mode === "grid");
  document.getElementById("btn-list").classList.toggle("active", mode === "list");
  renderInventory();
}

function renderIcon(item) {
  if (item.customImg) {
    return `<img src="${item.customImg}" alt="${item.name}" class="product-thumb" />`;
  }
  return `<div class="product-thumb">${item.icon || "🥖"}</div>`;
}

function renderInventory() {
  const query = document.getElementById("search-input").value.trim().toLowerCase();
  const container = document.getElementById("inventory-container");
  container.classList.toggle("grid-mode", viewMode === "grid");
  const filtered = products.filter((p) => {
    const matchCat = selectedCategory === "Todos" || p.category === selectedCategory;
    const matchText = p.name.toLowerCase().includes(query);
    return matchCat && matchText;
  });
  if (!filtered.length) {
    container.innerHTML = `<div class="product-row"><p>No se encontraron productos con ese filtro.</p></div>`;
    return;
  }
  container.innerHTML = filtered.map((p) => {
    const isLow = p.stock <= 5;
    return `
      <div class="product-row">
        <div class="product-info">
          ${renderIcon(p)}
          <div>
            <div class="product-name">${p.name}</div>
            <div class="product-cat">${p.category}${isLow ? ' · <span class="low-stock">Stock bajo</span>' : ''}</div>
          </div>
        </div>
        <div class="product-controls">
          <span class="price-tag">S/. ${Number(p.price).toFixed(2)}</span>
          <div class="stepper">
            <button class="step-btn step-minus" onclick="changeStock(${p.id}, -1)" title="Restar 1">-</button>
            <div class="stock-box">
              <span class="stock-num">${p.stock}</span>
              <span class="stock-label">en stock</span>
            </div>
            <button class="step-btn step-plus" onclick="changeStock(${p.id}, 1)" title="Sumar ingreso del turno">+</button>
          </div>
          <button class="btn-outline-blue" onclick="openProductForm(${p.id})">✏️ Editar</button>
        </div>
      </div>
    `;
  }).join("");
}

function changeStock(id, delta) {
  const prod = products.find((p) => p.id === id);
  if (!prod) return;
  if (delta < 0 && prod.stock <= 0) {
    showToast("No hay stock disponible para restar.");
    return;
  }
  prod.stock += delta;
  if (delta > 0) {
    prod.addedStock = (prod.addedStock || 0) + delta;
  }
  saveState();
  renderInventory();
}

function saveInitialInventory() {
  products.forEach((p) => {
    p.initialStock = p.stock;
    p.addedStock = 0;
    p.incidentQty = 0;
    p.sold = 0;
  });
  saveState();
  showToast("Inventario inicial guardado.");
}

function goToClosing() {
  saveState();
  navigateTo("cierre");
}

function openProductForm(id) {
  customImageData = null;
  document.getElementById("form-product").reset();
  document.querySelectorAll(".preset-card").forEach((c) => c.classList.remove("selected"));
  if (id === null) {
    document.getElementById("product-form-title").textContent = "Agregar Nuevo Producto";
    document.getElementById("prod-id").value = "";
    document.getElementById("prod-stock").value = 0;
    document.getElementById("btn-delete-product").classList.add("hidden");
    selectedEmoji = "🥖";
    document.querySelector('.preset-card[data-emoji="🥖"]').classList.add("selected");
  } else {
    const prod = products.find((p) => p.id === id);
    if (!prod) return;
    document.getElementById("product-form-title").textContent = "Editar Producto";
    document.getElementById("prod-id").value = prod.id;
    document.getElementById("prod-name").value = prod.name;
    document.getElementById("prod-category").value = prod.category;
    document.getElementById("prod-price").value = prod.price;
    document.getElementById("prod-stock").value = prod.stock;
    document.getElementById("btn-delete-product").classList.remove("hidden");
    selectedEmoji = prod.icon || "🥖";
    customImageData = prod.customImg || null;
    const matchPreset = document.querySelector(`.preset-card[data-emoji="${selectedEmoji}"]`);
    if (matchPreset && !customImageData) matchPreset.classList.add("selected");
  }
  navigateTo("producto");
}

function adjustFormStock(delta) {
  const input = document.getElementById("prod-stock");
  input.value = Math.max(0, (parseInt(input.value, 10) || 0) + delta);
}

function selectPreset(emoji, el) {
  customImageData = null;
  selectedEmoji = emoji;
  document.querySelectorAll(".preset-card").forEach((c) => c.classList.remove("selected"));
  el.classList.add("selected");
}

function handleCustomImage(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    customImageData = ev.target.result;
    document.querySelectorAll(".preset-card").forEach((c) => c.classList.remove("selected"));
    showToast("Imagen cargada.");
  };
  reader.readAsDataURL(file);
}

function handleSaveProduct(e) {
  e.preventDefault();
  const idVal = document.getElementById("prod-id").value;
  const name = document.getElementById("prod-name").value.trim();
  const category = document.getElementById("prod-category").value;
  const price = parseFloat(document.getElementById("prod-price").value) || 0;
  const stock = Math.max(0, parseInt(document.getElementById("prod-stock").value, 10) || 0);
  if (idVal) {
    const prod = products.find((p) => p.id === parseInt(idVal, 10));
    if (prod) {
      if (stock > prod.stock) {
        prod.addedStock = (prod.addedStock || 0) + (stock - prod.stock);
      }
      prod.name = name;
      prod.category = category;
      prod.price = price;
      prod.stock = stock;
      prod.icon = selectedEmoji;
      prod.customImg = customImageData;
    }
    showToast("Producto actualizado.");
  } else {
    const nextId = products.length ? Math.max(...products.map((p) => p.id)) + 1 : 1;
    products.push({
      id: nextId,
      name,
      category,
      price,
      initialStock: stock,
      addedStock: 0,
      incidentQty: 0,
      stock,
      sold: 0,
      icon: selectedEmoji,
      customImg: customImageData
    });
    showToast("Producto agregado.");
  }
  saveState();
  navigateTo("inventario");
}

function deleteCurrentProduct() {
  const idVal = parseInt(document.getElementById("prod-id").value, 10);
  products = products.filter((p) => p.id !== idVal);
  saveState();
  showToast("Producto eliminado.");
  navigateTo("inventario");
}

function renderIncidents() {
  const tbody = document.getElementById("incidents-tbody");
  if (!incidents.length) {
    tbody.innerHTML = `<tr><td colspan="5">No hay devoluciones ni donaciones registradas.</td></tr>`;
    return;
  }
  tbody.innerHTML = incidents.map((inc) => {
    const badgeClass = inc.type === "Donación" ? "badge-donacion" : "badge-devolucion";
    return `
      <tr>
        <td>${inc.date}</td>
        <td><strong>${inc.product}</strong></td>
        <td><span class="badge ${badgeClass}">${inc.type}</span></td>
        <td><strong>${inc.qty} und.</strong></td>
        <td>${inc.desc}</td>
      </tr>
    `;
  }).join("");
}

function openIncidenceModal() {
  const select = document.getElementById("inc-product");
  const names = new Set(products.map((p) => p.name));
  names.add("Pan Francés");
  names.add("Torta Tres Leches");
  select.innerHTML = Array.from(names).map((n) => `<option value="${n}">${n}</option>`).join("");
  document.getElementById("inc-qty").value = 1;
  document.getElementById("inc-desc").value = "";
  setIncType("Devolución");
  document.getElementById("modal-incidencia").classList.remove("hidden");
}

function closeIncidenceModal() {
  document.getElementById("modal-incidencia").classList.add("hidden");
}

function adjustIncQty(delta) {
  const input = document.getElementById("inc-qty");
  input.value = Math.max(1, (parseInt(input.value, 10) || 1) + delta);
}

function setIncType(type) {
  incType = type;
  document.getElementById("radio-dev").className = "radio-pill" + (type === "Devolución" ? " active-blue" : "");
  document.getElementById("radio-don").className = "radio-pill" + (type === "Donación" ? " active-green" : "");
}

function handleSaveIncidence(e) {
  e.preventDefault();
  const product = document.getElementById("inc-product").value;
  const qty = Math.max(1, parseInt(document.getElementById("inc-qty").value, 10) || 1);
  const desc = document.getElementById("inc-desc").value.trim();
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const stamp = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
  incidents.unshift({ date: stamp, product, type: incType, qty, desc });
  const matchedProd = products.find((p) => p.name === product);
  if (matchedProd) {
    matchedProd.stock = Math.max(0, matchedProd.stock - qty);
    matchedProd.incidentQty = (matchedProd.incidentQty || 0) + qty;
  }
  saveState();
  closeIncidenceModal();
  renderIncidents();
  showToast(`${incType} registrada.`);
}

function updateSoldQty(id, rawValue) {
  const prod = products.find((p) => p.id === id);
  if (!prod) return;
  const initStock = prod.initialStock || 0;
  const added = prod.addedStock || 0;
  const totalIn = initStock + added;
  const incQty = prod.incidentQty || 0;
  const maxSellable = Math.max(0, totalIn - incQty);
  let soldQty = parseInt(rawValue, 10);
  if (isNaN(soldQty) || soldQty < 0) soldQty = 0;
  if (soldQty > maxSellable) {
    soldQty = maxSellable;
    showToast(`Máximo vendible para ${prod.name}: ${maxSellable} und.`);
  }
  prod.sold = soldQty;
  prod.stock = Math.max(0, totalIn - incQty - soldQty);
  saveState();
  renderClosing();
}

function renderClosing() {
  const tbody = document.getElementById("closing-tbody");
  let grandTotal = 0;
  let totalIncidents = 0;
  tbody.innerHTML = products.map((p) => {
    const initStock = p.initialStock || 0;
    const added = p.addedStock || 0;
    const totalIn = initStock + added;
    const incQty = p.incidentQty || 0;
    const soldQty = p.sold || 0;
    const finalStock = Math.max(0, totalIn - incQty - soldQty);
    p.stock = finalStock;
    const saleTotal = soldQty * Number(p.price || 0);
    grandTotal += saleTotal;
    totalIncidents += incQty;
    return `
      <tr>
        <td><strong>${p.name}</strong></td>
        <td>${initStock} und.</td>
        <td>${added} und.</td>
        <td><strong>${totalIn} und.</strong></td>
        <td>${incQty} und.</td>
        <td>
          <input
            type="number"
            min="0"
            class="sold-input"
            value="${soldQty}"
            onchange="updateSoldQty(${p.id}, this.value)"
          />
        </td>
        <td class="total-money">S/. ${saleTotal.toFixed(2)}</td>
        <td><strong>${finalStock} und.</strong></td>
      </tr>
    `;
  }).join("");
  saveState();
  document.getElementById("closing-grand-total").textContent = `S/. ${grandTotal.toFixed(2)}`;
  document.getElementById("closing-incidents-summary").textContent = `${totalIncidents} und.`;
  document.getElementById("closing-user").textContent = currentUser;
  document.getElementById("closing-title").textContent = `Resumen de Cierre - ${currentShift}`;
}

loadState();