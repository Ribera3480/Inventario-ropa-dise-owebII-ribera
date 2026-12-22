import express from 'express'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  RUTA_BASE_DATOS,
  actualizarProducto,
  cerrarBaseDeDatos,
  crearProducto,
  eliminarProducto,
  listarProductos,
  obtenerProducto,
} from './db.js'
import {
  ErrorIA,
  charlar,
  estadoIA,
  explicarSugerencias,
} from './ia.js'
import { calcularSugerencias } from './sugerencias.js'
import {
  validarMensajeChat,
  validarParametrosSugerencia,
  validarProducto,
} from './validacion.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const HOST = process.env.HOST || '0.0.0.0'
const PORT = Number(process.env.PORT) || 8080

const UMBRAL_DEFECTO = 3
const OBJETIVO_DEFECTO = 10

const app = express()
app.disable('x-powered-by')
app.use(express.json({ limit: '64kb' }))

function leerId(valor) {
  if (typeof valor !== 'string' || !/^\d+$/.test(valor)) return null
  const id = Number(valor)
  if (!Number.isSafeInteger(id) || id <= 0) return null
  return id
}

function leerEnteroDeConsulta(valor, porDefecto) {
  if (valor === undefined || valor === '') return porDefecto
  if (typeof valor !== 'string' || !/^-?\d+$/.test(valor)) return Number.NaN
  return Number(valor)
}

app.get('/api/salud', (_req, res) => {
  res.json({ ok: true, servicio: 'inventario-ropa' })
})

app.get('/api/productos', (_req, res) => {
  res.json({ productos: listarProductos() })
})

app.get('/api/productos/:id', (req, res) => {
  const id = leerId(req.params.id)
  if (id === null) {
    res.status(400).json({ error: 'El identificador de la prenda no es válido.' })
    return
  }

  const producto = obtenerProducto(id)
  if (!producto) {
    res.status(404).json({ error: 'La prenda solicitada no existe.' })
    return
  }

  res.json(producto)
})

app.post('/api/productos', (req, res) => {
  const validacion = validarProducto(req.body)
  if (!validacion.ok) {
    res.status(400).json({ error: validacion.error, errores: validacion.errores })
    return
  }

  const producto = crearProducto(validacion.datos)
  res.status(201).json(producto)
})

app.put('/api/productos/:id', (req, res) => {
  const id = leerId(req.params.id)
  if (id === null) {
    res.status(400).json({ error: 'El identificador de la prenda no es válido.' })
    return
  }

  const validacion = validarProducto(req.body)
  if (!validacion.ok) {
    res.status(400).json({ error: validacion.error, errores: validacion.errores })
    return
  }

  const producto = actualizarProducto(id, validacion.datos)
  if (!producto) {
    res.status(404).json({ error: 'La prenda que intentas modificar ya no existe.' })
    return
  }

  res.json(producto)
})

app.delete('/api/productos/:id', (req, res) => {
  const id = leerId(req.params.id)
  if (id === null) {
    res.status(400).json({ error: 'El identificador de la prenda no es válido.' })
    return
  }

  const eliminado = eliminarProducto(id)
  if (!eliminado) {
    res.status(404).json({ error: 'La prenda que intentas eliminar ya no existe.' })
    return
  }

  res.status(204).end()
})

app.get('/api/sugerencias-compra', (req, res) => {
  const umbral = leerEnteroDeConsulta(req.query.umbral, UMBRAL_DEFECTO)
  const objetivo = leerEnteroDeConsulta(req.query.objetivo, OBJETIVO_DEFECTO)

  const validacion = validarParametrosSugerencia(umbral, objetivo)
  if (!validacion.ok) {
    res.status(400).json({ error: validacion.error, errores: validacion.errores })
    return
  }

  res.json(calcularSugerencias(validacion.umbral, validacion.objetivo))
})

app.get('/api/ia/estado', async (_req, res) => {
  res.json(await estadoIA())
})

app.post('/api/ia/chat', async (req, res, next) => {
  const validacion = validarMensajeChat(req.body)
  if (!validacion.ok) {
    res.status(400).json({ error: validacion.error, errores: validacion.errores })
    return
  }

  try {
    res.json(await charlar(validacion))
  } catch (error) {
    if (error instanceof ErrorIA) {
      res.status(error.estado).json({ error: error.message, codigo: error.codigo })
      return
    }
    next(error)
  }
})

app.post('/api/ia/explicar-sugerencias', async (req, res, next) => {
  const cuerpo = req.body && typeof req.body === 'object' ? req.body : {}
  const validacion = validarParametrosSugerencia(cuerpo.umbral, cuerpo.objetivo)
  if (!validacion.ok) {
    res.status(400).json({ error: validacion.error, errores: validacion.errores })
    return
  }

  try {
    res.json(await explicarSugerencias(validacion))
  } catch (error) {
    if (error instanceof ErrorIA) {
      res.status(error.estado).json({
        error: error.message,
        codigo: error.codigo,
        resumen: error.resumen || undefined,
      })
      return
    }
    next(error)
  }
})

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'El recurso solicitado no existe.' })
})

// En producción (npm run build && npm start) el backend también sirve el frontend.
const distPath = join(__dirname, '..', 'dist')
const indexHtml = join(distPath, 'index.html')

if (existsSync(indexHtml)) {
  app.use(express.static(distPath))
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) {
      next()
      return
    }
    res.sendFile(indexHtml)
  })
}

app.use((error, _req, res, next) => {
  if (res.headersSent) {
    next(error)
    return
  }

  if (error?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'El cuerpo de la solicitud no es JSON válido.' })
    return
  }

  if (error?.type === 'entity.too.large') {
    res.status(413).json({ error: 'La solicitud es demasiado grande.' })
    return
  }

  console.error('Error no controlado:', error)
  res.status(500).json({ error: 'Ocurrió un error interno en el servidor.' })
})

const servidor = app.listen(PORT, HOST, () => {
  console.log(`API de inventario de ropa: http://127.0.0.1:${PORT}/api`)
  console.log(`Base de datos SQLite: ${RUTA_BASE_DATOS}`)
  if (existsSync(indexHtml)) {
    console.log(`Frontend compilado servido desde: http://127.0.0.1:${PORT}`)
  } else {
    console.log('Frontend en desarrollo: ejecuta «npm run dev» y abre http://localhost:8080')
  }
})

function apagar(senal) {
  console.log(`\nRecibida señal ${senal}; cerrando el servidor…`)
  servidor.close(() => {
    cerrarBaseDeDatos()
    process.exit(0)
  })
  setTimeout(() => process.exit(1), 5000).unref()
}

process.on('SIGINT', () => apagar('SIGINT'))
process.on('SIGTERM', () => apagar('SIGTERM'))
