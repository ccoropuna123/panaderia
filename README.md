# Panadería La Lucha — Control de Inventario y Cierre de Turno

Aplicación web para gestionar el inventario diario del mostrador, registrar devoluciones y donaciones, y generar el resumen de cierre de turno con opción de imprimir o guardar en PDF.

## Stack tecnológico

* **Frontend:** React + Vite
* **Backend:** Node.js + Express
* **Base de datos:** SQLite (`backend/panaderia.db`)
* **Seguridad de contraseñas:** Hash con `crypto.scryptSync` (`salt:hash`) y verificación segura con `crypto.timingSafeEqual`

## Requisitos para probar el proyecto en local

Si un colaborador va a correr la aplicación completa en su equipo, necesita:

1. **Git** para clonar o descargar el repositorio.
2. **Node.js (versión LTS)** para instalar dependencias y ejecutar tanto el backend como el frontend.
3. **Navegador web moderno** (Chrome, Edge, Firefox, etc.).
4. **Opcional:**
   * **Visual Studio Code** (u otro editor de código) para revisar o modificar archivos.
   * **DB Browser for SQLite** para inspeccionar visualmente las tablas de `panaderia.db` (`usuarios`, `productos`, `incidencias`, `cierres`).

> **Nota sobre GitHub Pages:** GitHub Pages (`github.io`) solo aloja archivos estáticos del frontend, por lo que no ejecuta el servidor Express ni guarda datos en SQLite. Para probar el flujo completo con base de datos, se debe ejecutar el backend y el frontend en local (o apuntar el frontend a un backend desplegado en la nube).

## Cómo ejecutar el proyecto

Abre **dos terminales** (una para el backend y otra para el frontend):

### 1. Levantar el backend

```bash
cd backend
npm install
node server.js
```

El servidor quedará escuchando en `http://localhost:3000`.

### 2. Levantar el frontend

```bash
cd frontend-react
npm install
npm run dev
```

Abre la URL local que muestre Vite en el navegador (por lo general `http://localhost:5173`).

## Flujo básico de uso

1. **Registro e inicio de sesión:** Crea una cuenta desde **Registrar Usuario** (el sistema te llevará a **Iniciar Sesión**) y entra con tu correo y contraseña.
2. **Preparar stock del turno:** En **Inventario Principal**, ajusta cantidades con `+` y `-`, o usa **+ Agregar Producto** / **✏️ Editar**. *(Puedes abrir el botón `?` para ver el recorrido paso a paso).*
3. **Guardar inventario inicial:** Pulsa **Guardar Inventario Inicial** para fijar la base del turno y sincronizar los productos con la base de datos.
4. **Registrar incidencias:** Si hay devoluciones o donaciones durante el turno, ve a **Devoluciones y Donaciones** y pulsa **+ Registrar Nueva Incidencia**.
5. **Cerrar turno y sacar PDF:** Entra a **Resumen de Cierre**, digita las unidades **Vendidas** de cada producto y pulsa **Imprimir / Guardar PDF** para registrar el cierre y generar el reporte.



### Volver a levantar el proyecto después de detenerlo (`Ctrl + C`)
Si ya instalaste dependencias antes (`npm install`), no necesitas volver a instalarlas cada vez:
1. En la terminal de `backend`, ejecuta `node server.js`.
2. En la terminal de `frontend-react`, ejecuta `npm run dev`.
3. Abre nuevamente la URL de Vite en el navegador.