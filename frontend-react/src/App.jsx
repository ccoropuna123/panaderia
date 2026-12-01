import { useEffect, useRef, useState } from "react";
import {
  clearLocalState,
  guardarCierreAPI,
  loadLocalState,
  registrarIncidenciaAPI,
  saveLocalState,
  syncProductosAPI,
} from "./services/api";

const BASE_PRODUCTS = [
  { id: 1, name: "Café Americano", category: "Bebidas", price: 4.0, icon: "☕" },
  { id: 2, name: "Croissant", category: "Panes", price: 2.5, icon: "🥐" },
  { id: 3, name: "Empanada de Carne", category: "Panes", price: 3.5, icon: "🥐" },
  { id: 4, name: "Empanada de Pollo", category: "Panes", price: 3.5, icon: "🥐" },
  { id: 5, name: "Jugo de Naranja", category: "Bebidas", price: 6.0, icon: "🍹" },
  { id: 6, name: "Torta de Chocolate", category: "Tortas", price: 45.0, icon: "🎂" },
];

function createZeroProducts() {
  return BASE_PRODUCTS.map((item) => ({
    ...item,
    initialStock: 0,
    addedStock: 0,
    incidentQty: 0,
    stock: 0,
    sold: 0,
    customImg: null,
  }));
}

