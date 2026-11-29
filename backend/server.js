const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// ================= SEGURIDAD DE CONTRASEÑAS (SCRYPT) =================
function hashPassword(plainPassword) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(String(plainPassword), salt, 64).toString('hex');
  return `${salt}:${derivedKey}`;
}

function verifyPassword(plainPassword, storedPassword) {
  if (!storedPassword || !storedPassword.includes(':')) {
    return false;
  }
  const [salt, originalHex] = storedPassword.split(':');
  const originalBuf = Buffer.from(originalHex, 'hex');
  const derivedBuf = crypto.scryptSync(String(plainPassword), salt, 64);

  if (originalBuf.length !== derivedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(originalBuf, derivedBuf);
}

// Ruta de salud
app.get('/api/health', (req, res) => {
  res.json({ ok: true, message: 'Backend Panadería La Lucha con SQLite activo' });
});

// ================= USUARIOS =================
app.get('/api/usuarios', (req, res) => {
  db.all('SELECT id, nombre, email, rol, creadoEn FROM usuarios ORDER BY id DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/usuarios', (req, res) => {
  const { nombre, email, rol, password } = req.body || {};
  if (!nombre || !email || !password) {
    return res.status(400).json({ error: 'Faltan campos obligatorios (nombre, email, password)' });
  }

  const cleanEmail = String(email).trim().toLowerCase();
  const cleanRole = rol === 'Administrador' ? 'Administrador' : 'Vendedora';
  const hashedPassword = hashPassword(password);
  const creadoEn = new Date().toISOString();

  const sql = 'INSERT INTO usuarios (nombre, email, rol, password, creadoEn) VALUES (?, ?, ?, ?, ?)';
  db.run(sql, [String(nombre).trim(), cleanEmail, cleanRole, hashedPassword, creadoEn], function (err) {
    if (err) {
      if (err.message.includes('UNIQUE')) {
        return res.status(409).json({ error: 'Ese correo ya está registrado' });
      }
      return res.status(500).json({ error: err.message });
    }
    res.status(201).json({
      id: this.lastID,
      nombre: String(nombre).trim(),
      email: cleanEmail,
      rol: cleanRole,
    });
  });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Ingresa correo y contraseña' });
  }

  const cleanEmail = String(email).trim().toLowerCase();
  db.get(
    'SELECT id, nombre, email, rol, password FROM usuarios WHERE email = ?',
    [cleanEmail],
    (err, user) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!user || !verifyPassword(password, user.password)) {
        return res.status(401).json({ error: 'Correo o contraseña incorrectos' });
      }
      res.json({
        ok: true,
        usuario: {
          id: user.id,
          nombre: user.nombre,
          email: user.email,
          rol: user.rol,
        },
      });
    }
  );
});

// ================= PRODUCTOS =================
app.get('/api/productos', (req, res) => {
  db.all('SELECT * FROM productos ORDER BY id ASC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    const mapped = rows.map((r) => ({
      id: r.id,
      name: r.name,
      category: r.category,
      price: r.price,
      initialStock: r.initial_stock,
      addedStock: r.added_stock,
      incidentQty: r.incident_qty,
      stock: r.stock,
      sold: r.sold,
      icon: r.icon,
      customImg: r.custom_img,
    }));
    res.json(mapped);
  });
});

app.post('/api/productos/sync', (req, res) => {
  const { products } = req.body || {};
  if (!Array.isArray(products)) {
    return res.status(400).json({ error: 'Se esperaba un arreglo de productos' });
  }

  db.serialize(() => {
    db.run('BEGIN TRANSACTION');
    db.run('DELETE FROM productos');

    const stmt = db.prepare(`
      INSERT INTO productos (
        id, name, category, price, initial_stock, added_stock, incident_qty, stock, sold, icon, custom_img
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const p of products) {
      stmt.run([
        p.id ?? null,
        p.name,
        p.category || 'Panes',
        Number(p.price) || 0,
        Number(p.initialStock) || 0,
        Number(p.addedStock) || 0,
        Number(p.incidentQty) || 0,
        Number(p.stock) || 0,
        Number(p.sold) || 0,
        p.icon || '🥖',
        p.customImg || null,
      ]);
    }

    stmt.finalize((err) => {
      if (err) {
        db.run('ROLLBACK');
        return res.status(500).json({ error: err.message });
      }
      db.run('COMMIT', (commitErr) => {
        if (commitErr) return res.status(500).json({ error: commitErr.message });
        res.json({ ok: true, count: products.length });
      });
    });
  });
});

// ================= INCIDENCIAS =================
app.get('/api/incidencias', (req, res) => {
  db.all('SELECT * FROM incidencias ORDER BY id DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/incidencias', (req, res) => {
  const { date, product, type, qty, desc } = req.body || {};
  if (!product || !type || !qty) {
    return res.status(400).json({ error: 'Faltan datos de la incidencia' });
  }

  const sql = 'INSERT INTO incidencias (fecha, producto, tipo, cantidad, descripcion) VALUES (?, ?, ?, ?, ?)';
  db.run(sql, [date || new Date().toLocaleString('es-PE'), product, type, Number(qty), desc || ''], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.status(201).json({ id: this.lastID, ok: true });
  });
});

// ================= CIERRES =================
app.get('/api/cierres', (req, res) => {
  db.all('SELECT * FROM cierres ORDER BY id DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows.map((r) => ({ ...r, detalle: JSON.parse(r.detalle_json || '[]') })));
  });
});

app.post('/api/cierres', (req, res) => {
  const { turno, usuario, totalVenta, totalIncidencias, detalle } = req.body || {};
  const sql = `
    INSERT INTO cierres (turno, usuario, total_venta, total_incidencias, detalle_json)
    VALUES (?, ?, ?, ?, ?)
  `;
  db.run(
    sql,
    [
      turno || 'Turno Mañana',
      usuario || 'Margarita (Vendedora)',
      Number(totalVenta) || 0,
      Number(totalIncidencias) || 0,
      JSON.stringify(detalle || []),
    ],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.status(201).json({ id: this.lastID, ok: true });
    }
  );
});

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});