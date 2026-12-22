/**
 * Cliente HTTP del inventario. Todas las peticiones pasan por /api,
 * que Vite redirige al backend Express en desarrollo.
 */
async function solicitar(url, opciones = {}) {
  let respuesta

  try {
    respuesta = await fetch(url, opciones)
  } catch {
    throw new Error(
      'No se pudo conectar con el servidor. Verifica que el backend esté en ejecución (npm run server).',
    )
  }

  let datos = null
  const tipoContenido = respuesta.headers.get('content-type') || ''
  if (respuesta.status !== 204 && tipoContenido.includes('application/json')) {
    try {
      datos = await respuesta.json()
    } catch {
      datos = null
    }
  }

  if (!respuesta.ok) {
    const mensaje =
      datos?.error ||
      `El servidor respondió con el código ${respuesta.status}. Inténtalo nuevamente.`
    const error = new Error(mensaje)
    error.estado = respuesta.status
    error.codigo = datos?.codigo || ''
    error.errores = datos?.errores ?? null
    error.resumen = typeof datos?.resumen === 'string' ? datos.resumen : ''
    throw error
  }

  return datos
}

function opcionesJson(metodo, cuerpo) {
  return {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  }
}

export async function listarProductos() {
  const datos = await solicitar('/api/productos')
  return Array.isArray(datos?.productos) ? datos.productos : []
}

export function obtenerProducto(id) {
  return solicitar(`/api/productos/${encodeURIComponent(id)}`)
}

export function crearProducto(producto) {
  return solicitar('/api/productos', opcionesJson('POST', producto))
}

export function actualizarProducto(id, producto) {
  return solicitar(
    `/api/productos/${encodeURIComponent(id)}`,
    opcionesJson('PUT', producto),
  )
}

export function eliminarProducto(id) {
  return solicitar(`/api/productos/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export function obtenerSugerencias({ umbral, objetivo }) {
  const parametros = new URLSearchParams({
    umbral: String(umbral),
    objetivo: String(objetivo),
  })
  return solicitar(`/api/sugerencias-compra?${parametros.toString()}`)
}

export function obtenerEstadoIA() {
  return solicitar('/api/ia/estado')
}

export function enviarMensajeIA({ mensaje, historial = [] }) {
  return solicitar('/api/ia/chat', opcionesJson('POST', { mensaje, historial }))
}

export function explicarSugerencias({ umbral, objetivo }) {
  return solicitar(
    '/api/ia/explicar-sugerencias',
    opcionesJson('POST', { umbral, objetivo }),
  )
}
