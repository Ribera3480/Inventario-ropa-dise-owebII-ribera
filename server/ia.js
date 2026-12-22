import { availableParallelism } from 'node:os'
import {
  contextoCompactoChat,
  planificarChat,
  valoresPermitidos,
  verificarCantidades,
  verificarCifras,
  verificarContenido,
  verificarEntidades,
  verificarEstados,
} from './chat-plan.js'
import { listarProductos } from './db.js'
const PALABRAS_SALUDO = new Set(["hola", "buenas", "buenos", "saludos", "hey"])
import {
  calcularSugerencias,
  redondear2,
  textoBaseExplicacion,
} from './sugerencias.js'

/**
 * Cliente local de Ollama. El backend habla con Ollama en 127.0.0.1:11434
 * (nunca desde el navegador y sin exponer Ollama a la red).
 */
const OLLAMA_URL = (process.env.OLLAMA_URL || 'http://127.0.0.1:11434').replace(/\/+$/, '')
const MODELO_PREFERIDO = process.env.OLLAMA_MODEL || 'qwen-coder-inventario:latest'
const MODELOS_ALTERNATIVOS = ['qwen2.5-coder:1.5b', 'qwen3.5:0.8b']
const HILOS = Math.max(1, Math.min(4, availableParallelism?.() || 2))

const TIMEOUT_ESTADO_MS = 5000
const TIMEOUT_CHAT_MS = 210000
const CACHE_MODELOS_MS = 30000
const MAX_CARACTERES_HISTORIAL = 220
const NUM_CTX = 1024
const MANTENER_MODELO = '10m'

const SISTEMA_CHAT = `Eres el asistente de una tienda de ropa. Responde en español con ortografía correcta, en una o dos frases completas, máximo 45 palabras, usando solo la INFORMACIÓN CALCULADA. No inventes ni cambies modelos, colores, tallas, precios, cantidades ni totales. No hagas cálculos ni operaciones; copia las cifras. No repitas errores de escritura de la pregunta. Dinero: Bs 1.234,56. Sigue la INSTRUCCIÓN.`

const SISTEMA_EXPLICACION = `Reescribe el TEXTO en español, con tono cordial, máximo 45 palabras. Usa únicamente las palabras y cifras del TEXTO. No agregues cálculos, operaciones, porcentajes ni datos nuevos; no cambies ninguna cifra. Dinero: Bs 1.234,56.`

let cacheModelos = { fecha: 0, modelos: [] }

export class ErrorIA extends Error {
  constructor(mensaje, { codigo = 'ERROR_IA', estado = 503, resumen = '' } = {}) {
    super(mensaje)
    this.name = 'ErrorIA'
    this.codigo = codigo
    this.estado = estado
    this.resumen = resumen
  }
}

async function solicitar(ruta, { metodo = 'GET', cuerpo, timeoutMs = TIMEOUT_CHAT_MS } = {}) {
  let respuesta
  try {
    respuesta = await fetch(`${OLLAMA_URL}${ruta}`, {
      method: metodo,
      headers: cuerpo ? { 'Content-Type': 'application/json' } : undefined,
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
      signal: AbortSignal.timeout(timeoutMs),
    })
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw new ErrorIA(
        'La IA local tardó demasiado en responder. Inténtalo nuevamente en unos segundos.',
        { codigo: 'TIEMPO_AGOTADO', estado: 504 },
      )
    }
    throw new ErrorIA(
      `No se pudo conectar con Ollama en ${OLLAMA_URL}. Verifica que el servicio local de Ollama esté en ejecución.`,
      { codigo: 'SIN_CONEXION', estado: 503 },
    )
  }

  let datos = null
  try {
    datos = await respuesta.json()
  } catch {
    datos = null
  }

  if (!respuesta.ok) {
    const detalle = typeof datos?.error === 'string' ? datos.error : ''
    if (respuesta.status === 404) {
      throw new ErrorIA(
        `El modelo solicitado no está instalado en Ollama${detalle ? ` (${detalle})` : ''}.`,
        { codigo: 'MODELO_NO_DISPONIBLE', estado: 503 },
      )
    }
    throw new ErrorIA(
      `Ollama respondió con un error${detalle ? `: ${detalle}` : '.'}`,
      { codigo: 'ERROR_OLLAMA', estado: 502 },
    )
  }

  return datos
}

function seleccionarModelo(modelos) {
  if (modelos.includes(MODELO_PREFERIDO)) return MODELO_PREFERIDO
  for (const alternativo of MODELOS_ALTERNATIVOS) {
    if (modelos.includes(alternativo)) return alternativo
  }
  return null
}

