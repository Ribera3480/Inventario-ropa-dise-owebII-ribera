const formateadorNumero = new Intl.NumberFormat('es-BO', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const formateadorEntero = new Intl.NumberFormat('es-BO', {
  maximumFractionDigits: 0,
})

export function formatearNumero(valor) {
  const numero = Number(valor)
  if (!Number.isFinite(numero)) return '0,00'
  return formateadorNumero.format(numero)
}

export function formatearEntero(valor) {
  const numero = Number(valor)
  if (!Number.isFinite(numero)) return '0'
  return formateadorEntero.format(numero)
}

export function formatearBs(valor) {
  return `Bs ${formatearNumero(valor)}`
}