export default function App() {
  const initialSaved = loadLocalState();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authTab, setAuthTab] = useState("login");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regRole, setRegRole] = useState("Vendedora");
  const [regPassword, setRegPassword] = useState("");
  const [currentUser, setCurrentUser] = useState(
    initialSaved?.currentUser || "Margarita (Vendedora)"
  );
  const [currentShift, setCurrentShift] = useState(
    initialSaved?.currentShift || "Turno Mañana"
  );
  const [view, setView] = useState("inventario");
  const [products, setProducts] = useState(() =>
    Array.isArray(initialSaved?.products) ? initialSaved.products : createZeroProducts()
  );
  const [incidents, setIncidents] = useState(() =>
    Array.isArray(initialSaved?.incidents) ? initialSaved.incidents : []
  );
  // Filtros y vista de inventario
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [viewMode, setViewMode] = useState("list");
  // Formulario agregar / editar producto
  const [editingId, setEditingId] = useState(null);
  const [prodName, setProdName] = useState("");
  const [prodCategory, setProdCategory] = useState("Panes");
  const [prodPrice, setProdPrice] = useState("");
  const [prodStock, setProdStock] = useState(0);
  const [selectedEmoji, setSelectedEmoji] = useState("🥖");
  const [customImageData, setCustomImageData] = useState(null);
  // Modal de incidencia
  const [showIncModal, setShowIncModal] = useState(false);
  const [incProduct, setIncProduct] = useState("Café Americano");
  const [incQty, setIncQty] = useState(1);
  const [incType, setIncType] = useState("Devolución");
  const [incDesc, setIncDesc] = useState("");
  // Guía paso a paso del botón ?
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [helpStep, setHelpStep] = useState(0);

  const helpSteps = [
    {
      title: "1. Prepara el stock del turno",
      desc: "Usa los botones + y - en cada producto para sumar ingresos o restar unidades. Si necesitas añadir algo nuevo o cambiar precio/datos, usa + Agregar Producto o ✏️ Editar.",
      tip: "Deja primero las cantidades listas antes de fijar la base del turno.",
    },
    {
      title: "2. Guarda el Inventario Inicial",
      desc: "Pulsa Guardar Inventario Inicial para registrar el punto de partida del turno y sincronizar los productos con la base de datos.",
      tip: "Esto permite calcular bien Inventario Inicial, Ingreso Turno y stock disponible.",
    },
    {
      title: "3. Registra Devoluciones y Donaciones",
      desc: "Si durante el turno hay devoluciones o donaciones, entra a Devoluciones y Donaciones y pulsa + Registrar Nueva Incidencia.",
      tip: "Las incidencias quedan guardadas en el historial y se reflejan en el cierre.",
    },
    {
      title: "4. Haz el Cierre y genera el PDF",
      desc: "Ve a Resumen de Cierre, escribe las unidades Vendidas de cada producto y pulsa Imprimir / Guardar PDF para registrar el cierre y sacar el resumen.",
      tip: "Revisa que el total de incidencias y ventas cuadre antes de imprimir o guardar el PDF.",
    },
  ];

  // Toast
  const [toastMsg, setToastMsg] = useState("");
  const toastTimer = useRef(null);

  function showToast(msg) {
    setToastMsg(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(""), 2500);
  }

  useEffect(() => {
    saveLocalState({
      currentUser,
      currentShift,
      products,
      incidents,
    });
  }, [currentUser, currentShift, products, incidents]);

  async function handleLogin(e) {
    e.preventDefault();
    const email = loginEmail.trim();
    try {
      const res = await fetch("https://panaderia-r08s.onrender.com/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password: loginPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "No se pudo iniciar sesión.");
        return;
      }
      const usuarioFormateado = `${data.usuario.nombre} (${data.usuario.rol})`;
      setCurrentUser(usuarioFormateado);
      setIsLoggedIn(true);
      setView("inventario");
      showToast(`Bienvenido/a, ${data.usuario.nombre}`);
    } catch (err) {
      showToast("No se pudo conectar con https://panaderia-r08s.onrender.com.");
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    const name = regName.trim() || "Margarita";
    const email = regEmail.trim().toLowerCase();
    const role = regRole;
    try {
      const res = await fetch("https://panaderia-r08s.onrender.com/api/usuarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: name,
          email,
          rol: role,
          password: regPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "No se pudo registrar el usuario.");
        return;
      }
      setLoginEmail(email);
      setLoginPassword("");
      setRegName("");
      setRegEmail("");
      setRegPassword("");
      setAuthTab("login");
      showToast("Usuario registrado. Ahora inicia sesión.");
    } catch (err) {
      showToast("No se pudo conectar con https://panaderia-r08s.onrender.com.");
    }
  }

  function logout() {
    setIsLoggedIn(false);
    setCurrentUser("");
    setLoginEmail("");
    setLoginPassword("");
    setRegName("");
    setRegEmail("");
    setRegPassword("");
    setAuthTab("login");
    setView("inventario");
  }

  function switchAuthTab(nextTab) {
    setAuthTab(nextTab);
    setLoginEmail("");
    setLoginPassword("");
    setRegName("");
    setRegEmail("");
    setRegPassword("");
  }

  function cycleShift() {
    const nextShift = currentShift === "Turno Mañana" ? "Turno Tarde" : "Turno Mañana";
    setCurrentShift(nextShift);
    showToast(`Cambiado a ${nextShift}`);
  }

  function changeStock(id, delta) {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        if (delta < 0 && p.stock <= 0) {
          showToast("No hay stock disponible para restar.");
          return p;
        }
        return {
          ...p,
          stock: p.stock + delta,
          addedStock: delta > 0 ? (p.addedStock || 0) + delta : p.addedStock || 0,
        };
      })
    );
  }

  function saveInitialInventory() {
    const updated = products.map((p) => ({
      ...p,
      initialStock: p.stock,
      addedStock: 0,
      incidentQty: 0,
      sold: 0,
    }));
    setProducts(updated);
    syncProductosAPI(updated);
    showToast("Inventario inicial guardado.");
  }

  function goToClosing() {
    setView("cierre");
  }

  function resetDemoData() {
    clearLocalState();
    const zero = createZeroProducts();
    setCurrentUser("Margarita (Vendedora)");
    setCurrentShift("Turno Mañana");
    setProducts(zero);
    setIncidents([]);
    showToast("Demo reiniciada con stock en 0.");
  }

  function openProductForm(id) {
    if (id === null) {
      setEditingId(null);
      setProdName("");
      setProdCategory("Panes");
      setProdPrice("");
      setProdStock(0);
      setSelectedEmoji("🥖");
      setCustomImageData(null);
    } else {
      const prod = products.find((p) => p.id === id);
      if (!prod) return;
      setEditingId(prod.id);
      setProdName(prod.name);
      setProdCategory(prod.category);
      setProdPrice(prod.price);
      setProdStock(prod.stock);
      setSelectedEmoji(prod.icon || "🥖");
      setCustomImageData(prod.customImg || null);
    }
    setView("producto");
  }

  function selectPreset(emoji) {
    setCustomImageData(null);
    setSelectedEmoji(emoji);
  }

  function handleCustomImage(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setCustomImageData(ev.target.result);
      showToast("Imagen cargada.");
    };
    reader.readAsDataURL(file);
  }

  function handleSaveProduct(e) {
    e.preventDefault();
    const name = prodName.trim();
    const price = parseFloat(prodPrice) || 0;
    const stock = Math.max(0, parseInt(prodStock, 10) || 0);
    if (editingId !== null) {
      setProducts((prev) =>
        prev.map((p) => {
          if (p.id !== editingId) return p;
          const addedExtra =
            stock > p.stock ? (p.addedStock || 0) + (stock - p.stock) : p.addedStock || 0;
          return {
            ...p,
            name,
            category: prodCategory,
            price,
            stock,
            addedStock: addedExtra,
            icon: selectedEmoji,
            customImg: customImageData,
          };
        })
      );
      showToast("Producto actualizado.");
    } else {
      const nextId = products.length ? Math.max(...products.map((p) => p.id)) + 1 : 1;
      setProducts((prev) => [
        ...prev,
        {
          id: nextId,
          name,
          category: prodCategory,
          price,
          initialStock: stock,
          addedStock: 0,
          incidentQty: 0,
          stock,
          sold: 0,
          icon: selectedEmoji,
          customImg: customImageData,
        },
      ]);
      showToast("Producto agregado.");
    }
    setView("inventario");
  }

  function deleteCurrentProduct() {
    if (editingId === null) return;
    setProducts((prev) => prev.filter((p) => p.id !== editingId));
    showToast("Producto eliminado.");
    setView("inventario");
  }

  function openIncidenceModal() {
    const names = new Set(products.map((p) => p.name));
    names.add("Pan Francés");
    names.add("Torta Tres Leches");
    const firstOption = Array.from(names)[0] || "Café Americano";
    setIncProduct(firstOption);
    setIncQty(1);
    setIncType("Devolución");
    setIncDesc("");
    setShowIncModal(true);
  }

  function handleSaveIncidence(e) {
    e.preventDefault();
    const qty = Math.max(1, parseInt(incQty, 10) || 1);
    const desc = incDesc.trim();
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const stamp = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(
      now.getHours()
    )}:${pad(now.getMinutes())}`;
    const nuevaInc = { date: stamp, product: incProduct, type: incType, qty, desc };
    setIncidents((prev) => [nuevaInc, ...prev]);
    setProducts((prev) =>
      prev.map((p) => {
        if (p.name !== incProduct) return p;
        return {
          ...p,
          stock: Math.max(0, p.stock - qty),
          incidentQty: (p.incidentQty || 0) + qty,
        };
      })
    );
    registrarIncidenciaAPI(nuevaInc);
    setShowIncModal(false);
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
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        return {
          ...p,
          sold: soldQty,
          stock: Math.max(0, totalIn - incQty - soldQty),
        };
      })
    );
  }

  const filteredProducts = products.filter((p) => {
    const matchCat = selectedCategory === "Todos" || p.category === selectedCategory;
    const matchText = p.name.toLowerCase().includes(searchQuery.trim().toLowerCase());
    return matchCat && matchText;
  });

  const incidenceSelectOptions = Array.from(
    new Set([...products.map((p) => p.name), "Pan Francés", "Torta Tres Leches"])
  );

  let grandTotal = 0;
  let totalIncidents = 0;
  const closingRows = products.map((p) => {
    const initStock = p.initialStock || 0;
    const added = p.addedStock || 0;
    const totalIn = initStock + added;
    const incQty = p.incidentQty || 0;
    const soldQty = p.sold || 0;
    const finalStock = Math.max(0, totalIn - incQty - soldQty);
    const saleTotal = soldQty * Number(p.price || 0);
    grandTotal += saleTotal;
    totalIncidents += incQty;
    return {
      ...p,
      initStock,
      added,
      totalIn,
      incQty,
      soldQty,
      finalStock,
      saleTotal,
    };
  });

  const shiftIcon = currentShift === "Turno Mañana" ? "☀️" : "🌤️";

  return (
    <>
      {!isLoggedIn ? (
        <section className="auth-wrapper">
          <div className="auth-card">
            <h1 className="auth-title">Panadería La Lucha</h1>
            <p className="auth-subtitle">Control de inventario y cierre de turno</p>
            <div className="auth-tabs">
              <button
                type="button"
                className={`tab-btn ${authTab === "login" ? "active" : ""}`}
                onClick={() => switchAuthTab("login")}
              >
                Iniciar Sesión
              </button>
              <button
                type="button"
                className={`tab-btn ${authTab === "register" ? "active" : ""}`}
                onClick={() => switchAuthTab("register")}
              >
                Registrar Usuario
              </button>
            </div>
            {authTab === "login" ? (
              <form onSubmit={handleLogin} autoComplete="off">
                <h2 className="form-heading">Ingresa a tu cuenta</h2>
                <div className="form-group">
                  <label htmlFor="login-email">Correo electrónico</label>
                  <input
                    id="login-email"
                    name="login_email"
                    type="email"
                    className="form-control"
                    placeholder="Ej. nombre@correo.com"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    autoComplete="username"
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="login-password">Contraseña</label>
                  <input
                    id="login-password"
                    name="login_password"
                    type={showLoginPass ? "text" : "password"}
                    className="form-control"
                    placeholder="Escribe tu contraseña"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />
                </div>
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={showLoginPass}
                    onChange={(e) => setShowLoginPass(e.target.checked)}
                  />
                  Mostrar contraseña
                </label>
                <button type="submit" className="btn btn-green btn-block">
                  Iniciar Sesión
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} autoComplete="off">
                <h2 className="form-heading">Crear cuenta de personal</h2>
                <div className="form-group">
                  <label htmlFor="reg-name">Nombre completo</label>
                  <input
                    id="reg-name"
                    name="reg_full_name"
                    type="text"
                    className="form-control"
                    placeholder="Ej. Margarita"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    autoComplete="name"
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="reg-email">Correo electrónico</label>
                  <input
                    id="reg-email"
                    name="reg_email_addr"
                    type="email"
                    className="form-control"
                    placeholder="Ej. margarita@lalucha.pe"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="reg-role">Rol en tienda</label>
                  <select
                    id="reg-role"
                    className="form-control"
                    value={regRole}
                    onChange={(e) => setRegRole(e.target.value)}
                  >
                    <option value="Vendedora">Vendedora</option>
                    <option value="Administrador">Administrador</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="reg-password">Contraseña</label>
                  <input
                    id="reg-password"
                    name="reg_new_pass"
                    type="password"
                    className="form-control"
                    placeholder="Crea una contraseña"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    autoComplete="new-password"
                    required
                  />
                </div>
                <button type="submit" className="btn btn-green btn-block">
                  Registrar
                </button>
              </form>
            )}
          </div>
        </section>
      ) : (
        <div>
          <header className="navbar">
            <div className="brand-group">
              <span className="brand-name">Panadería La Lucha</span>
              <span
                className="shift-badge"
                onClick={cycleShift}
                title="Clic para cambiar turno"
              >
                {shiftIcon} {currentShift}
              </span>
            </div>
            <nav className="nav-links">
              <button
                type="button"
                className={`nav-item ${view === "inventario" ? "active" : ""}`}
                onClick={() => setView("inventario")}
              >
                Inventario Principal
              </button>
              <button
                type="button"
                className={`nav-item ${view === "historial" ? "active" : ""}`}
                onClick={() => setView("historial")}
              >
                Devoluciones y Donaciones
              </button>
              <button
                type="button"
                className={`nav-item ${view === "cierre" ? "active" : ""}`}
                onClick={() => setView("cierre")}
              >
                Resumen de Cierre
              </button>
              <button type="button" className="btn-outline-dark" onClick={logout}>
                Cerrar Sesión
              </button>
            </nav>
          </header>
          <main className="container">
            {view === "inventario" && (
              <section>
                <div className="toolbar">
                  <input
                    type="text"
                    className="search-input"
                    placeholder="🔍 Buscar producto..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <div className="filter-pills">
                    {["Todos", "Panes", "Tortas", "Bebidas"].map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        className={`pill-btn ${selectedCategory === cat ? "active" : ""}`}
                        onClick={() => setSelectedCategory(cat)}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      flexWrap: "wrap",
                    }}
                  >
                    <div className="view-toggle">
                      <button
                        type="button"
                        className={`toggle-btn ${viewMode === "grid" ? "active" : ""}`}
                        onClick={() => setViewMode("grid")}
                      >
                        ⊞ Cuadrícula
                      </button>
                      <button
                        type="button"
                        className={`toggle-btn ${viewMode === "list" ? "active" : ""}`}
                        onClick={() => setViewMode("list")}
                      >
                        ☰ Lista
                      </button>
                    </div>
                    <button
                      type="button"
                      className="btn btn-blue"
                      onClick={() => openProductForm(null)}
                    >
                      + Agregar Producto
                    </button>
                    <button
                      type="button"
                      className="btn-outline-blue"
                      onClick={() => {
                        setHelpStep(0);
                        setShowHelpModal(true);
                      }}
                      title="Recorrido paso a paso"
                    >
                      ?
                    </button>
                  </div>
                </div>
                <div className={`product-list ${viewMode === "grid" ? "grid-mode" : ""}`}>
                  {!filteredProducts.length ? (
                    <div className="product-row">
                      <p>No se encontraron productos con ese filtro.</p>
                    </div>
                  ) : (
                    filteredProducts.map((p) => {
                      const isLow = p.stock <= 5;
                      return (
                        <div key={p.id} className="product-row">
                          <div className="product-info">
                            {p.customImg ? (
                              <img src={p.customImg} alt={p.name} className="product-thumb" />
                            ) : (
                              <div className="product-thumb">{p.icon || "🥖"}</div>
                            )}
                            <div>
                              <div className="product-name">{p.name}</div>
                              <div className="product-cat">
                                {p.category}
                                {isLow ? (
                                  <>
                                    {" · "}
                                    <span className="low-stock">Stock bajo</span>
                                  </>
                                ) : null}
                              </div>
                            </div>
                          </div>
                          <div className="product-controls">
                            <span className="price-tag">S/. {Number(p.price).toFixed(2)}</span>
                            <div className="stepper">
                              <button
                                type="button"
                                className="step-btn step-minus"
                                onClick={() => changeStock(p.id, -1)}
                                title="Restar 1"
                              >
                                -
                              </button>
                              <div className="stock-box">
                                <span className="stock-num">{p.stock}</span>
                                <span className="stock-label">en stock</span>
                              </div>
                              <button
                                type="button"
                                className="step-btn step-plus"
                                onClick={() => changeStock(p.id, 1)}
                                title="Sumar ingreso del turno"
                              >
                                +
                              </button>
                            </div>
                            <button
                              type="button"
                              className="btn-outline-blue"
                              onClick={() => openProductForm(p.id)}
                            >
                              ✏️ Editar
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
                <div className="bottom-actions">
                  <button
                    type="button"
                    className="btn btn-blue"
                    onClick={saveInitialInventory}
                  >
                    Guardar Inventario Inicial
                  </button>
                  <button
                    type="button"
                    className="btn btn-green"
                    onClick={goToClosing}
                  >
                    Ir al Resumen de Cierre
                  </button>
                  <button
                    type="button"
                    className="btn-outline-dark"
                    onClick={resetDemoData}
                  >
                    Reiniciar demo
                  </button>
                </div>
              </section>
            )}
            {view === "producto" && (
              <section>
                <div className="form-card">
                  <h2
                    className="form-heading"
                    style={{ fontSize: "1.35rem", marginBottom: "20px" }}
                  >
                    {editingId !== null ? "Editar Producto" : "Agregar Nuevo Producto"}
                  </h2>
                  <form onSubmit={handleSaveProduct}>
                    <div className="grid-2">
                      <div className="form-group">
                        <label htmlFor="prod-name">Nombre del Producto</label>
                        <input
                          id="prod-name"
                          type="text"
                          className="form-control"
                          placeholder="Ej. Pan Francés"
                          value={prodName}
                          onChange={(e) => setProdName(e.target.value)}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="prod-category">Categoría</label>
                        <select
                          id="prod-category"
                          className="form-control"
                          value={prodCategory}
                          onChange={(e) => setProdCategory(e.target.value)}
                        >
                          <option value="Panes">Panes</option>
                          <option value="Tortas">Tortas</option>
                          <option value="Bebidas">Bebidas</option>
                        </select>
                      </div>
                    </div>
                    <div className="grid-2">
                      <div className="form-group">
                        <label htmlFor="prod-price">Precio Unitario (S/.)</label>
                        <input
                          id="prod-price"
                          type="number"
                          step="0.10"
                          min="0"
                          className="form-control"
                          placeholder="0.00"
                          value={prodPrice}
                          onChange={(e) => setProdPrice(e.target.value)}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="prod-stock">Cantidad en Stock</label>
                        <div className="stepper" style={{ marginTop: "4px" }}>
                          <button
                            type="button"
                            className="step-btn step-minus"
                            onClick={() =>
                              setProdStock((prev) =>
                                Math.max(0, (parseInt(prev, 10) || 0) - 1)
                              )
                            }
                          >
                            -
                          </button>
                          <input
                            id="prod-stock"
                            type="number"
                            min="0"
                            className="form-control"
                            style={{ width: "84px", textAlign: "center", fontWeight: 700 }}
                            value={prodStock}
                            onChange={(e) => setProdStock(e.target.value)}
                            required
                          />
                          <button
                            type="button"
                            className="step-btn step-plus"
                            onClick={() =>
                              setProdStock((prev) => (parseInt(prev, 10) || 0) + 1)
                            }
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                    <div className="form-group">
                      <label>Imagen del Producto (Opcional)</label>
                      <div className="image-picker-row">
                        <label className="upload-box" htmlFor="prod-file">
                          <span>⬆</span>
                          <span>Subir foto</span>
                          <input
                            id="prod-file"
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleCustomImage}
                          />
                        </label>
                        {[
                          { emoji: "🥖", label: "Pan" },
                          { emoji: "🥐", label: "Empanada" },
                          { emoji: "🎂", label: "Torta" },
                          { emoji: "☕", label: "Bebida" },
                        ].map((preset) => {
                          const isSelected =
                            !customImageData && selectedEmoji === preset.emoji;
                          return (
                            <div
                              key={preset.label}
                              className={`preset-card ${isSelected ? "selected" : ""}`}
                              onClick={() => selectPreset(preset.emoji)}
                            >
                              <div className="preset-emoji">{preset.emoji}</div>
                              <span>{preset.label}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    <div className="form-actions">
                      {editingId !== null && (
                        <button
                          type="button"
                          className="btn btn-red"
                          onClick={deleteCurrentProduct}
                        >
                          Eliminar Producto
                        </button>
                      )}
                      <div style={{ display: "flex", gap: "10px", marginLeft: "auto" }}>
                        <button
                          type="button"
                          className="btn btn-gray"
                          onClick={() => setView("inventario")}
                        >
                          Cancelar
                        </button>
                        <button type="submit" className="btn btn-green">
                          Guardar Producto
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              </section>
            )}
            {view === "historial" && (
              <section>
                <div className="section-header">
                  <div>
                    <h2 style={{ fontSize: "1.4rem", fontWeight: 800 }}>
                      Historial de Devoluciones y Donaciones
                    </h2>
                    <p
                      style={{
                        color: "var(--text-muted)",
                        fontSize: "0.9rem",
                        marginTop: "4px",
                      }}
                    >
                      🕒 Registro de incidencias del mostrador
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-green"
                    onClick={openIncidenceModal}
                  >
                    + Registrar Nueva Incidencia
                  </button>
                </div>
                <div className="table-card">
                  <table>
                    <thead>
                      <tr>
                        <th>Fecha y Hora</th>
                        <th>Producto</th>
                        <th>Tipo</th>
                        <th>Cantidad</th>
                        <th>Breve Descripción</th>
                      </tr>
                    </thead>
                    <tbody>
                      {!incidents.length ? (
                        <tr>
                          <td colSpan={5}>
                            No hay devoluciones ni donaciones registradas.
                          </td>
                        </tr>
                      ) : (
                        incidents.map((inc, idx) => (
                          <tr key={idx}>
                            <td>{inc.date}</td>
                            <td>
                              <strong>{inc.product}</strong>
                            </td>
                            <td>
                              <span
                                className={`badge ${
                                  inc.type === "Donación"
                                    ? "badge-donacion"
                                    : "badge-devolucion"
                                }`}
                              >
                                {inc.type}
                              </span>
                            </td>
                            <td>
                              <strong>{inc.qty} und.</strong>
                            </td>
                            <td>{inc.desc}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
            {view === "cierre" && (
              <section>
                <div className="section-header">
                  <div>
                    <h2 style={{ fontSize: "1.4rem", fontWeight: 800 }}>
                      Resumen de Cierre - {currentShift}
                    </h2>
                    <p
                      style={{
                        color: "var(--text-muted)",
                        fontSize: "0.88rem",
                        marginTop: "4px",
                      }}
                    >
                      Escribe las unidades vendidas del turno y luego pulsa Imprimir / Guardar PDF.
                    </p>
                  </div>
                </div>
                <div className="meta-strip">
                  <div>
                    <div className="meta-label">Usuario responsable</div>
                    <div className="meta-value">{currentUser}</div>
                  </div>
                  <div>
                    <div className="meta-label">Tienda</div>
                    <div className="meta-value">Panadería La Lucha</div>
                  </div>
                  <div>
                    <div className="meta-label">Incidencias (Dev. / Don.)</div>
                    <div className="meta-value">{totalIncidents} und.</div>
                  </div>
                  <div>
                    <div className="meta-label">Venta total del turno</div>
                    <div className="meta-value total-money">
                      S/. {grandTotal.toFixed(2)}
                    </div>
                  </div>
                </div>
                <div className="table-card">
                  <table>
                    <thead>
                      <tr>
                        <th>Producto</th>
                        <th>Inventario Inicial</th>
                        <th>Ingreso Turno</th>
                        <th>Ingreso Total</th>
                        <th>Dev. / Don.</th>
                        <th>Vendidas (und.)</th>
                        <th>Venta Total</th>
                        <th>Inventario Final</th>
                      </tr>
                    </thead>
                    <tbody>
                      {closingRows.map((row) => (
                        <tr key={row.id}>
                          <td>
                            <strong>{row.name}</strong>
                          </td>
                          <td>{row.initStock} und.</td>
                          <td>{row.added} und.</td>
                          <td>
                            <strong>{row.totalIn} und.</strong>
                          </td>
                          <td>{row.incQty} und.</td>
                          <td>
                            <input
                              type="number"
                              min="0"
                              className="sold-input"
                              value={row.soldQty}
                              onChange={(e) => updateSoldQty(row.id, e.target.value)}
                            />
                          </td>
                          <td className="total-money">S/. {row.saleTotal.toFixed(2)}</td>
                          <td>
                            <strong>{row.finalStock} und.</strong>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="bottom-actions">
                  <button
                    type="button"
                    className="btn btn-blue"
                    onClick={() => {
                      guardarCierreAPI({
                        turno: currentShift,
                        usuario: currentUser,
                        totalVenta: grandTotal,
                        totalIncidencias: totalIncidents,
                        detalle: closingRows,
                      });
                      window.print();
                    }}
                  >
                    Imprimir / Guardar PDF
                  </button>
                  <button
                    type="button"
                    className="btn-outline-dark"
                    onClick={() => setView("inventario")}
                  >
                    Volver al Inventario
                  </button>
                </div>
              </section>
            )}
          </main>
        </div>
      )}
      {showIncModal && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <h2
              className="form-heading"
              style={{ fontSize: "1.3rem", marginBottom: "18px" }}
            >
              Registrar Nueva Incidencia
            </h2>
            <form onSubmit={handleSaveIncidence}>
              <div className="form-group">
                <label htmlFor="inc-product">Seleccionar Producto</label>
                <select
                  id="inc-product"
                  className="form-control"
                  value={incProduct}
                  onChange={(e) => setIncProduct(e.target.value)}
                  required
                >
                  {incidenceSelectOptions.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label>Cantidad</label>
                  <div className="stepper" style={{ marginTop: "4px" }}>
                    <button
                      type="button"
                      className="step-btn step-minus"
                      onClick={() =>
                        setIncQty((prev) => Math.max(1, (parseInt(prev, 10) || 1) - 1))
                      }
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min="1"
                      className="form-control"
                      style={{ width: "74px", textAlign: "center", fontWeight: 700 }}
                      value={incQty}
                      onChange={(e) => setIncQty(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="step-btn step-plus"
                      onClick={() =>
                        setIncQty((prev) => (parseInt(prev, 10) || 1) + 1)
                      }
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="form-group">
                  <label>Tipo de incidencia</label>
                  <div className="radio-group">
                    <button
                      type="button"
                      className={`radio-pill ${
                        incType === "Devolución" ? "active-blue" : ""
                      }`}
                      onClick={() => setIncType("Devolución")}
                    >
                      Devolución
                    </button>
                    <button
                      type="button"
                      className={`radio-pill ${
                        incType === "Donación" ? "active-green" : ""
                      }`}
                      onClick={() => setIncType("Donación")}
                    >
                      Donación
                    </button>
                  </div>
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="inc-desc">Breve descripción</label>
                <input
                  id="inc-desc"
                  type="text"
                  className="form-control"
                  placeholder="Ej. Entregado al comedor del barrio"
                  value={incDesc}
                  onChange={(e) => setIncDesc(e.target.value)}
                  required
                />
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "10px",
                  marginTop: "20px",
                }}
              >
                <button
                  type="button"
                  className="btn btn-gray"
                  onClick={() => setShowIncModal(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-green">
                  Guardar Incidencia
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showHelpModal && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "12px",
              }}
            >
              <span
                style={{
                  fontSize: "0.85rem",
                  fontWeight: 700,
                  color: "var(--text-muted)",
                }}
              >
                Paso {helpStep + 1} de {helpSteps.length}
              </span>
              <button
                type="button"
                className="btn-outline-dark"
                onClick={() => setShowHelpModal(false)}
              >
                ✕
              </button>
            </div>
            <h2
              className="form-heading"
              style={{ fontSize: "1.25rem", marginBottom: "10px" }}
            >
              {helpSteps[helpStep].title}
            </h2>
            <p style={{ marginBottom: "12px", lineHeight: 1.5 }}>
              {helpSteps[helpStep].desc}
            </p>
            <p
              style={{
                fontSize: "0.88rem",
                color: "var(--text-muted)",
                background: "#f8f9fa",
                padding: "10px 12px",
                borderRadius: "8px",
                marginBottom: "20px",
              }}
            >
              💡 {helpSteps[helpStep].tip}
            </p>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: "10px",
              }}
            >
              <button
                type="button"
                className="btn btn-gray"
                disabled={helpStep === 0}
                onClick={() => setHelpStep((prev) => Math.max(0, prev - 1))}
              >
                Anterior
              </button>
              {helpStep < helpSteps.length - 1 ? (
                <button
                  type="button"
                  className="btn btn-green"
                  onClick={() =>
                    setHelpStep((prev) => Math.min(helpSteps.length - 1, prev + 1))
                  }
                >
                  Siguiente
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-blue"
                  onClick={() => setShowHelpModal(false)}
                >
                  Finalizar
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {toastMsg && <div className="toast">{toastMsg}</div>}
    </>
  );
}