async function listarModelos({ forzar = false } = {}) {
  if (!forzar && Date.now() - cacheModelos.fecha < CACHE_MODELOS_MS) {
    return cacheModelos.modelos
  }

  const datos = await solicitar('/api/tags', { timeoutMs: TIMEOUT_ESTADO_MS })
  const modelos = Array.isArray(datos?.models)
    ? datos.models
        .map((modelo) => modelo?.name || modelo?.model)
        .filter((nombre) => typeof nombre === 'string' && nombre.length > 0)
    : []

  cacheModelos = { fecha: Date.now(), modelos }
  return modelos
}

async function elegirModelo() {
  const modelos = await listarModelos()
  const modelo = seleccionarModelo(modelos)
  if (!modelo) {
    throw new ErrorIA(
      `No hay un modelo compatible instalado en Ollama. Instala «${MODELO_PREFERIDO}» o uno de los alternativos (${MODELOS_ALTERNATIVOS.join(', ')}).`,
      { codigo: 'MODELO_NO_DISPONIBLE', estado: 503 },
    )
  }
  return modelo
}

export async function estadoIA() {
  try {
    const modelos = await listarModelos({ forzar: true })
    const modelo = seleccionarModelo(modelos)
    if (!modelo) {
      return {
        disponible: false,
        modelo: null,
        modelos,
        url: OLLAMA_URL,
        error: `No hay un modelo compatible instalado. Se esperaba «${MODELO_PREFERIDO}» o uno de: ${MODELOS_ALTERNATIVOS.join(', ')}.`,
      }
    }
    return { disponible: true, modelo, modelos, url: OLLAMA_URL }
  } catch (error) {
    return {
      disponible: false,
      modelo: null,
      modelos: [],
      url: OLLAMA_URL,
      error: error?.message || 'No se pudo comprobar el estado de Ollama.',
    }
  }
}

function historialSeguro(historial) {
  return (Array.isArray(historial) ? historial : [])
    .filter((item) => item?.role === 'user' || item?.role === 'assistant')
    .slice(-2)
    .map((item) => ({
      role: item.role,
      content: String(item.content ?? '').slice(0, MAX_CARACTERES_HISTORIAL),
    }))
    .filter((item) => item.content.length > 0)
}

function opcionesOllama(numPredict) {
  return {
    temperature: 0.1,
    top_p: 0.9,
    repeat_penalty: 1.05,
    num_ctx: NUM_CTX,
    num_predict: numPredict,
    num_thread: HILOS,
  }
}

function respuestaCalculada(plan, aviso, modelo = '') {
  return {
    respuesta: plan.respaldo,
    contexto: plan.resumenPublico,
    detalle: plan.detalle,
    generadoPor: 'calculo',
    modelo,
    aviso,
  }
}

