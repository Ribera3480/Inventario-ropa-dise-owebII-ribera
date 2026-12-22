import { existsSync, mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import { PRODUCTOS_INICIALES } from './seed.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

const rutaDatos = process.env.DB_PATH
  ? resolve(process.env.DB_PATH)
  : join(__dirname, 'data', 'inventario.db')

mkdirSync(dirname(rutaDatos), { recursive: true })

const db = new DatabaseSync(rutaDatos)

db.exec('PRAGMA journal_mode = WAL;')
db.exec('PRAGMA foreign_keys = ON;')

db.exec(`
  CREATE TABLE IF NOT EXISTS productos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    modelo TEXT NOT NULL,
    color TEXT NOT NULL,
    talla TEXT NOT NULL,
    precio REAL NOT NULL CHECK (precio >= 0),
    existencia INTEGER NOT NULL CHECK (existencia >= 0),
    creado_en TEXT NOT NULL,
    actualizado_en TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS meta (
    clave TEXT PRIMARY KEY,
    valor TEXT NOT NULL
  );
`)

function sembrarSiEsNecesario() {
  const yaSembrado = db.prepare('SELECT valor FROM meta WHERE clave = ?').get('seed_aplicado')
  if (yaSembrado) return

  const ahora = new Date().toISOString()
  const insertar = db.prepare(`
    INSERT INTO productos (modelo, color, talla, precio, existencia, creado_en, actualizado_en)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `)
  const guardarMeta = db.prepare('INSERT INTO meta (clave, valor) VALUES (?, ?)')

  db.exec('BEGIN')
  try {
    for (const producto of PRODUCTOS_INICIALES) {
      insertar.run(
        producto.modelo,
        producto.color,
        producto.talla,
        producto.precio,
        producto.existencia,
        ahora,
        ahora,
      )
    }
    guardarMeta.run('seed_aplicado', ahora)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

sembrarSiEsNecesario()

function aProducto(fila) {
  if (!fila) return null
  return {
    id: Number(fila.id),
    modelo: fila.modelo,
    color: fila.color,
    talla: fila.talla,
    precio: Number(fila.precio),
    existencia: Number(fila.existencia),
  }
}

const consultas = {
  listar: db.prepare(`
    SELECT id, modelo, color, talla, precio, existencia
    FROM productos
    ORDER BY id ASC
  `),
  obtener: db.prepare(`
    SELECT id, modelo, color, talla, precio, existencia
    FROM productos
    WHERE id = ?
  `),
  insertar: db.prepare(`
    INSERT INTO productos (modelo, color, talla, precio, existencia, creado_en, actualizado_en)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `),
  actualizar: db.prepare(`
    UPDATE productos
    SET modelo = ?, color = ?, talla = ?, precio = ?, existencia = ?, actualizado_en = ?
    WHERE id = ?
  `),
  eliminar: db.prepare('DELETE FROM productos WHERE id = ?'),
  conPocoStock: db.prepare(`
    SELECT id, modelo, color, talla, precio, existencia
    FROM productos
    WHERE existencia <= ?
    ORDER BY existencia ASC, modelo COLLATE NOCASE ASC, color COLLATE NOCASE ASC, talla ASC, id ASC
  `),
}

export function listarProductos() {
  return consultas.listar.all().map(aProducto)
}

export function obtenerProducto(id) {
  return aProducto(consultas.obtener.get(id))
}

export function crearProducto(datos) {
  const ahora = new Date().toISOString()
  const resultado = consultas.insertar.run(
    datos.modelo,
    datos.color,
    datos.talla,
    datos.precio,
    datos.existencia,
    ahora,
    ahora,
  )
  return obtenerProducto(Number(resultado.lastInsertRowid))
}

export function actualizarProducto(id, datos) {
  const ahora = new Date().toISOString()
  const resultado = consultas.actualizar.run(
    datos.modelo,
    datos.color,
    datos.talla,
    datos.precio,
    datos.existencia,
    ahora,
    id,
  )
  if (Number(resultado.changes) === 0) return null
  return obtenerProducto(id)
}

export function eliminarProducto(id) {
  const resultado = consultas.eliminar.run(id)
  return Number(resultado.changes) > 0
}

export function productosConPocoStock(umbral) {
  return consultas.conPocoStock.all(umbral).map(aProducto)
}

export function cerrarBaseDeDatos() {
  try {
    db.close()
  } catch (error) {
    console.warn('No se pudo cerrar la base de datos:', error.message)
  }
}

export const RUTA_BASE_DATOS = rutaDatos
