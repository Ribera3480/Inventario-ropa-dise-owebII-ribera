/**
 * Pasa un texto a minúsculas y sin acentos para que la búsqueda
 * funcione sin importar mayúsculas ni tildes.
 */
export function normalizarTexto(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}