function indicacionChat(plan) {
  const sinCoincidencias =
    !['saludo', 'agradecimiento', 'fuera_tema'].includes(plan.tipoFoco) &&
    /^No hay (?:productos|prendas|modelos)\b/.test(plan.baseRespuesta || '')
  if (sinCoincidencias) {
    return 'Responde únicamente copiando la frase de la INFORMACIÓN CALCULADA; no agregues colores, modelos, tallas, precios ni cifras.'
  }

  switch (plan.tipoFoco) {
    case 'saludo':
      if (plan.esSaludoPuro) {
        return '¡Hola! Soy tu asistente de IA. ¿En qué puedo ayudarte hoy?'
      }
      return 'Es un saludo. Preséntate brevemente en español y ofrece ayuda con el inventario; no des cifras, productos, colores ni tallas.'
    case 'agradecimiento':
      return 'Es un agradecimiento. Responde con cortesía e invita a hacer otra consulta del inventario; no des cifras ni nombres de productos.'
    case 'fuera_tema':
      return 'La pregunta no trata del inventario de ropa. Empieza tu respuesta con «Solo puedo ayudarte con el inventario de ropa» y menciona que puedes consultar prendas, tallas, colores, precios y existencias; no empieces con «Sí» ni menciones películas, filtros ni cifras.'
    case 'aclaracion':
      return 'Responde con una oración completa usando el Dato calculado tal como aparece en la INFORMACIÓN CALCULADA; incluye el sujeto (prenda, color, talla, modelo o precio) y repite la cifra; si es una lista de tallas, colores o modelos, enuméralas todas; no agregues cifras ni productos.'
    case 'resumen':
      return 'Resume el estado del inventario con las cifras de la INFORMACIÓN CALCULADA; no agregues cifras nuevas.'
    case 'reposicion':
      return 'Indica el costo total y las unidades totales ya calculadas de la INFORMACIÓN CALCULADA; no hagas cálculos, fórmulas, multiplicaciones ni digas cuántas unidades tocan por cada prenda.'
    case 'agregado': {
      const top = plan.controlContenido?.agregadoTop
      if (!top) {
        return 'Devuelve la distribución completa: enumera todos los grupos con sus productos y unidades tal como aparecen en la INFORMACIÓN CALCULADA; no omitas ningún grupo.'
      }
      const etiqueta =
        top.campo === 'talla' ? 'la talla' : top.campo === 'color' ? 'el color' : 'el modelo'
      const unidad = top.medida === 'productos' ? 'productos' : 'unidades en existencia'
      return `Indica ${etiqueta} con más ${unidad} y su cantidad exacta según la INFORMACIÓN CALCULADA; no confundas cantidad de productos con unidades.`
    }
    case 'pocas':
      return 'Indica cuántas prendas tienen pocas existencias y cuántas unidades suman en total según la INFORMACIÓN CALCULADA; si nombras prendas, copia sus datos exactos y no generalices cantidades por prenda.'
    case 'productos':
      return 'Indica cuántos productos coinciden y cuántas unidades suman en existencia según la INFORMACIÓN CALCULADA; no hagas cálculos. Si la INFORMACIÓN muestra la lista de prendas, empieza nombrando todas las prendas de la lista sin inventar datos; si no la muestra, da solo los totales.'
    case 'conteo':
      return 'Responde en una oración completa indicando el total calculado (productos, prendas/unidades o modelos) tal como aparece en la INFORMACIÓN CALCULADA; no hagas cálculos, no multipliques, no confundas productos con unidades y escribe correctamente las palabras (no repitas errores de la pregunta).'
    case 'superlativo': {
      const unidades = plan.controlContenido?.unidadesPermitidas
      if (Array.isArray(unidades)) {
        if (unidades.length === 0) {
          return 'Indica cuántas prendas comparten el precio extremo, sus modelos y el precio según la INFORMACIÓN CALCULADA; no menciones unidades ni agregues otros productos.'
        }
        if (plan.esLista) {
          return 'Indica cuántas prendas comparten la cantidad extrema, sus modelos y las unidades según la INFORMACIÓN CALCULADA; no agregues otros productos.'
        }
        return 'Indica la prenda extrema con su precio y unidades en existencia según la INFORMACIÓN CALCULADA; no agregues otros productos.'
      }
      return 'Indica la prenda o prendas extremas con su precio y unidades según la INFORMACIÓN CALCULADA; no agregues otros productos.'
    }
    case 'agotadas':
      return 'Indica si hay prendas agotadas y cuántas según la INFORMACIÓN CALCULADA; si no hay, dilo claramente.'
    case 'modelos':
      return 'Indica cuántos modelos hay y sus nombres según la INFORMACIÓN CALCULADA; no inventes modelos.'
    default:
      return 'Responde la pregunta en una o dos frases claras usando solo la INFORMACIÓN CALCULADA. Si hay una lista larga, menciona el total y el dato principal sin enumerar todos los productos.'
  }
}

export async function charlar({ mensaje, historial = [] }) {
  const plan = planificarChat(mensaje, historial)
  const permitidos = valoresPermitidos(plan)
  const esSaludoPuro = [...PALABRAS_SALUDO].some(p => mensaje.trim().split(" ")[0].toLowerCase() === p) && mensaje.length <= 15 && !mensaje.includes("?")
  const compacto = contextoCompactoChat(plan)
  const indicacion = indicacionChat(plan)

  let modelo
  try {
    modelo = await elegirModelo()
  } catch (error) {
    if (error instanceof ErrorIA) {
      return respuestaCalculada(
        plan,
        `${error.message} Se muestra la respuesta calculada por el sistema.`,
      )
    }
    throw error
  }

  let respuesta
  try {
    respuesta = await solicitar('/api/chat', {
      metodo: 'POST',
      cuerpo: {
        model: modelo,
        messages: [
          { role: 'system', content: SISTEMA_CHAT },
          ...historialSeguro(historial),
          {
            role: 'user',
            content: `Pregunta: ${mensaje}\nINFORMACIÓN CALCULADA:\n${compacto}\nINSTRUCCIÓN: ${indicacion}`,
          },
        ],
        stream: false,
        keep_alive: MANTENER_MODELO,
        options: opcionesOllama(96),
      },
    })
  } catch (error) {
    if (error instanceof ErrorIA) {
      return respuestaCalculada(
        plan,
        `${error.message} Se muestra la respuesta calculada por el sistema.`,
        modelo,
      )
    }
    throw error
  }

  const texto =
    typeof respuesta?.message?.content === 'string'
      ? respuesta.message.content.trim()
      : ''

  if (!texto) {
    return respuestaCalculada(
      plan,
      'La IA devolvió una respuesta vacía; se muestra la respuesta calculada por el sistema.',
      modelo,
    )
  }

  if (respuesta?.done_reason === 'length') {
    return respuestaCalculada(
      plan,
      'La respuesta de la IA quedó incompleta; se muestra la respuesta calculada por el sistema.',
      modelo,
    )
  }

  const cifras = verificarCifras(texto, permitidos)
  const cantidades = verificarCantidades(texto, plan)
  const estados = verificarEstados(texto, plan)
  const entidades = verificarEntidades(texto, plan)
  const contenido = verificarContenido(texto, plan)

  if (
    !cifras.ok ||
    !cantidades.ok ||
    !estados.ok ||
    !entidades.ok ||
    !contenido.ok
  ) {
    console.warn(
      'Respuesta de IA descartada por no coincidir con el inventario:',
      [
        ...cifras.inesperados,
        ...cantidades.fallos,
        ...estados.fallos,
        ...entidades.fallos,
        ...contenido.fallos,
      ].join(', '),
    )
    return respuestaCalculada(
      plan,
      'La respuesta de la IA no superó la verificación de datos del inventario; se muestra la respuesta calculada por el sistema.',
      modelo,
    )
  }

  return {
    respuesta: texto,
    contexto: plan.resumenPublico,
    detalle: plan.detalle,
    generadoPor: 'ollama',
    modelo,
    aviso: '',
  }
}

