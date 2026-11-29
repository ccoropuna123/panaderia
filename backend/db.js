const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'panaderia.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS productos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      categoria TEXT DEFAULT 'Panes',
      precio REAL NOT NULL DEFAULT 0,
      stockInicial INTEGER NOT NULL DEFAULT 0,
      stockActual INTEGER NOT NULL DEFAULT 0,
      payload TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS incidencias (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fecha TEXT NOT NULL,
      producto TEXT NOT NULL,
      tipo TEXT NOT NULL,
      cantidad INTEGER NOT NULL,
      descripcion TEXT,
      payload TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS cierres (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fecha TEXT NOT NULL,
      turno TEXT,
      usuario TEXT,
      totalVenta REAL DEFAULT 0,
      totalIncidencias INTEGER DEFAULT 0,
      payload TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS usuarios (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        rol TEXT DEFAULT 'Vendedora',
        password TEXT NOT NULL,
        creadoEn TEXT NOT NULL
   )
  `);
});

module.exports = db;