const LIMITES_TEXTO = {
  modelo: 80,
  color: 40,
  talla: 20,
}

const MAX_PRECIO = 1_000_000_000
const MAX_EXISTENCIA = 1_000_000

function esVacio(valor) {
  return valor === '' || valor === null || valor === undefined
}

/**
 * Valida y normaliza los datos de una prenda.
 * Devuelve { ok: true, datos } o { ok: false, errores }.
 */
export function validarProducto(entrada) {
  const errores = {}
  const cuerpo = entrada && typeof entrada === 'object' ? entrada : {}

  const datos = {
    modelo: String(cuerpo.modelo ?? '').trim(),
    color: String(cuerpo.color ?? '').trim(),
    talla: String(cuerpo.talla ?? '').trim(),
    precio: null,
    existencia: null,
  }

  for (const campo of ['modelo', 'color', 'talla']) {
    const valor = datos[campo]
    const etiqueta = campo.charAt(0).toUpperCase() + campo.slice(1)

    if (!valor) {
      errores[campo] = `${etiqueta} es obligatorio.`
    } else if (valor.length > LIMITES_TEXTO[campo]) {
      errores[campo] = `${etiqueta} no puede superar los ${LIMITES_TEXTO[campo]} caracteres.`
    }
  }

  if (esVacio(cuerpo.precio)) {
    errores.precio = 'El precio es obligatorio.'
  } else {
    const precio = Number(cuerpo.precio)
    if (!Number.isFinite(precio)) {
      errores.precio = 'El precio debe ser un número.'
    } else if (precio < 0) {
      errores.precio = 'El precio no puede ser negativo.'
    } else if (precio > MAX_PRECIO) {
      errores.precio = 'El precio es demasiado alto.'
    } else {
      datos.precio = Math.round((precio + Number.EPSILON) * 100) / 100
    }
  }

  if (esVacio(cuerpo.existencia)) {
    errores.existencia = 'La existencia es obligatoria.'
  } else {
    const existencia = Number(cuerpo.existencia)
    if (!Number.isFinite(existencia) || !Number.isInteger(existencia)) {
      errores.existencia = 'La existencia debe ser un número entero.'
    } else if (existencia < 0) {
      errores.existencia = 'La existencia no puede ser negativa.'
    } else if (existencia > MAX_EXISTENCIA) {
      errores.existencia = 'La existencia es demasiado alta.'
    } else {
      datos.existencia = existencia
    }
  }

  if (Object.keys(errores).length > 0) {
    const primerError = Object.values(errores)[0]
    return { ok: false, errores, error: primerError }
  }

  return { ok: true, datos }
}

export function validarParametrosSugerencia(umbralCrudo, objetivoCrudo) {
  const errores = {}

  const umbral = Number(umbralCrudo)
  const objetivo = Number(objetivoCrudo)

  if (!Number.isInteger(umbral) || umbral < 0 || umbral > MAX_EXISTENCIA) {
    errores.umbral = 'El umbral debe ser un número entero mayor o igual a 0.'
  }

  if (!Number.isInteger(objetivo) || objetivo < 1 || objetivo > MAX_EXISTENCIA) {
    errores.objetivo = 'El objetivo debe ser un número entero mayor o igual a 1.'
  }

  if (
    !errores.umbral &&
    !errores.objetivo &&
    objetivo <= umbral
  ) {
    errores.objetivo = 'El objetivo debe ser mayor que el umbral de pocas existencias.'
  }

  if (Object.keys(errores).length > 0) {
    return {
      ok: false,
      errores,
      error: Object.values(errores)[0],
    }
  }

  return { ok: true, umbral, objetivo }
}

const MAX_MENSAJE_IA = 500
const MAX_HISTORIAL_IA = 6
const MAX_CARACTERES_HISTORIAL_IA = 800

/**
 * Valida el mensaje del chat y normaliza el historial reciente.
 * Solo se aceptan roles «user» y «assistant».
 */
export function validarMensajeChat(entrada) {
  const cuerpo = entrada && typeof entrada === 'object' ? entrada : {}
  const mensaje = String(cuerpo.mensaje ?? '').trim()
  const errores = {}

  if (!mensaje) {
    errores.mensaje = 'Escribe una pregunta para el asistente.'
  } else if (mensaje.length > MAX_MENSAJE_IA) {
    errores.mensaje = `La pregunta no puede superar los ${MAX_MENSAJE_IA} caracteres.`
  }

  const historial = []
  if (Array.isArray(cuerpo.historial)) {
    for (const item of cuerpo.historial.slice(-MAX_HISTORIAL_IA)) {
      const rol = item?.role === 'user' || item?.role === 'assistant' ? item.role : null
      const contenido = typeof item?.content === 'string' ? item.content.trim() : ''
      if (!rol || !contenido) continue
      historial.push({
        role: rol,
        content: contenido.slice(0, MAX_CARACTERES_HISTORIAL_IA),
      })
    }
  }

  if (Object.keys(errores).length > 0) {
    return { ok: false, errores, error: Object.values(errores)[0] }
  }

  return { ok: true, mensaje, historial }
}