function planExplicacion(productos, resumenBase, datos) {
  const resumen = {
    ...resumenBase,
    umbral: datos.umbral,
    objetivo: datos.objetivo,
    totalSugerencias: datos.totalProductos,
    totalUnidadesSugeridas: datos.totalUnidades,
    costoEstimado: datos.costoEstimado,
    prendasPocas: productos.filter((producto) => producto.existencia <= datos.umbral).length,
    prendasAgotadas: productos.filter((producto) => producto.existencia === 0).length,
  }

  return {
    resumen,
    focoProductos: [],
    focoSugerencias: datos.sugerencias,
    extraNumeros: [],
    esLista: false,
    tipoFoco: 'reposicion',
    productos,
  }
}

export async function explicarSugerencias({ umbral, objetivo }) {
  const productos = listarProductos()
  const resumenBase = {
    totalProductos: productos.length,
    totalPrendas: productos.reduce((total, producto) => total + producto.existencia, 0),
    valorInventario: redondear2(
      productos.reduce(
        (total, producto) => total + producto.precio * producto.existencia,
        0,
      ),
    ),
  }
  const datos = calcularSugerencias(umbral, objetivo)
  const base = textoBaseExplicacion(datos, resumenBase)
  const resumenTexto = base.split('\nDetalle por prenda:')[0]
  const plan = planExplicacion(productos, resumenBase, datos)
  const permitidos = valoresPermitidos(plan)

  let modelo
  try {
    modelo = await elegirModelo()
  } catch (error) {
    if (error instanceof ErrorIA) error.resumen = base
    throw error
  }

  let respuesta
  try {
    respuesta = await solicitar('/api/chat', {
      metodo: 'POST',
      cuerpo: {
        model: modelo,
        messages: [
          { role: 'system', content: SISTEMA_EXPLICACION },
          {
            role: 'user',
            content: `TEXTO:\n${resumenTexto}\n\nReescríbelo en 2 o 3 frases.`,
          },
        ],
        stream: false,
        keep_alive: MANTENER_MODELO,
        options: opcionesOllama(140),
      },
    })
  } catch (error) {
    if (error instanceof ErrorIA) error.resumen = base
    throw error
  }

  const texto =
    typeof respuesta?.message?.content === 'string'
      ? respuesta.message.content.trim()
      : ''

  if (!texto) {
    return {
      explicacion: base,
      generadoPor: 'calculo',
      modelo,
      aviso: 'La IA devolvió una respuesta vacía; se muestra el resumen calculado por el sistema.',
      datos,
    }
  }

  if (respuesta?.done_reason === 'length') {
    return {
      explicacion: base,
      generadoPor: 'calculo',
      modelo,
      aviso:
        'La explicación de la IA quedó incompleta; se muestra el resumen calculado por el sistema.',
      datos,
    }
  }

  const cifras = verificarCifras(texto, permitidos)
  const cantidades = verificarCantidades(texto, plan)
  const estados = verificarEstados(texto, plan)
  const entidades = verificarEntidades(texto, plan)

  if (!cifras.ok || !cantidades.ok || !estados.ok || !entidades.ok) {
    console.warn(
      'Explicación de IA descartada por no coincidir con el inventario:',
      [
        ...cifras.inesperados,
        ...cantidades.fallos,
        ...estados.fallos,
        ...entidades.fallos,
      ].join(', '),
    )
    return {
      explicacion: base,
      generadoPor: 'calculo',
      modelo,
      aviso:
        'La IA devolvió datos que no coinciden con los cálculos del sistema; se muestra el resumen calculado, que es el dato oficial.',
      datos,
    }
  }

  return { explicacion: texto, generadoPor: 'ollama', modelo, aviso: '', datos }
}
