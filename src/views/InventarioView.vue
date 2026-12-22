<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import EncabezadoDecorativo from '../components/EncabezadoDecorativo.vue'
import Icono from '../components/Icono.vue'
import MarcoDecorativo from '../components/MarcoDecorativo.vue'
import ModalEliminar from '../components/ModalEliminar.vue'
import ResumenDatos from '../components/ResumenDatos.vue'
import TablaProductos from '../components/TablaProductos.vue'
import { useInventario } from '../composables/useInventario.js'
import { useNotificacion } from '../composables/useNotificacion.js'
import { formatearEntero, formatearNumero } from '../utils/formato.js'
import { normalizarTexto } from '../utils/texto.js'

const router = useRouter()

const {
  productos,
  cargando,
  error,
  totalProductos,
  totalPrendas,
  valorInventario,
  cargarProductos,
  eliminarProducto,
} = useInventario()
const { notificar } = useNotificacion()

const busqueda = ref('')
const tallaSeleccionada = ref('')
const productoAEliminar = ref(null)
const eliminando = ref(false)
const errorEliminar = ref('')

const ORDEN_TALLAS = ['xxs', 'xs', 's', 'm', 'l', 'xl', 'xxl', '2xl', 'xxxl', '3xl']

onMounted(() => {
  cargarProductos()
})

// Tallas disponibles según las prendas registradas, ordenadas de menor a mayor.
const tallasDisponibles = computed(() => {
  const vistas = new Map()
  for (const producto of productos.value) {
    const clave = normalizarTexto(producto.talla)
    if (clave && !vistas.has(clave)) {
      vistas.set(clave, String(producto.talla).trim())
    }
  }

  return [...vistas.entries()]
    .map(([clave, etiqueta]) => ({ clave, etiqueta }))
    .sort((a, b) => {
      const ia = ORDEN_TALLAS.indexOf(a.clave)
      const ib = ORDEN_TALLAS.indexOf(b.clave)
      if (ia !== -1 && ib !== -1) return ia - ib
      if (ia !== -1) return -1
      if (ib !== -1) return 1
      return a.clave.localeCompare(b.clave, 'es', { numeric: true })
    })
})

const clavesTallas = computed(() => new Set(tallasDisponibles.value.map((talla) => talla.clave)))

const terminosBusqueda = computed(() =>
  normalizarTexto(busqueda.value).split(/\s+/).filter(Boolean),
)

// Si la selección de talla deja de existir (se editó o eliminó la prenda), se limpia.
watch(tallasDisponibles, (tallas) => {
  if (!tallaSeleccionada.value) return
  const clave = normalizarTexto(tallaSeleccionada.value)
  if (!tallas.some((talla) => talla.clave === clave)) {
    tallaSeleccionada.value = ''
  }
})

function coincideConTermino(producto, termino) {
  // Un término que coincide exactamente con una talla registrada (S, M, L, XL…)
  // se busca por talla; así no queda oculto entre las letras del modelo o color.
  if (clavesTallas.value.has(termino)) {
    return normalizarTexto(producto.talla) === termino
  }

  return [producto.modelo, producto.color, producto.talla].some((valor) =>
    normalizarTexto(valor).includes(termino),
  )
}

const productosFiltrados = computed(() => {
  const terminos = terminosBusqueda.value
  const talla = normalizarTexto(tallaSeleccionada.value)

  return productos.value.filter((producto) => {
    if (talla && normalizarTexto(producto.talla) !== talla) return false
    return terminos.every((termino) => coincideConTermino(producto, termino))
  })
})

const hayFiltros = computed(
  () => terminosBusqueda.value.length > 0 || tallaSeleccionada.value !== '',
)

const textoResultado = computed(() => {
  const partes = [
    `Mostrando ${productosFiltrados.value.length} de ${totalProductos.value} prendas`,
  ]
  if (tallaSeleccionada.value) partes.push(`Talla ${tallaSeleccionada.value}`)
  return partes.join(' · ')
})

const resumen = computed(() => [
  { etiqueta: 'Productos', valor: formatearEntero(totalProductos.value) },
  { etiqueta: 'Prendas', valor: formatearEntero(totalPrendas.value) },
  { etiqueta: 'Valor (Bs)', valor: formatearNumero(valorInventario.value) },
])

function irAgregar() {
  router.push({ name: 'agregar-producto' })
}

function irSugerencias() {
  router.push({ name: 'sugerencias' })
}

function irAsistente() {
  router.push({ name: 'asistente' })
}

function irEditar(producto) {
  router.push({ name: 'editar-producto', params: { id: producto.id } })
}

function pedirEliminar(producto) {
  errorEliminar.value = ''
  productoAEliminar.value = producto
}

function cerrarModal() {
  if (eliminando.value) return
  productoAEliminar.value = null
  errorEliminar.value = ''
}

