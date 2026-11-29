const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Servir tu frontend en http://localhost:3000
app.use(express.static(path.join(__dirname, '../frontend')));

// Datos temporales en memoria (luego los pasamos a SQLite al final)
let productos = [
  { id: 1, nombre: 'Pan francés', precio: 0.30, stockInicial: 100 },
  { id: 2, nombre: 'Croissant', precio: 2.50, stockInicial: 40 }
];

let cierres = [];

app.get('/api/health', (req, res) => {
  res.json({ ok: true, mensaje: 'Servidor de panadería listo' });
});

app.get('/api/productos', (req, res) => {
  res.json(productos);
});

app.post('/api/cierres', (req, res) => {
  const nuevoCierre = {
    id: Date.now(),
    fecha: new Date().toISOString(),
    ...req.body
  };
  cierres.push(nuevoCierre);
  res.status(201).json(nuevoCierre);
});

app.get('/api/cierres', (req, res) => {
  res.json(cierres);
});

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});