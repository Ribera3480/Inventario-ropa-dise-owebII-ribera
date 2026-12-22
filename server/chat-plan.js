import { listarProductos } from './db.js'
import {
  calcularSugerencias,
  formatearBs,
  redondear2,
  textoBaseExplicacion,
} from './sugerencias.js'
import { interpretarMensaje } from './consulta.js'

const UMBRAL_DEFECTO = 3
const OBJETIVO_DEFECTO = 10

const COLORES_COMUNES = [
  'rojo', 'azul', 'verde', 'amarillo', 'negro', 'blanco', 'gris', 'marron',
  'beige', 'rosado', 'rosa', 'morado', 'violeta', 'naranja', 'celeste',
  'turquesa', 'dorado', 'plateado', 'crema', 'caqui', 'lila', 'fucsia',
  'mostaza', 'coral', 'salmon', 'chocolate',
]

function normalizarTexto(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function normalizarEspacios(texto) {
  return normalizarTexto(texto).replace(/\s+/g, ' ').trim()
}

function escaparRegex(texto) {
  return String(texto).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function contieneFrase(textoNormalizado, frase) {
  if (!frase) return false
  const regex = new RegExp(
    `(?:^|[^a-z0-9])${escaparRegex(frase)}(?=$|[^a-z0-9])`,
  )
  return regex.test(textoNormalizado)
}

function fraseFlexibleRegex(frase) {
  const palabras = normalizarEspacios(frase).split(' ').filter(Boolean)
  const patron = palabras.map((palabra) => `${escaparRegex(palabra)}(?:s|es)?`).join('\\s+')
  return new RegExp(`(?:^|[^a-z0-9])${patron}(?=$|[^a-z0-9])`)
}

function plural(cantidad, singular, pluralForma) {
  return `${cantidad} ${Number(cantidad) === 1 ? singular : pluralForma}`
}

function filtrosVacios() {
  return {
    modelTerms: [],
    permitirORModelos: false,
    colores: [],
    tallas: [],
    precio: null,
    existencia: null,
    agotado: false,
  }
}

function clonarFiltros(filtros) {
  const base = filtrosVacios()
  if (!filtros) return base
  return {
    modelTerms: [...(filtros.modelTerms || [])],
    permitirORModelos: Boolean(filtros.permitirORModelos),
    colores: [...(filtros.colores || [])],
    tallas: [...(filtros.tallas || [])],
    precio: filtros.precio ? { ...filtros.precio } : null,
    existencia: filtros.existencia ? { ...filtros.existencia } : null,
    agotado: Boolean(filtros.agotado),
  }
}

function tieneAlgunFiltro(filtros) {
  if (!filtros) return false
  return Boolean(
    filtros.modelTerms?.length ||
    filtros.colores?.length ||
    filtros.tallas?.length ||
    filtros.precio ||
    filtros.existencia ||
    filtros.agotado,
  )
}

function tieneFiltroAdemasAgotado(filtros) {
  if (!filtros) return false
  return Boolean(
    filtros.modelTerms?.length ||
    filtros.colores?.length ||
    filtros.tallas?.length ||
    filtros.precio ||
    filtros.existencia,
  )
}

function textoComparador(filtro) {
  if (!filtro) return ''
  if (filtro.op === 'entre') return `entre ${filtro.min} y ${filtro.max}`
  const op = {
    '>': 'mayor a',
    '<': 'menor a',
    '>=': 'al menos',
    '<=': 'como máximo',
    '=': 'exactamente',
  }[filtro.op]
  return `${op || filtro.op} ${filtro.valor}`
}

function descripcionFiltros(filtros) {
  const partes = []
  if (filtros?.modelTerms?.length) {
    partes.push(
      `modelo ${filtros.permitirORModelos ? 'cualquiera de: ' : ''}${filtros.modelTerms.join(' ')}`,
    )
  }
  if (filtros?.colores?.length) partes.push(`color ${filtros.colores.join(' o ')}`)
  if (filtros?.tallas?.length) {
    const tallas = filtros.tallas.map((talla) => (/^[a-z]+$/.test(talla) ? talla.toUpperCase() : talla))
    partes.push(`talla ${tallas.join(', ')}`)
  }
  if (filtros?.precio) partes.push(`precio ${textoComparador(filtros.precio)} Bs`)
  if (filtros?.existencia) partes.push(`existencia ${textoComparador(filtros.existencia)} unidades`)
  if (filtros?.agotado) partes.push('agotadas (0 unidades)')
  return partes.length ? partes.join(', ') : 'todo el inventario'
}

function numerosDeFiltros(filtros) {
  const numeros = []
  for (const filtro of [filtros?.precio, filtros?.existencia]) {
    if (!filtro) continue
    if (filtro.op === 'entre') {
      numeros.push(filtro.min, filtro.max)
    } else {
      numeros.push(filtro.valor)
    }
  }
  for (const talla of filtros?.tallas || []) {
    if (/^\d+$/.test(talla)) numeros.push(Number(talla))
  }
  return numeros.filter((numero) => Number.isFinite(numero))
}

function cumpleComparacion(valor, filtro) {
  if (!filtro) return true
  const numero = Number(valor)
  switch (filtro.op) {
    case '>':
      return numero > filtro.valor
    case '<':
      return numero < filtro.valor
    case '>=':
      return numero >= filtro.valor
    case '<=':
      return numero <= filtro.valor
    case '=':
      return numero === filtro.valor
    case 'entre':
      return numero >= filtro.min && numero <= filtro.max
    default:
      return true
  }
}

function variantesColor(color) {
  const base = normalizarEspacios(color)
  const variantes = new Set([base])
  if (!base) return []
  const palabras = base.split(' ')
  const ultima = palabras[palabras.length - 1]
  const prefijo = palabras.slice(0, -1).join(' ')
  const agregar = (forma) => variantes.add(prefijo ? `${prefijo} ${forma}` : forma)
  if (ultima.endsWith('o')) {
    agregar(`${ultima.slice(0, -1)}a`)
    agregar(`${ultima}s`)
    agregar(`${ultima.slice(0, -1)}as`)
  } else if (ultima.endsWith('a')) {
    agregar(`${ultima.slice(0, -1)}o`)
    agregar(`${ultima}s`)
    agregar(`${ultima.slice(0, -1)}os`)
  } else {
    agregar(`${ultima}s`)
    agregar(`${ultima}es`)
  }
  return [...variantes].filter(Boolean)
}

function colorProductoCoincide(producto, color) {
  const p = normalizarEspacios(producto.color)
  const c = normalizarEspacios(color)
  if (!c) return true
  if (p === c) return true
  if (p.startsWith(`${c} `) || c.startsWith(`${p} `)) return true
  return variantesColor(color).some((variante) => normalizarEspacios(variante) === p)
}

function tallaProductoCoincide(producto, talla) {
  return normalizarEspacios(producto.talla) === normalizarEspacios(talla)
}

function terminosProducto(producto) {
  return normalizarEspacios(`${producto.modelo} ${producto.color} ${producto.talla}`)
}

function variantesTermino(token) {
  const variantes = new Set([token])
  if (token.length > 3 && token.endsWith('s')) variantes.add(token.slice(0, -1))
  if (token.length > 4 && token.endsWith('es')) variantes.add(token.slice(0, -2))
  for (const variante of [...variantes]) {
    if (variante.length > 3 && variante.endsWith('a')) variantes.add(`${variante.slice(0, -1)}o`)
    if (variante.length > 4 && variante.endsWith('as')) variantes.add(`${variante.slice(0, -2)}o`)
  }
  return [...variantes].filter(Boolean)
}

function terminoCoincideProducto(producto, termino) {
  const base = normalizarEspacios(termino)
  if (!base) return true
  const texto = terminosProducto(producto)
  for (const variante of variantesTermino(base)) {
    if (variante.length < 2) continue
    if (texto.includes(variante)) return true
  }
  return false
}

function aplicarFiltros(productos, filtros) {
  if (!filtros) return productos.slice()
  let resultado = productos.slice()
  if (filtros.modelTerms?.length) {
    resultado = resultado.filter((producto) =>
      filtros.permitirORModelos
        ? filtros.modelTerms.some((termino) => terminoCoincideProducto(producto, termino))
        : filtros.modelTerms.every((termino) => terminoCoincideProducto(producto, termino)),
    )
  }
  if (filtros.colores?.length) {
    resultado = resultado.filter((producto) =>
      filtros.colores.some((color) => colorProductoCoincide(producto, color)),
    )
  }
  if (filtros.tallas?.length) {
    resultado = resultado.filter((producto) =>
      filtros.tallas.some((talla) => tallaProductoCoincide(producto, talla)),
    )
  }
  if (filtros.precio) {
    resultado = resultado.filter((producto) => cumpleComparacion(producto.precio, filtros.precio))
  }
  if (filtros.existencia) {
    resultado = resultado.filter((producto) =>
      cumpleComparacion(producto.existencia, filtros.existencia),
    )
  }
  if (filtros.agotado) {
    resultado = resultado.filter((producto) => producto.existencia === 0)
  }
  return resultado
}

function agruparProductos(productos, campo) {
  const mapa = new Map()
  for (const producto of productos) {
    const valor = String(producto[campo] ?? '').trim() || 'Sin dato'
    const clave = normalizarEspacios(valor)
    let grupo = mapa.get(clave)
    if (!grupo) {
      grupo = { valor, productos: [], cantidad: 0, unidades: 0 }
      mapa.set(clave, grupo)
    }
    grupo.productos.push(producto)
    grupo.cantidad += 1
    grupo.unidades += producto.existencia
  }
  return [...mapa.values()]
}

function sumarExistencias(productos) {
  return productos.reduce((total, producto) => total + producto.existencia, 0)
}

function etiquetaProducto(producto) {
  return `${producto.modelo} (${producto.color}, talla ${producto.talla})`
}

function lineasGrupos(grupos) {
  return grupos
    .map(
      (grupo) =>
        `- ${grupo.valor}: ${grupo.cantidad} ${grupo.cantidad === 1 ? 'producto' : 'productos'}, ${grupo.unidades} ${grupo.unidades === 1 ? 'unidad' : 'unidades'}`,
    )
    .join('\n')
}

function baseProductos(productos, { con, vacio }) {
  if (productos.length === 0) return vacio
  const lineas = productos.map(
    (producto) =>
      `- ${producto.modelo} (${producto.color}, talla ${producto.talla}): ${plural(producto.existencia, 'unidad', 'unidades')} en existencia, precio ${formatearBs(producto.precio)}.`,
  )
  return [con, ...lineas].join('\n')
}

function baseSugerencias(sugerencias, { con, vacio }) {
  if (sugerencias.length === 0) return vacio
  const totalUnidades = sugerencias.reduce((total, item) => total + item.cantidadSugerida, 0)
  const costo = redondear2(sugerencias.reduce((total, item) => total + item.costoEstimado, 0))
  const lineas = sugerencias.map(
    (item) =>
      `- ${item.modelo} (${item.color}, talla ${item.talla}): existencia ${item.existencia}; reponer ${plural(item.cantidadSugerida, 'unidad', 'unidades')}; costo estimado ${formatearBs(item.costoEstimado)}.`,
  )
  return [
    con,
    ...lineas,
    `En total: ${plural(sugerencias.length, 'prenda', 'prendas')}, ${plural(totalUnidades, 'unidad', 'unidades')} por reponer, costo estimado ${formatearBs(costo)}.`,
  ].join('\n')
}

function resumenReposicionChat(sugerencias, { con, vacio }) {
  if (sugerencias.length === 0) return vacio
  const totalUnidades = sugerencias.reduce((total, item) => total + item.cantidadSugerida, 0)
  const costo = redondear2(sugerencias.reduce((total, item) => total + item.costoEstimado, 0))
  const nombres = sugerencias.map(
    (item) => `${item.modelo} (${item.color}, talla ${item.talla})`,
  )
  const listado =
    nombres.length <= 6
      ? nombres.join('; ')
      : `${nombres.slice(0, 6).join('; ')}; y ${nombres.length - 6} prendas más`
  return [
    con,
    `Totales ya calculados: ${plural(sugerencias.length, 'prenda', 'prendas')} por reponer, ${plural(totalUnidades, 'unidad', 'unidades')} en total, costo total ${formatearBs(costo)}.`,
    `Prendas: ${listado}.`,
  ].join('\n')
}

function sugerenciasFiltradas(productos, umbral, objetivo) {
  return productos
    .filter((producto) => producto.existencia <= umbral)
    .map((producto) => {
      const cantidadSugerida = Math.max(0, objetivo - producto.existencia)
      return {
        ...producto,
        cantidadSugerida,
        costoEstimado: redondear2(cantidadSugerida * producto.precio),
      }
    })
    .filter((producto) => producto.cantidadSugerida > 0)
}

function seleccionarExtremos(productos, campo, orden) {
  if (productos.length === 0) return { extremo: null, ganadores: [] }
  const valores = productos.map((producto) => Number(producto[campo]))
  const extremo = orden === 'min' ? Math.min(...valores) : Math.max(...valores)
  const ganadores = productos.filter((producto) => Number(producto[campo]) === extremo)
  return { extremo, ganadores }
}

function listarModelosNombres(productos) {
  return [...new Set(productos.map((producto) => producto.modelo))]
}

function detalleProductos(productos) {
  if (productos.length === 0) return null
  return {
    tipo: 'productos',
    items: productos.map((producto) => ({
      id: producto.id,
      modelo: producto.modelo,
      color: producto.color,
      talla: producto.talla,
      precio: producto.precio,
      existencia: producto.existencia,
    })),
  }
}

function detalleReposicion(sugerencias, umbral, objetivo) {
  if (sugerencias.length === 0) return null
  return {
    tipo: 'reposicion',
    umbral,
    objetivo,
    totalUnidades: sugerencias.reduce((total, item) => total + item.cantidadSugerida, 0),
    costoEstimado: redondear2(
      sugerencias.reduce((total, item) => total + item.costoEstimado, 0),
    ),
    items: sugerencias.map((item) => ({
      id: item.id,
      modelo: item.modelo,
      color: item.color,
      talla: item.talla,
      precio: item.precio,
      existencia: item.existencia,
      cantidadSugerida: item.cantidadSugerida,
      costoEstimado: item.costoEstimado,
    })),
  }
}

function resumenInventario(productos) {
  return {
    totalProductos: productos.length,
    totalPrendas: productos.reduce((total, producto) => total + producto.existencia, 0),
    valorInventario: redondear2(
      productos.reduce((total, producto) => total + producto.precio * producto.existencia, 0),
    ),
  }
}

function resumenPublico(resumen) {
  return {
    totalProductos: resumen.totalProductos,
    totalPrendas: resumen.totalPrendas,
    valorInventario: resumen.valorInventario,
    umbral: resumen.umbral,
    objetivo: resumen.objetivo,
    totalSugerencias: resumen.totalSugerencias,
    totalUnidadesSugeridas: resumen.totalUnidadesSugeridas,
    costoEstimado: resumen.costoEstimado,
    prendasAgotadas: resumen.prendasAgotadas,
  }
}

function nuevoEstado({ tipo, filtros, scope, ultimoTipo, ...meta }) {
  return {
    tipo,
    filtros: clonarFiltros(filtros),
    scopeIds: (scope || []).map((producto) => producto.id),
    ultimoTipo,
    ...meta,
  }
}

function productosDeEstado(productos, estado) {
  if (!estado) return []
  const ids = new Set(estado.scopeIds || [])
  return productos.filter((producto) => ids.has(producto.id))
}

function resumenAtributo(atributo, scope) {
  const etiqueta =
    {
      precio: 'precio',
      unidades: 'unidades disponibles',
      color: 'color',
      talla: 'talla',
      modelo: 'modelo',
    }[atributo] || String(atributo)

  if (scope.length === 0) {
    return {
      base: `No hay prendas en el resultado para consultar su ${etiqueta}.`,
      dato: 'sin coincidencias',
    }
  }

  const unidades = sumarExistencias(scope)
  const modelos = [...new Set(scope.map((producto) => producto.modelo))]
  const colores = [...new Set(scope.map((producto) => producto.color))]
  const tallas = [...new Set(scope.map((producto) => producto.talla))]

  if (atributo === 'precio') {
    const precios = [...new Set(scope.map((producto) => producto.precio))].sort((a, b) => a - b)
    if (precios.length === 1) {
      const precio = precios[0]
      if (scope.length === 1) {
        return {
          base: `${etiquetaProducto(scope[0])} tiene un precio de ${formatearBs(precio)}.`,
          dato: `Precio: ${formatearBs(precio)}.`,
        }
      }
      return {
        base: `El precio es ${formatearBs(precio)} para ${plural(scope.length, 'producto', 'productos')} coincidentes: ${modelos.join(', ')} (colores: ${colores.join(', ')}; tallas: ${tallas.join(', ')}).`,
        dato: `Precio: ${formatearBs(precio)} para ${scope.length} productos.`,
      }
    }
    const lineas = scope.map(
      (producto) => `- ${etiquetaProducto(producto)}: ${formatearBs(producto.precio)}`,
    )
    return {
      base: `Los precios de las prendas coincidentes (${scope.length}) son:\n${lineas.join('\n')}`,
      dato: `Precios entre ${formatearBs(precios[0])} y ${formatearBs(precios[precios.length - 1])} (${scope.length} productos).`,
    }
  }

  if (atributo === 'unidades') {
    if (scope.length === 1) {
      return {
        base: `${etiquetaProducto(scope[0])} tiene ${plural(scope[0].existencia, 'unidad', 'unidades')} en existencia.`,
        dato: `Unidades: ${scope[0].existencia}.`,
      }
    }
    return {
      base: `Hay ${plural(unidades, 'unidad', 'unidades')} en existencia en ${plural(scope.length, 'producto', 'productos')} coincidentes.`,
      dato: `Unidades: ${unidades} en total, en ${scope.length} productos.`,
    }
  }

  if (atributo === 'color') {
    if (colores.length === 1) {
      return {
        base:
          scope.length === 1
            ? `${etiquetaProducto(scope[0])} es de color ${colores[0]}.`
            : `Las prendas coincidentes son de color ${colores[0]}.`,
        dato: `Color: ${colores[0]}.`,
      }
    }
    const grupos = agruparProductos(scope, 'color').map(
      (grupo) =>
        `${grupo.valor} (${plural(grupo.cantidad, 'producto', 'productos')}, ${plural(grupo.unidades, 'unidad', 'unidades')})`,
    )
    return {
      base: `Los colores de las prendas coincidentes son: ${grupos.join('; ')}.`,
      dato: `Colores: ${grupos.join('; ')}.`,
    }
  }

  if (atributo === 'talla') {
    if (tallas.length === 1) {
      return {
        base:
          scope.length === 1
            ? `${etiquetaProducto(scope[0])} es de talla ${tallas[0]}.`
            : `Las prendas coincidentes son de talla ${tallas[0]}.`,
        dato: `Talla: ${tallas[0]}.`,
      }
    }
    const grupos = agruparProductos(scope, 'talla').map(
      (grupo) =>
        `${grupo.valor} (${plural(grupo.cantidad, 'producto', 'productos')}, ${plural(grupo.unidades, 'unidad', 'unidades')})`,
    )
    return {
      base: `Las tallas de las prendas coincidentes son: ${grupos.join('; ')}.`,
      dato: `Tallas: ${grupos.join('; ')}.`,
    }
  }

  if (atributo === 'modelo') {
    if (modelos.length === 1) {
      return {
        base: `El modelo es ${modelos[0]}.`,
        dato: `Modelo: ${modelos[0]}.`,
      }
    }
    const grupos = agruparProductos(scope, 'modelo').map(
      (grupo) =>
        `${grupo.valor} (${plural(grupo.cantidad, 'producto', 'productos')}, ${plural(grupo.unidades, 'unidad', 'unidades')})`,
    )
    return {
      base: `Los modelos de las prendas coincidentes son: ${grupos.join('; ')}.`,
      dato: `Modelos: ${grupos.join('; ')}.`,
    }
  }

  return { base: 'No tengo ese dato disponible.', dato: 'sin dato' }
}

function crearContextoPlanes(ctx) {
  const {
    productos,
    resumen,
    resumenBase,
    datos,
    sugerenciasGlobales,
    umbral,
    objetivo,
  } = ctx

  const lineaResumen = `Inventario: ${resumen.totalProductos} productos, ${resumen.totalPrendas} prendas, valor ${formatearBs(resumen.valorInventario)}. Prendas con ${resumen.umbral} o menos unidades: ${resumen.prendasPocas}. Agotadas: ${resumen.prendasAgotadas}. Reposición sugerida: ${resumen.totalUnidadesSugeridas} unidades en total (hasta ${resumen.objetivo} por prenda), costo ${formatearBs(resumen.costoEstimado)}.`

  return {
    productos,
    resumen,
    resumenBase,
    datos,
    sugerenciasGlobales,
    umbral,
    objetivo,
    lineaResumen,
  }
}

export function planificarChat(mensaje, historial = []) {
  const productos = listarProductos()
  const resumenBase = resumenInventario(productos)
  const datos = calcularSugerencias(UMBRAL_DEFECTO, OBJETIVO_DEFECTO)
  const agotados = productos.filter((producto) => producto.existencia === 0)
  const pocas = productos.filter((producto) => producto.existencia <= datos.umbral)
  const resumen = {
    ...resumenBase,
    umbral: datos.umbral,
    objetivo: datos.objetivo,
    totalSugerencias: datos.totalProductos,
    totalUnidadesSugeridas: datos.totalUnidades,
    costoEstimado: datos.costoEstimado,
    prendasPocas: pocas.length,
    prendasAgotadas: agotados.length,
  }
  const entorno = crearContextoPlanes({
    productos,
    resumen,
    resumenBase,
    datos,
    sugerenciasGlobales: datos.sugerencias,
    umbral: datos.umbral,
    objetivo: datos.objetivo,
  })

  let contexto = null
  const historialOrdenado = Array.isArray(historial) ? historial : []
  for (const item of historialOrdenado) {
    if (item?.role !== 'user') continue
    const texto = String(item.content ?? '').trim()
    if (!texto) continue
    const intentHistorial = interpretarMensaje(texto, productos)
    const resultadoHistorial = construirPlanConsulta(intentHistorial, contexto, entorno)
    if (resultadoHistorial.contextoNuevo) contexto = resultadoHistorial.contextoNuevo
  }

  const intent = interpretarMensaje(mensaje, productos)
  const resultado = construirPlanConsulta(intent, contexto, entorno)
  return {
    ...resultado.plan,
    resumen,
    resumenPublico: resumenPublico(resumen),
    datos,
    productos,
  }
}

function construirPlanConsulta(intent, contexto, entorno) {
  const {
    productos,
    resumen,
    resumenBase,
    datos,
    sugerenciasGlobales,
    umbral,
    objetivo,
    lineaResumen,
  } = entorno

  const numerosConsulta = numerosDeFiltros(intent.filtros)
  const coloresConsulta = [...(intent.filtros.colores || [])]
  const tallasConsulta = [...(intent.filtros.tallas || [])]

  const construir = (campos = {}) => {
    const plan = {
      contexto: '',
      contextoChat: '',
      baseRespuesta: '',
      respaldo: '',
      focoProductos: [],
      focoSugerencias: [],
      detalle: null,
      esLista: false,
      tipoFoco: 'consulta',
      sinCifras: false,
      controlContenido: null,
      extraNumeros: [],
      numerosPermitidosExtra: [],
      entidadesPermitidasExtra: { colores: [], tallas: [], modelos: [] },
      ...campos,
    }
    if (!campos.respaldo) plan.respaldo = plan.baseRespuesta
    const coloresEfectivos = [
      ...(filtrosEfectivos?.colores || []),
      ...(intent.filtros.colores || []),
    ]
    const tallasEfectivas = [
      ...(filtrosEfectivos?.tallas || []),
      ...(intent.filtros.tallas || []),
    ]
    const terminosModelo = [
      ...(filtrosEfectivos?.modelTerms || []),
      ...(intent.filtros.modelTerms || []),
    ]
    const modelosFiltro = productos
      .filter((producto) => {
        const textoModelo = normalizarEspacios(producto.modelo)
        return terminosModelo.some((termino) => textoModelo.includes(normalizarEspacios(termino)))
      })
      .map((producto) => producto.modelo)
    const numerosFiltrosEfectivos = numerosDeFiltros(filtrosEfectivos)
    plan.numerosPermitidosExtra = [
      ...new Set(
        [...numerosConsulta, ...numerosFiltrosEfectivos, ...(campos.numerosPermitidosExtra || [])]
          .map(Number)
          .filter(Number.isFinite),
      ),
    ]
    plan.entidadesPermitidasExtra = {
      colores: [...new Set([...coloresEfectivos, ...(campos.entidadesPermitidasExtra?.colores || [])])],
      tallas: [...new Set([...tallasEfectivas, ...(campos.entidadesPermitidasExtra?.tallas || [])])],
      modelos: [...new Set([...modelosFiltro, ...(campos.entidadesPermitidasExtra?.modelos || [])])],
    }
    return plan
  }

  const terminar = (plan, contextoNuevo) => ({ plan, contextoNuevo })
  const sinCambioContexto = () => contexto || null

  const estadoFiltros = (filtros, scope, ultimoTipo, meta = {}) =>
    nuevoEstado({ tipo: 'filtros', filtros, scope, ultimoTipo, ...meta })
  const estadoResultado = (filtros, scope, ultimoTipo, meta = {}) =>
    nuevoEstado({ tipo: 'resultado', filtros, scope, ultimoTipo, ...meta })

  const esSeguimiento = intent.sigueConversacion && !intent.esConsultaNuevaCompleta
  const tieneFiltrosEntrada = tieneAlgunFiltro(intent.filtros)

  let modo = 'nuevo'
  let filtrosEfectivos = clonarFiltros(intent.filtros)
  let scopeBase = null
  let tipoEstadoSugerido = 'filtros'
  let atributoSeguimiento = null
  let sinContextoParaSeguimiento = false

  if (esSeguimiento) {
    if (!contexto) {
      sinContextoParaSeguimiento = true
      if (intent.kind === 'aclaracion' && intent.consultaAtributo) {
        modo = 'aclaracion_sin_contexto'
      } else {
        modo = 'nuevo_sin_contexto'
        filtrosEfectivos = clonarFiltros(intent.filtros)
        scopeBase = aplicarFiltros(productos, filtrosEfectivos)
      }
    } else {
      const extensionSimple =
        ['filtro', 'conteo', 'aclaracion', 'modelos'].includes(intent.kind) &&
        intent.filtros.modelTerms.length === 0 &&
        !intent.filtros.precio &&
        !intent.filtros.existencia &&
        !intent.filtros.agotado &&
        (intent.filtros.colores.length > 0 || intent.filtros.tallas.length > 0)

      if (extensionSimple) {
        modo = 'extension'
        tipoEstadoSugerido = contexto.tipo
        if (contexto.tipo === 'filtros') {
          filtrosEfectivos = clonarFiltros(contexto.filtros)
          if (intent.filtros.colores.length) {
            filtrosEfectivos.colores = [...intent.filtros.colores]
          }
          if (intent.filtros.tallas.length) {
            filtrosEfectivos.tallas = [...intent.filtros.tallas]
          }
          scopeBase = aplicarFiltros(productos, filtrosEfectivos)
        } else {
          filtrosEfectivos = clonarFiltros(contexto.filtros || filtrosVacios())
          if (intent.filtros.colores.length) {
            filtrosEfectivos.colores = [...intent.filtros.colores]
          }
          if (intent.filtros.tallas.length) {
            filtrosEfectivos.tallas = [...intent.filtros.tallas]
          }
          const previos = productosDeEstado(productos, contexto)
          scopeBase = aplicarFiltros(previos, {
            ...filtrosVacios(),
            colores: intent.filtros.colores,
            tallas: intent.filtros.tallas,
          })
        }
      } else if (intent.kind === 'superlativo') {
        modo = 'superlativo_seguimiento'
        tipoEstadoSugerido = 'resultado'
        filtrosEfectivos = clonarFiltros(contexto.filtros || filtrosVacios())
        if (contexto.ultimoTipo === 'superlativo') {
          scopeBase = tieneAlgunFiltro(filtrosEfectivos)
            ? aplicarFiltros(productos, filtrosEfectivos)
            : productos.slice()
        } else {
          scopeBase = productosDeEstado(productos, contexto)
        }
      } else if (
        intent.kind === 'aclaracion' &&
        intent.consultaAtributo &&
        intent.filtros.modelTerms.length === 0 &&
        !intent.filtros.colores.length &&
        !intent.filtros.tallas.length &&
        !intent.filtros.precio &&
        !intent.filtros.existencia &&
        !intent.filtros.agotado
      ) {
        modo = 'atributo_seguimiento'
        tipoEstadoSugerido = contexto.tipo
        atributoSeguimiento = intent.consultaAtributo
        filtrosEfectivos = clonarFiltros(contexto.filtros || filtrosVacios())
        scopeBase = productosDeEstado(productos, contexto)
      } else if (intent.kind === 'modelos') {
        modo = 'modelos_seguimiento'
        tipoEstadoSugerido = 'resultado'
        filtrosEfectivos = clonarFiltros(contexto.filtros || filtrosVacios())
        const previos = productosDeEstado(productos, contexto)
        scopeBase = aplicarFiltros(previos, {
          ...filtrosVacios(),
          colores: intent.filtros.colores,
          tallas: intent.filtros.tallas,
        })
      } else if (intent.kind === 'aclaracion' && intent.filtros.modelTerms.length > 0) {
        modo = 'nuevo'
        tipoEstadoSugerido = 'filtros'
        filtrosEfectivos = clonarFiltros(intent.filtros)
        scopeBase = aplicarFiltros(productos, filtrosEfectivos)
      } else {
        modo = 'seguimiento_generico'
        tipoEstadoSugerido = contexto.tipo
        filtrosEfectivos = clonarFiltros(contexto.filtros || filtrosVacios())
        scopeBase = productosDeEstado(productos, contexto)
      }
    }
  }

  if (!scopeBase) {
    scopeBase = aplicarFiltros(productos, filtrosEfectivos)
  }

  // Si el seguimiento solo cambia color/talla, conserva el tipo de pregunta
  // anterior (por ejemplo: «¿Cuántas prendas tengo en talla S?» → «¿Y en talla M?»).
  if (modo === 'extension' && contexto && intent.kind === 'filtro') {
    if (contexto.ultimoTipo === 'conteo' && contexto.medida) {
      intent.kind = 'conteo'
      intent.medida = contexto.medida
    } else if (contexto.ultimoTipo === 'modelos') {
      intent.kind = 'modelos'
    } else if (contexto.ultimoTipo === 'superlativo' && contexto.campoSuperlativo) {
      intent.kind = 'superlativo'
      intent.campoSuperlativo = contexto.campoSuperlativo
      intent.ordenSuperlativo = contexto.ordenSuperlativo
      intent.medida = contexto.medida || 'precio'
    } else if (contexto.ultimoTipo === 'pocas') {
      intent.kind = 'pocas'
      intent.medida = null
    } else if (contexto.ultimoTipo === 'agotadas') {
      intent.kind = 'agotadas'
      intent.medida = null
    }
  }

  const desc = descripcionFiltros(filtrosEfectivos)
  const tieneFiltroReal = tieneAlgunFiltro(filtrosEfectivos)

  // --- Saludos, agradecimientos y temas ajenos al inventario ---
  if (intent.kind === 'saludo') {
    const base =
      '¡Hola! Puedo ayudarte a consultar existencias, precios, tallas, colores, productos agotados y reposición del inventario. ¿Qué quieres saber?'
    return terminar(
      construir({
        contextoChat: 'Tipo de mensaje: saludo.',
        baseRespuesta: base,
        respaldo: base,
        tipoFoco: 'saludo',
        sinCifras: true,
      }),
      sinCambioContexto(),
    )
  }

  if (intent.kind === 'agradecimiento') {
    const base = 'Con gusto. ¿Hay algo más que quieras consultar del inventario?'
    return terminar(
      construir({
        contextoChat: 'Tipo de mensaje: agradecimiento.',
        baseRespuesta: base,
        respaldo: base,
        tipoFoco: 'agradecimiento',
        sinCifras: true,
      }),
      sinCambioContexto(),
    )
  }

  if (intent.kind === 'fuera_tema') {
    const base =
      'Solo puedo ayudarte con el inventario de ropa: prendas, tallas, colores, precios y existencias.'
    return terminar(
      construir({
        contextoChat: 'Tipo de mensaje: consulta fuera del inventario de ropa (sin datos de inventario).',
        baseRespuesta: base,
        respaldo: base,
        tipoFoco: 'fuera_tema',
        sinCifras: true,
      }),
      sinCambioContexto(),
    )
  }

  // --- Resumen general del inventario ---
  if (intent.kind === 'resumen') {
    const preguntaValor =
      /\b(?:cuanto\s+vale|valor\s+total|valor\s+del\s+inventario|valorado|cuanto\s+cuesta\s+el\s+inventario)\b/.test(
        intent.textoOriginal,
      )
    if (preguntaValor) {
      const base = `El valor total del inventario es ${formatearBs(resumen.valorInventario)}, con ${plural(resumen.totalPrendas, 'prenda', 'prendas')} en ${plural(resumen.totalProductos, 'producto', 'productos')}.`
      return terminar(
        construir({
          contextoChat: base,
          baseRespuesta: base,
          respaldo: base,
          tipoFoco: 'resumen',
        }),
        estadoResultado(filtrosVacios(), productos, 'resumen'),
      )
    }
    const base = `El inventario tiene ${plural(resumen.totalProductos, 'producto registrado', 'productos registrados')} y ${plural(resumen.totalPrendas, 'prenda en total', 'prendas en total')}, con un valor de ${formatearBs(resumen.valorInventario)}. Hay ${plural(resumen.prendasPocas, 'prenda', 'prendas')} con ${resumen.umbral} o menos unidades (reponer hasta ${resumen.objetivo} unidades costaría ${formatearBs(resumen.costoEstimado)}) y ${plural(resumen.prendasAgotadas, 'prenda agotada', 'prendas agotadas')}.`
    return terminar(
      construir({
        contextoChat: `Inventario: ${resumen.totalProductos} productos, ${resumen.totalPrendas} prendas, valor ${formatearBs(resumen.valorInventario)}. Prendas con pocas existencias (${resumen.umbral} o menos unidades, no agotadas): ${resumen.prendasPocas}. Prendas agotadas: ${resumen.prendasAgotadas}. Reposición sugerida: ${resumen.totalUnidadesSugeridas} unidades en total (hasta ${resumen.objetivo} por prenda), costo ${formatearBs(resumen.costoEstimado)}.\nResponde con un resumen breve usando esos datos; no agregues cifras nuevas.`,
        baseRespuesta: base,
        respaldo: base,
        tipoFoco: 'resumen',
      }),
      estadoResultado(filtrosVacios(), productos, 'resumen'),
    )
  }

  const noHayCoincidencias = () =>
    tieneFiltroReal
      ? `No hay productos que coincidan con ${desc}.`
      : 'No hay productos registrados que cumplan esa condición.'
  const descripcionSinAgotado = () =>
    descripcionFiltros({ ...filtrosEfectivos, agotado: false })

  // --- Prendas agotadas ---
  if (intent.kind === 'agotadas') {
    const scope = scopeBase.filter((producto) => producto.existencia === 0)
    const conFiltroAdicional = tieneFiltroAdemasAgotado(filtrosEfectivos)
    const base =
      scope.length > 0
        ? baseProductos(scope, {
            con: `Estas son las ${plural(scope.length, 'prenda agotada', 'prendas agotadas')}:`,
            vacio: '',
          })
        : conFiltroAdicional
          ? `No hay prendas agotadas que coincidan con ${descripcionSinAgotado()}.`
          : 'No hay prendas agotadas en este momento.'
    return terminar(
      construir({
        contextoChat: base,
        baseRespuesta: base,
        respaldo: base,
        focoProductos: scope,
        detalle: detalleProductos(scope),
        esLista: scope.length > 0,
        tipoFoco: 'agotadas',
        extraNumeros: [scope.length, 0],
      }),
      estadoFiltros(filtrosEfectivos, scope, 'agotadas'),
    )
  }

  // --- Reposición de prendas agotadas ---
  if (intent.kind === 'agotadas_reposicion') {
    const agotadas = scopeBase.filter((producto) => producto.existencia === 0)
    const sugerencias = sugerenciasFiltradas(agotadas, umbral, objetivo)
    const totalUnidades = sugerencias.reduce((total, item) => total + item.cantidadSugerida, 0)
    const costo = redondear2(
      sugerencias.reduce((total, item) => total + item.costoEstimado, 0),
    )
    const vacio = tieneFiltroAdemasAgotado(filtrosEfectivos)
      ? `No hay prendas agotadas que coincidan con ${descripcionSinAgotado()}; no necesitas dinero para reponerlas (costo ${formatearBs(0)}).`
      : `No hay prendas agotadas en este momento; no necesitas dinero para reponerlas (costo ${formatearBs(0)}).`
    const base = baseSugerencias(sugerencias, {
      con: `Para reponer las prendas agotadas hasta ${objetivo} unidades por prenda:`,
      vacio,
    })
    const contextoChat = resumenReposicionChat(sugerencias, {
      con: `Para reponer las prendas agotadas hasta ${objetivo} unidades por prenda:`,
      vacio,
    })
    return terminar(
      construir({
        contextoChat,
        baseRespuesta: base,
        respaldo: base,
        focoSugerencias: sugerencias,
        detalle: detalleReposicion(sugerencias, umbral, objetivo),
        esLista: sugerencias.length > 0,
        tipoFoco: 'reposicion',
        extraNumeros: [agotadas.length, totalUnidades, costo],
      }),
      estadoFiltros(filtrosEfectivos, agotadas, 'agotadas_reposicion'),
    )
  }

  // --- Reposición sugerida (prendas con pocas existencias o filtro) ---
  if (intent.kind === 'reposicion') {
    const sugerencias = sugerenciasFiltradas(scopeBase, umbral, objetivo)
    const con = tieneFiltroReal
      ? `Para reponer las prendas que coinciden con ${desc} hasta ${objetivo} unidades por prenda:`
      : `Para reponer las prendas con ${umbral} o menos unidades hasta ${objetivo} unidades por prenda:`
    const vacio = tieneFiltroReal
      ? `No hay prendas por reponer que coincidan con ${desc}.`
      : 'No hay prendas por reponer en este momento.'
    const base = baseSugerencias(sugerencias, { con, vacio })
    const totalUnidades = sugerencias.reduce((total, item) => total + item.cantidadSugerida, 0)
    const costo = redondear2(
      sugerencias.reduce((total, item) => total + item.costoEstimado, 0),
    )
    return terminar(
      construir({
        contextoChat: resumenReposicionChat(sugerencias, { con, vacio }),
        baseRespuesta: base,
        respaldo: base,
        focoSugerencias: sugerencias,
        detalle: detalleReposicion(sugerencias, umbral, objetivo),
        esLista: sugerencias.length > 0,
        tipoFoco: 'reposicion',
        extraNumeros: [sugerencias.length, totalUnidades, costo],
      }),
      estadoFiltros(filtrosEfectivos, scopeBase, 'reposicion'),
    )
  }

  // --- Prendas con pocas existencias ---
  if (intent.kind === 'pocas') {
    const pocasFoco = scopeBase.filter((producto) => producto.existencia <= umbral)
    const totalUnidades = sumarExistencias(pocasFoco)
    const condicion = tieneFiltroReal
      ? ` que ${pocasFoco.length === 1 ? 'coincide' : 'coinciden'} con ${desc}`
      : ''
    const con = `Hay ${plural(pocasFoco.length, 'prenda', 'prendas')} con ${umbral} o menos unidades${condicion}:`
    const vacio = tieneFiltroReal
      ? `No hay prendas con ${umbral} o menos unidades que coincidan con ${desc}.`
      : `No hay prendas con ${umbral} o menos unidades en este momento.`
    const base = pocasFoco.length
      ? `${baseProductos(pocasFoco, { con, vacio })}\nEn total suman ${plural(totalUnidades, 'unidad', 'unidades')}.`
      : vacio
    return terminar(
      construir({
        contextoChat: base,
        baseRespuesta: base,
        respaldo: base,
        focoProductos: pocasFoco,
        detalle: detalleProductos(pocasFoco),
        esLista: pocasFoco.length > 0,
        tipoFoco: 'pocas',
        extraNumeros: [pocasFoco.length, totalUnidades],
      }),
      estadoFiltros(filtrosEfectivos, pocasFoco, 'pocas'),
    )
  }

  // --- Modelos disponibles según filtros ---
  if (intent.kind === 'modelos') {
    const pideDisponibles = /\bdisponibles?\b/.test(intent.textoOriginal) && !intent.filtros.agotado
    const scope = pideDisponibles
      ? scopeBase.filter((producto) => producto.existencia > 0)
      : scopeBase
    const grupos = agruparProductos(scope, 'modelo')
    const totalUnidades = sumarExistencias(scope)
    let base
    if (grupos.length === 0) {
      base = tieneFiltroReal
        ? `No hay modelos disponibles que coincidan con ${desc}.`
        : 'No hay modelos disponibles en este momento.'
    } else {
      const listado = grupos
        .map(
          (grupo) =>
            `${grupo.valor} (${plural(grupo.cantidad, 'producto', 'productos')}, ${plural(grupo.unidades, 'unidad', 'unidades')})`,
        )
        .join('; ')
      base = `Hay ${plural(grupos.length, 'modelo', 'modelos')}${tieneFiltroReal ? ` que ${grupos.length === 1 ? 'coincide' : 'coinciden'} con ${desc}` : ' registrados'}: ${listado}.`
      if (tieneFiltroReal) {
        base += ` En total son ${plural(scope.length, 'producto', 'productos')} y ${plural(totalUnidades, 'unidad', 'unidades')}.`
      }
    }
    return terminar(
      construir({
        contextoChat: base,
        baseRespuesta: base,
        respaldo: base,
        focoProductos: scope,
        detalle: detalleProductos(scope),
        esLista: grupos.length > 0,
        tipoFoco: 'modelos',
        extraNumeros: [
          grupos.length,
          scope.length,
          totalUnidades,
          ...grupos.flatMap((grupo) => [grupo.cantidad, grupo.unidades]),
        ],
      }),
      estadoFiltros(filtrosEfectivos, scope, 'modelos', { medida: 'modelos' }),
    )
  }

  // --- Agregados o distribución por color, talla o modelo ---
  if (intent.kind === 'agregado') {
    const campo = ['color', 'talla', 'modelo'].includes(intent.groupBy)
      ? intent.groupBy
      : 'color'
    const scope = scopeBase
    const grupos = agruparProductos(scope, campo)
    const medida = intent.medida === 'productos' ? 'productos' : 'unidades'
    const valorDe = (grupo) => (medida === 'productos' ? grupo.cantidad : grupo.unidades)
    const orden = intent.ordenAgregado === 'min' || intent.ordenAgregado === 'max'
      ? intent.ordenAgregado
      : null
    const nombres = {
      color: { singular: 'color', plural: 'colores', articulo: 'El color' },
      talla: { singular: 'talla', plural: 'tallas', articulo: 'La talla' },
      modelo: { singular: 'modelo', plural: 'modelos', articulo: 'El modelo' },
    }[campo]
    const medidaTexto = medida === 'productos' ? 'productos' : 'unidades'

    let base
    let extra = [grupos.length, scope.length, sumarExistencias(scope)]
    let controlContenido = null
    if (grupos.length === 0) {
      base = noHayCoincidencias()
    } else {
      const detalleGrupo = (grupo) =>
        `${grupo.valor} (${plural(grupo.cantidad, 'producto', 'productos')}, ${plural(grupo.unidades, 'unidad', 'unidades')})`
      const ordenados = grupos
        .slice()
        .sort((a, b) =>
          valorDe(b) - valorDe(a) ||
          b.unidades - a.unidades ||
          a.valor.localeCompare(b.valor, 'es'),
        )
      if (orden) {
        const valores = grupos.map(valorDe)
        const extremo = orden === 'min' ? Math.min(...valores) : Math.max(...valores)
        const ganadores = grupos.filter((grupo) => valorDe(grupo) === extremo)
        const comparativo = orden === 'max' ? 'más' : 'menos'
        if (ganadores.length === 1) {
          const grupo = ganadores[0]
          base = `${nombres.articulo} con ${comparativo} ${medidaTexto} es ${grupo.valor}: ${plural(grupo.cantidad, 'producto', 'productos')}, ${plural(grupo.unidades, 'unidad', 'unidades')}.`
        } else {
          const valorTexto =
            medida === 'productos'
              ? plural(extremo, 'producto', 'productos')
              : plural(extremo, 'unidad', 'unidades')
          base = `Hay ${plural(ganadores.length, nombres.singular, nombres.plural)} con ${orden === 'max' ? 'la mayor' : 'la menor'} cantidad (${valorTexto}): ${ganadores.map(detalleGrupo).join('; ')}.`
        }
        base += `\nDistribución por ${nombres.singular}: ${ordenados
          .map(
            (grupo) =>
              `${grupo.valor} (${plural(grupo.cantidad, 'producto', 'productos')}, ${plural(grupo.unidades, 'unidad', 'unidades')})`,
          )
          .join('; ')}.`
        extra.push(extremo, ganadores.length)
        controlContenido = {
          agregadoTop: {
            campo,
            medida,
            grupos: grupos.map((grupo) => ({
              valor: grupo.valor,
              cantidad: grupo.cantidad,
              unidades: grupo.unidades,
            })),
            ganadores: ganadores.map((grupo) => grupo.valor),
            totalProductos: scope.length,
            totalUnidades: sumarExistencias(scope),
          },
          valoresObligatorios: [extremo],
        }
      } else {
        base = `Distribución por ${nombres.singular} (${plural(scope.length, 'producto', 'productos')}, ${plural(sumarExistencias(scope), 'unidad', 'unidades')}):\n${lineasGrupos(ordenados)}.`
        controlContenido = {
          opcionesObligatorias: grupos.map((grupo) => grupo.valor),
          tipoOpcion: campo,
          valoresObligatorios: [
            ...new Set(grupos.map((grupo) => Number(medida === 'productos' ? grupo.cantidad : grupo.unidades))),
          ],
        }
      }
      extra = [
        ...extra,
        ...grupos.flatMap((grupo) => [grupo.cantidad, grupo.unidades]),
      ]
    }
    return terminar(
      construir({
        contextoChat: `${base}\nDato clave: la medida solicitada es ${medida === 'productos' ? 'en productos' : 'en unidades en existencia'}; no confundas cantidad de productos con unidades.`,
        baseRespuesta: base,
        respaldo: base,
        focoProductos: scope,
        detalle: null,
        esLista: false,
        tipoFoco: 'agregado',
        extraNumeros: extra,
        controlContenido,
      }),
      estadoResultado(filtrosEfectivos, scope, 'agregado'),
    )
  }

  // --- Superlativos: prenda más cara/barata o con más/menos unidades ---
  if (intent.kind === 'superlativo') {
    const scope = scopeBase
    const campo = intent.campoSuperlativo === 'existencia' ? 'existencia' : 'precio'
    const orden = intent.ordenSuperlativo === 'min' ? 'min' : 'max'
    if (scope.length === 0) {
      const base = noHayCoincidencias()
      return terminar(
        construir({
          contextoChat: base,
          baseRespuesta: base,
          respaldo: base,
          tipoFoco: 'superlativo',
        }),
        estadoFiltros(filtrosEfectivos, [], 'superlativo', {
          campoSuperlativo: campo,
          ordenSuperlativo: orden,
          medida: intent.medida,
        }),
      )
    }
    const { extremo, ganadores } = seleccionarExtremos(scope, campo, orden)
    const totalUnidades = sumarExistencias(ganadores)
    let base
    if (intent.medida === 'unidades') {
      if (ganadores.length === 1) {
        const producto = ganadores[0]
        const etiqueta =
          campo === 'precio'
            ? orden === 'max'
              ? 'La prenda más cara'
              : 'La prenda más barata'
            : orden === 'max'
              ? 'La prenda con más unidades'
              : 'La prenda con menos unidades'
        base = `${etiqueta} es ${etiquetaProducto(producto)}: tiene ${plural(producto.existencia, 'unidad', 'unidades')} en existencia y precio ${formatearBs(producto.precio)}.`
      } else {
        const etiqueta =
          campo === 'precio'
            ? orden === 'max'
              ? `Las prendas más caras (precio ${formatearBs(extremo)})`
              : `Las prendas más baratas (precio ${formatearBs(extremo)})`
            : orden === 'max'
              ? `Las prendas con más unidades (${plural(extremo, 'unidad', 'unidades')})`
              : `Las prendas con menos unidades (${plural(extremo, 'unidad', 'unidades')})`
        const detalle = ganadores
          .map(
            (producto) =>
              `${etiquetaProducto(producto)} con ${plural(producto.existencia, 'unidad', 'unidades')}`,
          )
          .join('; ')
        base = `${etiqueta} son ${plural(ganadores.length, 'prenda', 'prendas')}: ${detalle}.`
      }
    } else if (campo === 'precio') {
      const etiqueta = orden === 'max' ? 'más cara' : 'más barata'
      if (ganadores.length === 1) {
        const producto = ganadores[0]
        base = `La prenda ${etiqueta} es ${etiquetaProducto(producto)}: precio ${formatearBs(producto.precio)} y ${plural(producto.existencia, 'unidad', 'unidades')} en existencia.`
      } else {
        const modelos = listarModelosNombres(ganadores)
        const colores = [...new Set(ganadores.map((producto) => producto.color))]
        const tallas = [...new Set(ganadores.map((producto) => producto.talla))]
        const precioEtiqueta = orden === 'max' ? 'más alto' : 'más bajo'
        base = `Hay ${plural(ganadores.length, 'prenda', 'prendas')} con el precio ${precioEtiqueta} de ${formatearBs(extremo)}: ${modelos.join(', ')} (colores: ${colores.join(', ')}; tallas: ${tallas.join(', ')}).`
      }
    } else {
      const etiqueta = orden === 'max' ? 'con más unidades' : 'con menos unidades'
      if (ganadores.length === 1) {
        const producto = ganadores[0]
        base = `La prenda ${etiqueta} es ${etiquetaProducto(producto)}: ${plural(producto.existencia, 'unidad', 'unidades')} en existencia y precio ${formatearBs(producto.precio)}.`
      } else {
        base = `Hay ${plural(ganadores.length, 'prenda', 'prendas')} ${etiqueta} (${plural(extremo, 'unidad', 'unidades')} cada una): ${ganadores.map(etiquetaProducto).join('; ')}.`
      }
    }
    const unidadesPermitidas =
      intent.medida === 'unidades'
        ? [...new Set([extremo, totalUnidades])]
        : ganadores.length === 1
          ? [ganadores[0].existencia]
          : []
    return terminar(
      construir({
        contextoChat: base,
        baseRespuesta: base,
        respaldo: base,
        focoProductos: ganadores,
        detalle: detalleProductos(ganadores),
        esLista: ganadores.length > 1,
        tipoFoco: 'superlativo',
        extraNumeros: [extremo, ganadores.length, totalUnidades],
        controlContenido: { unidadesPermitidas },
      }),
      estadoFiltros(filtrosEfectivos, ganadores, 'superlativo', {
        campoSuperlativo: campo,
        ordenSuperlativo: orden,
        medida: intent.medida,
      }),
    )
  }

  // --- Conteos: unidades, productos o modelos ---
  if (intent.kind === 'conteo') {
    const scope = scopeBase
    const unidades = sumarExistencias(scope)
    const modelos = listarModelosNombres(scope)
    let base
    if (scope.length === 0) {
      base = noHayCoincidencias()
    } else if (intent.medida === 'modelos') {
      base = `Hay ${plural(modelos.length, 'modelo', 'modelos')}${tieneFiltroReal ? ` que coinciden con ${desc}` : ' registrados'}: ${modelos.join(', ')}.`
      base += ` En total son ${plural(scope.length, 'producto', 'productos')} y ${plural(unidades, 'unidad', 'unidades')}.`
    } else if (intent.medida === 'productos') {
      base = tieneFiltroReal
        ? `Hay ${plural(scope.length, 'producto', 'productos')} que ${scope.length === 1 ? 'coincide' : 'coinciden'} con ${desc}.`
        : `El inventario tiene ${plural(scope.length, 'producto registrado', 'productos registrados')}.`
      base += ` Suman ${plural(unidades, 'unidad', 'unidades')} en existencia.`
    } else if (scope.length === 1) {
      base = `Hay ${plural(unidades, 'unidad', 'unidades')} en existencia de ${etiquetaProducto(scope[0])}.`
    } else if (tieneFiltroReal) {
      base = `Hay ${plural(unidades, 'unidad', 'unidades')} en existencia en ${plural(scope.length, 'producto', 'productos')} que coinciden con ${desc}.`
    } else {
      base = `El inventario tiene ${plural(unidades, 'unidad', 'unidades')} en existencia en ${plural(scope.length, 'producto', 'productos')}.`
    }
    const conDetalle = tieneFiltroReal && scope.length > 0
    const aclaracionConteo =
      scope.length === 0
        ? ''
        : intent.medida === 'productos'
          ? `Dato clave: el total de productos es ${scope.length}; las unidades en existencia suman ${unidades}. No multipliques ni sumes.`
          : intent.medida === 'modelos'
            ? `Dato clave: hay ${modelos.length} modelos y ${scope.length} productos. No multipliques ni sumes.`
            : `Dato clave: el total de unidades en existencia es ${unidades}; la cantidad de productos es ${scope.length}. No multipliques las unidades por los productos.`
    return terminar(
      construir({
        contextoChat: [base, aclaracionConteo].filter(Boolean).join('\n'),
        baseRespuesta: base,
        respaldo: base,
        focoProductos: scope,
        detalle: conDetalle ? detalleProductos(scope) : null,
        esLista: false,
        tipoFoco: 'conteo',
        extraNumeros: [scope.length, unidades, modelos.length],
      }),
      estadoFiltros(filtrosEfectivos, scope, 'conteo', { medida: intent.medida }),
    )
  }

  // --- Filtros, listados y preguntas de atributo con filtros ---
  if (intent.kind === 'filtro') {
    const scope = scopeBase
    const unidades = sumarExistencias(scope)
    let base
    if (scope.length === 0) {
      base = noHayCoincidencias()
    } else {
      const con = tieneFiltroReal
        ? `Encontré ${plural(scope.length, 'producto', 'productos')} que ${scope.length === 1 ? 'coincide' : 'coinciden'} con ${desc}:`
        : `El inventario tiene ${plural(scope.length, 'producto', 'productos')}:`
      const lineas = scope
        .slice(0, 60)
        .map(
          (producto) =>
            `- ${producto.modelo} (${producto.color}, talla ${producto.talla}): ${plural(producto.existencia, 'unidad', 'unidades')} en existencia, precio ${formatearBs(producto.precio)}.`,
        )
      base = [con, ...lineas].join('\n')
      if (scope.length > 60) {
        base += `\n... y ${plural(scope.length - 60, 'producto más', 'productos más')}.`
      }
      base += `\nEn total suman ${plural(unidades, 'unidad', 'unidades')}.`
    }
    const contextoChat = [
      tieneFiltroReal
        ? `Filtro aplicado: ${desc}.`
        : 'Inventario completo (resumen de productos).',
      scope.length === 0
        ? base
        : scope.length <= 5
          ? `${base}\nNombra todas las prendas que coinciden: ${scope
              .map((producto) => `${producto.modelo} (${producto.color}, talla ${producto.talla})`)
              .join('; ')}.`
          : 'La lista es larga: no enumeres las prendas; responde solo con los totales.',
      scope.length > 5
        ? `Totales: ${plural(scope.length, 'producto', 'productos')}, ${plural(unidades, 'unidad', 'unidades')} en existencia.`
        : '',
    ]
      .filter(Boolean)
      .join('\n')
    return terminar(
      construir({
        contextoChat,
        baseRespuesta: base,
        respaldo: base,
        focoProductos: scope,
        detalle: detalleProductos(scope),
        esLista: true,
        tipoFoco: 'productos',
        extraNumeros:
          scope.length > 60 ? [scope.length, scope.length - 60, unidades] : [scope.length, unidades],
        controlContenido:
          scope.length > 0 && scope.length <= 5
            ? { modelosObligatorios: [...new Set(scope.map((producto) => producto.modelo))] }
            : null,
      }),
      estadoFiltros(filtrosEfectivos, scope, 'filtro'),
    )
  }

  // --- Preguntas de atributos y aclaraciones ---
  if (intent.kind === 'aclaracion' || intent.kind === 'indefinido') {
    const atributo =
      atributoSeguimiento ||
      intent.consultaAtributo ||
      (intent.medida === 'unidades'
        ? 'unidades'
        : intent.medida === 'precio'
          ? 'precio'
          : intent.medida === 'color'
            ? 'color'
            : intent.medida === 'talla'
              ? 'talla'
              : null)
    const enSeguimiento = esSeguimiento || modo === 'atributo_seguimiento'
    const necesitaAclarar =
      !atributo ||
      (intent.kind === 'aclaracion' && (modo === 'aclaracion_sin_contexto' || (enSeguimiento && !contexto)))
    if (necesitaAclarar) {
      const etiquetaAtributo =
        {
          precio: 'el precio',
          unidades: 'las unidades disponibles',
          color: 'el color',
          talla: 'la talla',
          modelo: 'el modelo',
        }[atributo] || 'ese dato'
      const base =
        intent.medida === 'comparacion'
          ? '¿Ese número se refiere a un precio en Bs o a unidades en existencia? Indícalo para poder consultar.'
          : `¿De qué prenda quieres consultar ${etiquetaAtributo}? Indica el modelo, color o talla.`
      return terminar(
        construir({
          contextoChat: base,
          baseRespuesta: base,
          respaldo: base,
          tipoFoco: 'aclaracion',
          sinCifras: true,
        }),
        sinCambioContexto(),
      )
    }
    const scope = scopeBase
    const resultadoAtributo = resumenAtributo(atributo, scope)
    const base = resultadoAtributo.base
    let contextoChat = [`Dato calculado: ${base}`, resultadoAtributo.dato]
      .filter(Boolean)
      .join('\n')
    let controlContenido = null
    if (['talla', 'color', 'modelo'].includes(atributo)) {
      const opciones = [
        ...new Set(scope.map((producto) => String(producto[atributo] ?? '').trim()).filter(Boolean)),
      ]
      controlContenido = { opcionesObligatorias: opciones, tipoOpcion: atributo }
      const etiquetaOpciones = { talla: 'tallas', color: 'colores', modelo: 'modelos' }[atributo]
      if (opciones.length > 0) {
        contextoChat += `\nDebes nombrar todas estas ${etiquetaOpciones}: ${opciones.join(', ')}.`
      }
    } else if (atributo === 'precio') {
      controlContenido = {
        valoresObligatorios: [...new Set(scope.map((producto) => Number(producto.precio)))],
      }
    } else if (atributo === 'unidades') {
      controlContenido = { valoresObligatorios: [sumarExistencias(scope)] }
    }
    const nuevoContexto = enSeguimiento
      ? sinCambioContexto()
      : estadoFiltros(filtrosEfectivos, scope, 'atributo')
    return terminar(
      construir({
        contextoChat,
        baseRespuesta: base,
        respaldo: base,
        focoProductos: scope,
        detalle: detalleProductos(scope),
        esLista: false,
        tipoFoco: 'aclaracion',
        extraNumeros: [scope.length, sumarExistencias(scope)],
        controlContenido,
      }),
      nuevoContexto,
    )
  }

  const baseFallback =
    'No entendí bien la consulta. ¿Puedes indicar el modelo, color, talla, precio o existencia que quieres consultar?'
  return terminar(
    construir({
      contextoChat: `Pregunta: ${intent.textoOriginal}\n${lineaResumen}\nSi es un saludo, salúdalo; si no, indica que puedes ayudar con el inventario y pide una consulta concreta.`,
      baseRespuesta: baseFallback,
      respaldo: baseFallback,
      tipoFoco: 'inventario',
      sinCifras: true,
    }),
    sinCambioContexto(),
  )
}

export function contextoCompactoChat(plan) {
  return String(plan.contextoChat || plan.baseRespuesta || '').trim()
}

export function valoresPermitidos(plan) {
  const permitidos = new Set()
  if (plan.sinCifras) return permitidos
  const agregar = (valor) => {
    const numero = Number(valor)
    if (Number.isFinite(numero)) permitidos.add(numero.toFixed(2))
  }

  const claves = [
    'totalProductos', 'totalPrendas', 'valorInventario', 'umbral', 'objetivo',
    'totalSugerencias', 'totalUnidadesSugeridas', 'costoEstimado', 'prendasPocas',
    'prendasAgotadas',
  ]
  for (const clave of claves) agregar(plan.resumen[clave])
  for (const valor of plan.extraNumeros || []) agregar(valor)
  for (const valor of plan.numerosPermitidosExtra || []) agregar(valor)

  const items = [...(plan.focoProductos || []), ...(plan.focoSugerencias || [])]
  for (const item of items) {
    agregar(item.id)
    agregar(item.precio)
    agregar(item.existencia)
    for (const campo of [item.modelo, item.color, item.talla]) {
      for (const digito of String(campo).match(/\d+/g) || []) agregar(digito)
    }
  }
  for (const item of plan.focoSugerencias || []) {
    agregar(item.cantidadSugerida)
    agregar(item.costoEstimado)
  }

  agregar(items.length)
  agregar(items.filter((item) => item.existencia === 0).length)
  agregar(new Set(items.map((item) => item.modelo)).size)
  agregar(new Set(items.map((item) => item.color)).size)
  agregar(new Set(items.map((item) => item.talla)).size)

  if (items.length > 0) {
    agregar(Math.min(...items.map((item) => item.precio)))
    agregar(Math.max(...items.map((item) => item.precio)))
    agregar(Math.min(...items.map((item) => item.existencia)))
    agregar(Math.max(...items.map((item) => item.existencia)))
    agregar(items.reduce((total, item) => total + item.existencia, 0))
    agregar(redondear2(items.reduce((total, item) => total + item.precio * item.existencia, 0)))
    agregar(items.reduce((total, item) => total + 1, 0) * 1)
  }

  for (const agrupador of ['color', 'talla', 'modelo']) {
    const grupos = new Map()
    for (const item of items) {
      const clave = normalizarTexto(item[agrupador])
      const actual = grupos.get(clave) || { cantidad: 0, existencias: 0 }
      actual.cantidad += 1
      actual.existencias += item.existencia
      grupos.set(clave, actual)
    }
    for (const grupo of grupos.values()) {
      agregar(grupo.cantidad)
      agregar(grupo.existencias)
    }
  }

  if ((plan.focoSugerencias || []).length > 0) {
    agregar(
      plan.focoSugerencias.reduce((total, item) => total + item.cantidadSugerida, 0),
    )
    agregar(
      redondear2(
        plan.focoSugerencias.reduce((total, item) => total + item.costoEstimado, 0),
      ),
    )
    agregar(plan.focoSugerencias.reduce((total, item) => total + item.existencia, 0))
  }

  return permitidos
}

function candidatosNumero(bruto) {
  const limpio = String(bruto).replace(/[.,]+$/, '').replace(/\s/g, '')
  if (!limpio) return []
  const candidatos = new Set()

  if (limpio.includes('.') && limpio.includes(',')) {
    candidatos.add(Number(limpio.replace(/\./g, '').replace(',', '.')))
  } else if (limpio.includes(',')) {
    candidatos.add(Number(limpio.replace(/,/g, '')))
    candidatos.add(Number(limpio.replace(',', '.')))
  } else if (limpio.includes('.')) {
    candidatos.add(Number(limpio.replace(/\./g, '')))
    candidatos.add(Number(limpio))
  } else {
    candidatos.add(Number(limpio))
  }

  return [...candidatos].filter((numero) => Number.isFinite(numero))
}

export function verificarCifras(texto, permitidos) {
  const sinNumeracion = String(texto).replace(/^\s*\d+[.)]\s+/gm, '')
  const coincidencias = sinNumeracion.match(/\d[\d.,]*/g) || []
  const inesperados = []

  for (const coincidencia of coincidencias) {
    const candidatos = candidatosNumero(coincidencia)
    const coincide = candidatos.some((numero) => permitidos.has(numero.toFixed(2)))
    if (!coincide) inesperados.push(coincidencia)
  }

  return { ok: inesperados.length === 0, inesperados }
}

export function verificarCantidades(texto, plan) {
  const normalizado = normalizarTexto(texto)
  const items = [...(plan.focoProductos || []), ...(plan.focoSugerencias || [])]
  const permitidos = { prendas: new Set(), productos: new Set(), unidades: new Set() }
  const add = (conjunto, valor) => {
    const numero = Number(valor)
    if (Number.isFinite(numero)) conjunto.add(numero.toFixed(2))
  }
  const addEnTodos = (valor) => {
    add(permitidos.prendas, valor)
    add(permitidos.productos, valor)
    add(permitidos.unidades, valor)
  }

  for (const clave of [
    'totalProductos', 'prendasPocas', 'prendasAgotadas', 'totalSugerencias',
  ]) {
    add(permitidos.prendas, plan.resumen[clave])
    add(permitidos.productos, plan.resumen[clave])
  }
  add(permitidos.prendas, plan.resumen.totalPrendas)
  add(permitidos.prendas, plan.resumen.totalUnidadesSugeridas)
  add(permitidos.unidades, plan.resumen.totalPrendas)
  add(permitidos.unidades, plan.resumen.totalUnidadesSugeridas)
  for (const valor of plan.extraNumeros || []) {
    add(permitidos.prendas, valor)
    add(permitidos.productos, valor)
  }
  add(permitidos.prendas, items.length)
  add(permitidos.productos, items.length)
  add(permitidos.productos, new Set(items.map((item) => item.modelo)).size)
  add(permitidos.productos, new Set(items.map((item) => item.color)).size)
  add(permitidos.productos, new Set(items.map((item) => item.talla)).size)
  add(permitidos.unidades, items.filter((item) => item.existencia === 0).length)

  for (const item of items) {
    if (item.cantidadSugerida != null) addEnTodos(item.cantidadSugerida)
    if (item.existencia != null) add(permitidos.unidades, item.existencia)
  }
  if ((plan.focoSugerencias || []).length > 0) {
    addEnTodos(
      plan.focoSugerencias.reduce((total, item) => total + item.cantidadSugerida, 0),
    )
    add(
      permitidos.unidades,
      plan.focoSugerencias.reduce((total, item) => total + item.existencia, 0),
    )
  }
  if (items.length > 0) {
    add(
      permitidos.unidades,
      items.reduce((total, item) => total + item.existencia, 0),
    )
  }
  for (const agrupador of ['color', 'talla', 'modelo']) {
    const grupos = new Map()
    for (const item of items) {
      const clave = normalizarTexto(item[agrupador])
      const actual = grupos.get(clave) || { cantidad: 0, existencias: 0 }
      actual.cantidad += 1
      actual.existencias += item.existencia
      grupos.set(clave, actual)
    }
    for (const grupo of grupos.values()) {
      add(permitidos.prendas, grupo.cantidad)
      add(permitidos.productos, grupo.cantidad)
      add(permitidos.unidades, grupo.existencias)
    }
  }

  const umbralesComparacion = new Set(
    [
      ...(plan.numerosPermitidosExtra || []),
      plan.resumen.umbral,
      plan.resumen.objetivo,
    ].map((valor) => Number(valor).toFixed(2)),
  )

  const regex = /\b(\d[\d.,]*)\s+(prendas?|productos?|unidades?|articulos?)\b/gi
  const fallos = []
  let coincidencia
  while ((coincidencia = regex.exec(normalizado)) !== null) {
    const bruto = coincidencia[1]
    const palabra = coincidencia[2]
    const tipo = palabra.startsWith('prenda')
      ? 'prendas'
      : palabra.startsWith('unidad')
        ? 'unidades'
        : 'productos'
    const candidatos = candidatosNumero(bruto)
    let ok = candidatos.some((numero) => permitidos[tipo].has(numero.toFixed(2)))

    if (!ok) {
      const inicio = Math.max(0, coincidencia.index - 36)
      const antes = normalizado.slice(inicio, coincidencia.index)
      const despues = normalizado.slice(
        coincidencia.index + coincidencia[0].length,
        coincidencia.index + coincidencia[0].length + 22,
      )
      const enComparacion =
        /(menos de|mas de|mayor(?: a| que)?|menor(?: a| que)?|superior(?: a|es)?|inferior(?: a|es)?|al menos|como minimo|como maximo|exactamente|exacto|igual(?: a|es)?|hasta|desde|o menos|o mas)\s*$/.test(
          antes,
        ) ||
        /(?:entre|de)\s+\d[\d.,]*\s+(?:y|a)\s*$/.test(antes) ||
        /^\s*(?:o menos|o mas|aproximadamente|aprox)/.test(despues)
      if (
        enComparacion &&
        candidatos.some((numero) => umbralesComparacion.has(numero.toFixed(2)))
      ) {
        ok = true
      }

      if (!ok && tipo === 'unidades') {
        const ventana = normalizado.slice(
          inicio,
          coincidencia.index + coincidencia[0].length + 22,
        )
        const esUmbral = candidatos.some(
          (numero) => numero.toFixed(2) === Number(plan.resumen.umbral).toFixed(2),
        )
        const esObjetivo = candidatos.some(
          (numero) => numero.toFixed(2) === Number(plan.resumen.objetivo).toFixed(2),
        )
        if (esUmbral && /(o menos|menos de|umbral)/.test(ventana)) ok = true
        if (esObjetivo && /(hasta|objetivo|por prenda)/.test(ventana)) ok = true
      }
    }

    if (!ok) fallos.push(`${bruto} ${palabra}`)
  }

  return { ok: fallos.length === 0, fallos }
}

function verificarMencionesConNumero(texto, patrones, permitidosPorPatron, etiqueta) {
  const fallos = []
  patrones.forEach((regex, indice) => {
    const permitidos = new Set(
      [...(permitidosPorPatron[indice] || [])].map((valor) => Number(valor).toFixed(2)),
    )
    let coincidencia
    while ((coincidencia = regex.exec(texto)) !== null) {
      const bruto = coincidencia[1]
      const candidatos = candidatosNumero(bruto)
      const coincide = candidatos.some((numero) => permitidos.has(numero.toFixed(2)))
      if (!coincide) fallos.push(`${etiqueta} ${bruto}`)
    }
  })
  return fallos
}

export function verificarEstados(texto, plan) {
  const normalizado = normalizarTexto(texto)
  const agotadasPermitidas = [plan.resumen.prendasAgotadas]
  if (plan.tipoFoco === 'agotadas' || plan.tipoFoco === 'reposicion') {
    agotadasPermitidas.push(
      (plan.focoProductos || []).filter((producto) => producto.existencia === 0).length,
    )
  }
  const pocasFoco = (plan.focoProductos || []).filter(
    (producto) => producto.existencia <= plan.resumen.umbral,
  ).length
  const pocasPermitidas = [
    plan.resumen.prendasPocas,
    (plan.focoSugerencias || []).length,
    pocasFoco,
  ]
  const umbral = plan.resumen.umbral

  const patronesAgotadas = [
    /(\d[\d.,]*)\s+(?:prendas?\s+|productos?\s+)?(?:(?:estan|se\s+encuentran|se\s+encuentra|salen|hay)\s+)?(?:agotad[oa]s?|sin\s+existencias)\b/g,
    /\b(?:agotad[oa]s?|sin\s+existencias)\s*[:=]\s*(\d[\d.,]*)/g,
  ]
  const patronesPocas = [
    /(\d[\d.,]*)\s+(?:prendas?\s+|productos?\s+)?(?:(?:con|tienen|tiene|de)\s+)?(?:pocas?|baj[oa]s?)\s+existencias\b/g,
    /(\d[\d.,]*)\s+(?:prendas?\s+|productos?\s+)?(?:(?:estan|se\s+encuentran)\s+)?(?:con\s+)?(?:pocas?\s+unidades|bajo\s+stock)\b/g,
  ]

  const fallos = [
    ...verificarMencionesConNumero(
      normalizado,
      patronesAgotadas,
      patronesAgotadas.map(() => agotadasPermitidas),
      'agotadas',
    ),
    ...verificarMencionesConNumero(
      normalizado,
      patronesPocas,
      patronesPocas.map(() => pocasPermitidas),
      'pocas existencias',
    ),
  ]

  const regexUmbral = /(\d[\d.,]*)\s+o\s+menos\s+unidades/g
  const fallosUmbral = verificarMencionesConNumero(
    normalizado,
    [regexUmbral],
    [[umbral]],
    'umbral',
  )

  return {
    ok: fallos.length === 0 && fallosUmbral.length === 0,
    fallos: [...fallos, ...fallosUmbral],
  }
}

export function tallasMencionadas(texto) {
  const normalizado = normalizarTexto(texto)
  const regex =
    /\btallas?\s*:?\s+([a-z0-9]{1,5}\b(?:\s*(?:,|\/|-|\by\b|\be\b|\bo\b|\bu\b)\s*[a-z0-9]{1,5}\b)*)/gi
  const noSonTallas = new Set([
    'color', 'colores', 'modelo', 'modelos', 'prenda', 'prendas', 'precio',
    'precios', 'existencia', 'existencias', 'unidad', 'unidades', 'para',
    'con', 'sin', 'por', 'del', 'de', 'la', 'las', 'el', 'los', 'un', 'una',
    'unos', 'unas', 'que', 'cual', 'cuales', 'en', 'segun', 'cada', 'entre',
    'desde', 'hasta', 'son', 'es', 'esta', 'estan', 'tiene', 'tienen', 'hay',
    'disponible', 'disponibles', 'registradas', 'registrados', 'actuales',
  ])
  const separadores = new Set(['y', 'e', 'o', 'u', ',', '/', '-'])
  // Solo se toman como tallas los valores con forma de talla; así «talla S y Blusa…»
  // no confunde la palabra «blusa» con una talla.
  const pareceTalla = (valor) =>
    /^(?:xxs|xs|s|m|l|xl|xxl|xxxl|[2-6]xl|[2-6]xs|\d{2,3}|unica|unico)$/.test(valor)
  const encontradas = []
  let coincidencia
  while ((coincidencia = regex.exec(normalizado)) !== null) {
    const lista = coincidencia[1].split(/[\s,/-]+/).filter(Boolean)
    if (noSonTallas.has(lista[0])) continue
    for (const talla of lista) {
      if (separadores.has(talla) || noSonTallas.has(talla) || !pareceTalla(talla)) continue
      if (!encontradas.includes(talla)) encontradas.push(talla)
    }
  }
  return encontradas
}

export function verificarEntidades(texto, plan) {
  const normalizado = normalizarTexto(texto)
  const items = [...(plan.focoProductos || []), ...(plan.focoSugerencias || [])]
  const extra = plan.entidadesPermitidasExtra || {}
  const tallasPermitidas = new Set([
    ...items.map((item) => normalizarTexto(item.talla)),
    ...(extra.tallas || []).map((talla) => normalizarTexto(talla)),
  ])
  const coloresPermitidos = new Set([
    ...items.map((item) => normalizarEspacios(item.color)),
    ...(extra.colores || []).map((color) => normalizarEspacios(color)),
  ])
  const modelosPermitidos = new Set([
    ...items.map((item) => normalizarEspacios(item.modelo)),
    ...(extra.modelos || []).map((modelo) => normalizarEspacios(modelo)),
  ])
  const fallos = []

  for (const talla of tallasMencionadas(normalizado)) {
    if (!tallasPermitidas.has(talla)) fallos.push(`talla ${talla}`)
  }

  const coloresInventario = new Set(
    [...plan.productos.map((producto) => normalizarEspacios(producto.color)), ...COLORES_COMUNES],
  )
  for (const color of coloresInventario) {
    if (coloresPermitidos.has(color)) continue
    const esPrefijoDePermitido = [...coloresPermitidos].some(
      (permitido) =>
        permitido.startsWith(`${color} `) ||
        [...variantesColor(color)].some((variante) => permitido.startsWith(`${variante} `)),
    )
    if (esPrefijoDePermitido) continue
    const variantes = new Set([color, ...variantesColor(color)])
    if (
      [...variantes].some((variante) =>
        contieneFrase(normalizado, variante),
      )
    ) {
      fallos.push(`color ${color}`)
    }
  }

  const modelosInventario = new Set(
    plan.productos.map((producto) => normalizarEspacios(producto.modelo)),
  )
  for (const modelo of modelosInventario) {
    if (modelosPermitidos.has(modelo)) continue
    if ([...modelosPermitidos].some((permitido) => permitido.includes(modelo))) continue
    if (fraseFlexibleRegex(modelo).test(normalizado)) fallos.push(`modelo ${modelo}`)
  }

  // Palabras distintivas de los modelos (p. ej. «blusa», «camisa», «jeans»):
  // si la respuesta nombra una prenda de otro modelo, se descarta.
  const PALABRAS_GENERICAS_MODELO = new Set([
    'para', 'como', 'esta', 'este', 'desde', 'hasta', 'sobre', 'entre',
    'ropa', 'tienda', 'prenda', 'prendas', 'producto', 'productos',
  ])
  const palabrasDeModelo = (modelo) =>
    normalizarEspacios(modelo)
      .split(' ')
      .filter((palabra) => palabra.length >= 4 && !PALABRAS_GENERICAS_MODELO.has(palabra))
  const palabrasPermitidas = new Set(
    [...modelosPermitidos].flatMap((modelo) => palabrasDeModelo(modelo)),
  )
  const palabrasInventario = new Set(
    [...modelosInventario].flatMap((modelo) => palabrasDeModelo(modelo)),
  )
  for (const palabra of palabrasInventario) {
    if (palabrasPermitidas.has(palabra)) continue
    const regex = new RegExp(
      `(?:^|[^a-z0-9])${escaparRegex(palabra)}(?:s|es)?(?=$|[^a-z0-9])`,
    )
    if (regex.test(normalizado)) fallos.push(`modelo ${palabra}`)
  }

  return { ok: fallos.length === 0, fallos }
}

function textoContieneNumero(texto, valor) {
  const numero = Number(valor)
  if (!Number.isFinite(numero)) return true
  const objetivo = numero.toFixed(2)
  const coincidencias = String(texto).match(/\d[\d.,]*/g) || []
  return coincidencias.some((bruto) =>
    candidatosNumero(bruto).some((candidato) => candidato.toFixed(2) === objetivo),
  )
}

function opcionMencionada(textoNormalizado, opcion, tipo) {
  const base = normalizarEspacios(opcion)
  if (!base) return true
  if (tipo === 'talla') {
    const regex = new RegExp(`(?:^|[^a-z0-9])${escaparRegex(base)}(?=$|[^a-z0-9])`)
    return regex.test(textoNormalizado)
  }
  if (tipo === 'color') {
    return variantesColor(base).some((variante) => contieneFrase(textoNormalizado, variante))
  }
  return fraseFlexibleRegex(opcion).test(textoNormalizado)
}

export function verificarContenido(texto, plan) {
  const normalizado = normalizarTexto(texto)
  const fallos = []
  const control = plan.controlContenido || {}

  if (plan.tipoFoco === 'fuera_tema') {
    const mencionaInventario = /\b(?:inventario|ropa)\b/.test(normalizado)
    const mencionaFiltro = /\b(?:filtros?|recomendaciones?|peliculas?)\b/.test(normalizado)
    if (!mencionaInventario || mencionaFiltro || /^(?:si|claro|por\s+supuesto)\b/.test(normalizado)) {
      fallos.push('fuera de tema')
    }
  }

  // Evita respuestas mudas como «50.»: debe haber al menos una palabra.
  if (
    !['saludo', 'agradecimiento', 'fuera_tema'].includes(plan.tipoFoco) &&
    !/[a-záéíóúüñ]{2,}/i.test(normalizado)
  ) {
    fallos.push('respuesta incompleta')
  }

  // Ninguna palabra del español termina en «ss»: suele ser una errata repetida
  // de la pregunta (p. ej. «azuless»).
  if (/\b[a-záéíóúüñ]+ss\b/.test(normalizado)) {
    fallos.push('ortografía')
  }

  for (const opcion of control.opcionesObligatorias || []) {
    if (!opcionMencionada(normalizado, opcion, control.tipoOpcion)) {
      fallos.push(`falta ${control.tipoOpcion || 'opción'} ${opcion}`)
    }
  }

  for (const valor of control.valoresObligatorios || []) {
    if (!textoContieneNumero(normalizado, valor)) {
      fallos.push(`falta valor ${valor}`)
    }
  }

  for (const modelo of control.modelosObligatorios || []) {
    if (!fraseFlexibleRegex(modelo).test(normalizado)) {
      fallos.push(`falta modelo ${modelo}`)
    }
  }

  // En superlativos, cualquier cantidad de unidades citada debe ser la calculada.
  if (Array.isArray(control.unidadesPermitidas)) {
    const permitidas = new Set(
      control.unidadesPermitidas.map((valor) => Number(valor).toFixed(2)),
    )
    const regexUnidades = /\b(\d[\d.,]*)\s+unidad(?:es)?\b/g
    let coincidenciaUnidades
    while ((coincidenciaUnidades = regexUnidades.exec(normalizado)) !== null) {
      const candidatos = candidatosNumero(coincidenciaUnidades[1])
      if (!candidatos.some((numero) => permitidas.has(numero.toFixed(2)))) {
        fallos.push(`unidades en superlativo ${coincidenciaUnidades[1]}`)
      }
    }
  }

  if (control.agregadoTop) {
    const { grupos, ganadores, medida, totalProductos, totalUnidades } = control.agregadoTop
    const unidadesGrupos = new Set(grupos.map((grupo) => Number(grupo.unidades).toFixed(2)))
    const productosGrupos = new Set(grupos.map((grupo) => Number(grupo.cantidad).toFixed(2)))
    const otros = grupos
      .filter((grupo) => !ganadores.includes(grupo.valor))
      .map((grupo) => normalizarEspacios(grupo.valor))
    const nombres = []
    for (const valor of ganadores) {
      const norm = normalizarEspacios(valor)
      if (norm) nombres.push(norm)
      for (const palabra of norm.split(' ')) {
        if (
          palabra.length >= 4 &&
          !['para', 'como', 'esta', 'este', 'sobre', 'entre'].includes(palabra) &&
          !otros.some((otro) => otro.split(' ').includes(palabra))
        ) {
          nombres.push(palabra)
        }
      }
    }
    const permitidosUnidades = new Set([...unidadesGrupos, Number(totalUnidades).toFixed(2)])
    const permitidosProductos = new Set([...productosGrupos, Number(totalProductos).toFixed(2)])

    for (const clausula of normalizado.split(/[.;\n]+/)) {
      if (!nombres.some((nombre) => contieneFrase(clausula, nombre))) continue
      const regex = /\b(\d[\d.,]*)\s+(prendas?|productos?|unidades?)\b/g
      let coincidencia
      while ((coincidencia = regex.exec(clausula)) !== null) {
        const bruto = coincidencia[1]
        const palabra = coincidencia[2]
        const candidatos = candidatosNumero(bruto)
        let permitidos
        if (palabra.startsWith('unidad')) permitidos = permitidosUnidades
        else if (palabra.startsWith('producto')) permitidos = permitidosProductos
        else permitidos = medida === 'unidades' ? permitidosUnidades : permitidosProductos
        if (!candidatos.some((numero) => permitidos.has(numero.toFixed(2)))) {
          fallos.push(`agregado ${bruto} ${palabra}`)
        }
      }
    }
  }

  // No se permiten explicaciones con operaciones o fórmulas inventadas.
  const prohibidoGlobal =
    /\b(?:multiplic\w*|divid\w*|restando|restar|promedio|porcentaje|formula)\b|%|\boperacion(?:es)?\s+matematic/.test(
      normalizado,
    )
  const prohibidoReposicion =
    plan.tipoFoco === 'reposicion' &&
    /\b(?:calculo\w*|calcular|calculando)\b/.test(normalizado)
  if (prohibidoGlobal || prohibidoReposicion) {
    fallos.push('operación no permitida')
  }

  const itemsProductos = plan.focoProductos || []
  const itemsSugerencias = plan.focoSugerencias || []
  const coincideNumero = (candidatos, valor) =>
    candidatos.some((numero) => numero.toFixed(2) === Number(valor).toFixed(2))

  // «cada una con N unidades» solo es válido si todas las prendas tienen N.
  const regexCada = /\bcada\s+(?:una|uno|prenda|producto|modelo|articulo)\s+(?:tiene|con|de|dispone\s+de)\s+(\d[\d.,]*)\s+(unidades?)\b/g
  let coincidenciaCada
  while ((coincidenciaCada = regexCada.exec(normalizado)) !== null) {
    const candidatos = candidatosNumero(coincidenciaCada[1])
    const valoresProductos = itemsProductos.map((item) => item.existencia)
    const valoresSugerencias = itemsSugerencias.map((item) => item.cantidadSugerida)
    const okProductos =
      valoresProductos.length > 0 &&
      valoresProductos.every((valor) => coincideNumero(candidatos, valor))
    const okSugerencias =
      valoresSugerencias.length > 0 &&
      valoresSugerencias.every((valor) => coincideNumero(candidatos, valor))
    if (!okProductos && !okSugerencias) {
      fallos.push(`cada una ${coincidenciaCada[1]} ${coincidenciaCada[2]}`)
    }
  }

  // «N unidades por cada prenda» solo si todas las prendas requieren N unidades.
  const regexPorCada = /\b(\d[\d.,]*)\s+unidades?\s+por\s+cada\s+(?:prenda|producto|una|uno)\b/g
  let coincidenciaPorCada
  while ((coincidenciaPorCada = regexPorCada.exec(normalizado)) !== null) {
    const candidatos = candidatosNumero(coincidenciaPorCada[1])
    const valores = itemsSugerencias.length
      ? itemsSugerencias.map((item) => item.cantidadSugerida)
      : itemsProductos.map((item) => item.existencia)
    const ok =
      valores.length > 0 && valores.every((valor) => coincideNumero(candidatos, valor))
    if (!ok) fallos.push(`por cada prenda ${coincidenciaPorCada[1]} unidades`)
  }

  return { ok: fallos.length === 0, fallos }
}

// __PLANIFICADOR__


