import { productosConPocoStock } from './db.js'

const formatoNumero = new Intl.NumberFormat('es-BO', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function redondear2(valor) {
  return Math.round((Number(valor) + Number.EPSILON) * 100) / 100
}

export function formatearBs(valor) {
  return `Bs ${formatoNumero.format(Number(valor) || 0)}`
}

/**
 * Cálculo oficial de la sugerencia de compra. Se usa tanto en la ruta REST
 * como en el contexto que recibe Ollama, para que la IA nunca recalcule.
 */
export function calcularSugerencias(umbral, objetivo) {
  const sugerencias = productosConPocoStock(umbral)
    .map((producto) => {
      const cantidadSugerida = Math.max(0, objetivo - producto.existencia)
      return {
        ...producto,
        cantidadSugerida,
        costoEstimado: redondear2(cantidadSugerida * producto.precio),
      }
    })
    .filter((producto) => producto.cantidadSugerida > 0)

  const totalUnidades = sugerencias.reduce((total, item) => total + item.cantidadSugerida, 0)
  const costoEstimado = redondear2(
    sugerencias.reduce((total, item) => total + item.costoEstimado, 0),
  )

  return {
    umbral,
    objetivo,
    totalProductos: sugerencias.length,
    totalUnidades,
    costoEstimado,
    sugerencias,
  }
}

/**
 * Resumen determinista de la sugerencia. Sirve como base para que Ollama lo
 * redacte y como respaldo si la IA no está disponible o devuelve cifras
 * que no coinciden con el inventario.
 */
export function textoBaseExplicacion(datos, resumen = null) {
  const lineas = []

  if (resumen) {
    lineas.push(
      `El inventario tiene ${resumen.totalProductos} ${
        resumen.totalProductos === 1 ? 'producto registrado' : 'productos registrados'
      }, ${resumen.totalPrendas} ${
        resumen.totalPrendas === 1 ? 'prenda en total' : 'prendas en total'
      } y un valor de ${formatearBs(resumen.valorInventario)}.`,
    )
  }

  lineas.push(
    `Con un umbral de ${datos.umbral} ${
      datos.umbral === 1 ? 'unidad' : 'unidades'
    } y un objetivo de ${datos.objetivo} ${
      datos.objetivo === 1 ? 'unidad' : 'unidades'
    } por prenda, hay ${datos.totalProductos} ${
      datos.totalProductos === 1 ? 'prenda por reponer' : 'prendas por reponer'
    }.`,
  )

  if (datos.sugerencias.length === 0) {
    lineas.push('No se necesita comprar nada por ahora.')
    lineas.push('El costo estimado de reposición es Bs 0,00.')
    return lineas.join('\n')
  }

  lineas.push(
    `Se necesitan comprar ${datos.totalUnidades} ${
      datos.totalUnidades === 1 ? 'unidad' : 'unidades'
    } en total, con un costo estimado de ${formatearBs(datos.costoEstimado)}.`,
  )
  lineas.push('Detalle por prenda:')

  for (const item of datos.sugerencias) {
    lineas.push(
      `- ${item.modelo} (${item.color}, talla ${item.talla}): existencia ${item.existencia}; reponer ${item.cantidadSugerida} ${
        item.cantidadSugerida === 1 ? 'unidad' : 'unidades'
      }; costo estimado ${formatearBs(item.costoEstimado)}.`,
    )
  }

  return lineas.join('\n')
}