async function confirmarEliminar() {
  if (!productoAEliminar.value || eliminando.value) return

  const producto = productoAEliminar.value
  eliminando.value = true
  errorEliminar.value = ''

  try {
    await eliminarProducto(producto.id)
    productoAEliminar.value = null
    notificar(
      `«${producto.modelo}» (${producto.color}, talla ${producto.talla}) se eliminó del inventario.`,
      'peligro',
    )
  } catch (fallo) {
    errorEliminar.value = fallo?.message || 'No se pudo eliminar la prenda. Inténtalo nuevamente.'
  } finally {
    eliminando.value = false
  }
}

function limpiarBusqueda() {
  busqueda.value = ''
  tallaSeleccionada.value = ''
}

function reintentar() {
  cargarProductos({ forzar: true })
}
</script>

<template>
  <div class="vista">
    <MarcoDecorativo ancho="ancho">
      <EncabezadoDecorativo
        script="Inventario de"
        titulo="ROPA"
        icono-divisor="chispa"
      />

      <section class="panel-principal" aria-label="Inventario de ropa">
        <div class="barra-acciones">
          <div class="buscador" role="search">
            <Icono nombre="buscar" :tamano="22" :trazo="1.7" class="buscador__icono" />
            <div class="buscador__campo">
              <input
                v-model="busqueda"
                class="buscador__input"
                type="search"
                placeholder="Buscar..."
                title="Buscar por modelo, color o talla"
                aria-label="Buscar prendas por modelo, color o talla"
                autocomplete="off"
                @keydown.esc="limpiarBusqueda"
              />
              <button
                v-if="busqueda.length > 0"
                type="button"
                class="buscador__limpiar"
                aria-label="Limpiar texto de búsqueda"
                title="Limpiar texto de búsqueda"
                @click="busqueda = ''"
              >
                <Icono nombre="cerrar" :tamano="15" />
              </button>
            </div>

            <span class="buscador__separador" aria-hidden="true"></span>

            <div class="buscador__filtro">
              <select
                v-model="tallaSeleccionada"
                class="buscador__select"
                :class="{ 'buscador__select--activo': tallaSeleccionada }"
                aria-label="Filtrar por talla"
                title="Filtrar por talla"
              >
                <option value="">Todas las tallas</option>
                <option
                  v-for="talla in tallasDisponibles"
                  :key="talla.clave"
                  :value="talla.etiqueta"
                >
                  Talla {{ talla.etiqueta }}
                </option>
              </select>
              <Icono
                nombre="angulo-abajo"
                :tamano="15"
                :trazo="1.8"
                class="buscador__flecha"
              />
            </div>
          </div>

          <button
            type="button"
            class="boton boton--principal barra-acciones__boton barra-acciones__boton--agregar"
            @click="irAgregar"
          >
            <Icono nombre="mas" :tamano="22" :trazo="1.8" />
            Agregar producto
          </button>

          <button
            type="button"
            class="boton boton--contorno barra-acciones__boton barra-acciones__boton--sugerir"
            @click="irSugerencias"
          >
            Sugerir compra
          </button>

          <button
            type="button"
            class="boton boton--contorno barra-acciones__boton barra-acciones__boton--asistente"
            @click="irAsistente"
          >
            <Icono nombre="chispa" :tamano="18" :trazo="1.6" />
            Asistente IA
          </button>
        </div>

        <ResumenDatos :elementos="resumen" etiqueta-aria="Resumen del inventario" />

        <div v-if="cargando && productos.length === 0" class="estado" role="status">
          <span class="cargador" aria-hidden="true"></span>
          <p class="estado__texto">Cargando inventario…</p>
        </div>

        <div v-else-if="error" class="estado estado--error" role="alert">
          <Icono nombre="alerta" :tamano="30" />
          <h2 class="estado__titulo">No se pudo cargar el inventario</h2>
          <p class="estado__texto">{{ error }}</p>
          <button type="button" class="boton boton--contorno boton--pequeno" @click="reintentar">
            <Icono nombre="actualizar" :tamano="16" />
            Reintentar
          </button>
        </div>

        <template v-else>
          <p
            v-if="hayFiltros && productosFiltrados.length > 0"
            class="resultado-busqueda"
            role="status"
          >
            {{ textoResultado }}
          </p>

          <TablaProductos
            :productos="productosFiltrados"
            :total-productos="totalProductos"
            :hay-busqueda="hayFiltros"
            @editar="irEditar"
            @eliminar="pedirEliminar"
            @agregar="irAgregar"
            @limpiar="limpiarBusqueda"
          />
        </template>

        <div class="pie-decorativo" aria-hidden="true">
          <span></span>
          <Icono nombre="corazon" :tamano="18" :trazo="1.4" />
          <span></span>
        </div>
      </section>
    </MarcoDecorativo>

    <ModalEliminar
      :producto="productoAEliminar"
      :eliminando="eliminando"
      :error="errorEliminar"
      @confirmar="confirmarEliminar"
      @cancelar="cerrarModal"
    />
  </div>
