import { computed, ref } from 'vue'
import * as api from '../services/api.js'

const productos = ref([])
const cargando = ref(false)
const error = ref('')
let productosCargados = false

const totalProductos = computed(() => productos.value.length)

const totalPrendas = computed(() =>
  productos.value.reduce((total, producto) => total + Number(producto.existencia || 0), 0),
)

const valorInventario = computed(() =>
  productos.value.reduce(
    (total, producto) => total + Number(producto.precio || 0) * Number(producto.existencia || 0),
    0,
  ),
)

async function cargarProductos({ forzar = false } = {}) {
  if (cargando.value) return
  if (productosCargados && !forzar) return

  cargando.value = true
  error.value = ''
  try {
    productos.value = await api.listarProductos()
    productosCargados = true
  } catch (fallo) {
    error.value = fallo?.message || 'No se pudo cargar el inventario.'
  } finally {
    cargando.value = false
  }
}

async function obtenerProducto(id) {
  const local = productos.value.find((producto) => String(producto.id) === String(id))
  if (local) return local
  return api.obtenerProducto(id)
}

async function crearProducto(datos) {
  const creado = await api.crearProducto(datos)
  // Si el catálogo aún no se había cargado (p. ej. se abrió /productos/nuevo
  // directamente), no lo marcamos como cargado para que la vista principal
  // traiga la lista completa desde el servidor.
  if (productosCargados) {
    productos.value = [...productos.value, creado]
  }
  return creado
}

async function actualizarProducto(id, datos) {
  const actualizado = await api.actualizarProducto(id, datos)
  productos.value = productos.value.map((producto) =>
    String(producto.id) === String(actualizado.id) ? actualizado : producto,
  )
  return actualizado
}

async function eliminarProducto(id) {
  await api.eliminarProducto(id)
  productos.value = productos.value.filter((producto) => String(producto.id) !== String(id))
}

export function useInventario() {
  return {
    productos,
    cargando,
    error,
    totalProductos,
    totalPrendas,
    valorInventario,
    cargarProductos,
    obtenerProducto,
    crearProducto,
    actualizarProducto,
    eliminarProducto,
  }
}