</template>

<style scoped>
.panel-principal {
  position: relative;
}

.barra-acciones {
  display: grid;
  grid-template-columns:
    minmax(0, 1.2fr) minmax(0, 1.05fr) minmax(0, 0.84fr)
    minmax(0, 0.84fr);
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1.2rem;
}

.buscador {
  position: relative;
  display: flex;
  align-items: center;
  min-width: 0;
  height: 50px;
  border: 1px solid var(--borde);
  border-radius: 10px;
  background: rgba(254, 252, 248, 0.72);
  transition:
    border-color 0.18s ease,
    box-shadow 0.18s ease,
    background-color 0.18s ease;
}

.buscador:hover {
  border-color: var(--marron-claro);
}

.buscador:focus-within {
  border-color: var(--marron-medio);
  background: #fffdf9;
  box-shadow: 0 0 0 4px rgba(135, 107, 82, 0.14);
}

.buscador__icono {
  position: absolute;
  top: 50%;
  left: 1rem;
  color: #7c6450;
  transform: translateY(-50%);
  pointer-events: none;
}

.buscador__campo {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  height: 100%;
}

.buscador__input {
  width: 100%;
  height: 100%;
  padding: 0 2.35rem 0 3rem;
  border: none;
  border-radius: 10px 0 0 10px;
  background: transparent;
  color: var(--marron-oscuro);
  font-family: var(--fuente-serif);
  font-size: 1.18rem;
  font-weight: 500;
}

.buscador__input::placeholder {
  font-style: italic;
  font-weight: 400;
  color: #9b8874;
  opacity: 1;
}

.buscador__input::-webkit-search-cancel-button,
.buscador__input::-webkit-search-decoration {
  -webkit-appearance: none;
  appearance: none;
}

.buscador__input:focus {
  outline: none;
}

.buscador__limpiar {
  position: absolute;
  top: 50%;
  right: 0.2rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: #8a725b;
  cursor: pointer;
  transform: translateY(-50%);
  transition:
    background-color 0.18s ease,
    color 0.18s ease;
}

.buscador__limpiar:hover {
  background: #f0e5d6;
  color: var(--marron-oscuro);
}

.buscador__separador {
  flex: 0 0 auto;
  width: 1px;
  height: 24px;
  background: var(--borde);
}

.buscador__filtro {
  position: relative;
  flex: 0 0 auto;
  width: 144px;
  height: 100%;
}

.buscador__select {
  width: 100%;
  height: 100%;
  padding: 0 1.85rem 0 0.85rem;
  border: none;
  border-radius: 0 10px 10px 0;
  background: transparent;
  color: #6f5843;
  font-family: var(--fuente-cuerpo);
  font-size: 0.8rem;
  font-weight: 500;
  letter-spacing: 0.02em;
  text-overflow: ellipsis;
  cursor: pointer;
  appearance: none;
  -webkit-appearance: none;
  transition:
    background-color 0.18s ease,
    color 0.18s ease;
}

.buscador__select:hover {
  background: rgba(240, 229, 214, 0.55);
  color: var(--marron-oscuro);
}

.buscador__select:focus {
  outline: none;
}

.buscador__select--activo {
  background: rgba(135, 107, 82, 0.1);
  color: var(--marron-oscuro);
  font-weight: 600;
}

.buscador__flecha {
  position: absolute;
  top: 50%;
  right: 0.7rem;
  color: #8a725b;
  transform: translateY(-50%);
  pointer-events: none;
}

.barra-acciones__boton {
  width: 100%;
  min-width: 0;
  min-height: 50px;
  padding-inline: 1rem;
}

.resultado-busqueda {
  margin: -0.35rem 0 0.65rem;
  font-size: 0.8rem;
  letter-spacing: 0.05em;
  color: #887058;
  text-align: right;
}

@media (max-width: 1100px) {
  .barra-acciones {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.75rem;
  }

  .buscador {
    grid-column: 1 / -1;
  }

  .barra-acciones__boton--asistente {
    grid-column: 1 / -1;
  }
}

@media (max-width: 480px) {
  .barra-acciones {
    grid-template-columns: 1fr;
  }

  .resultado-busqueda {
    text-align: left;
  }
}

@media (max-width: 380px) {
  .buscador__filtro {
    width: 132px;
  }

  .buscador__select {
    padding-right: 1.65rem;
    padding-left: 0.65rem;
    font-size: 0.74rem;
  }

  .buscador__flecha {
    right: 0.55rem;
  }
}
</style>
