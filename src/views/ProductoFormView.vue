<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import EncabezadoDecorativo from '../components/EncabezadoDecorativo.vue'
import FormularioProducto from '../components/FormularioProducto.vue'
import Icono from '../components/Icono.vue'
import MarcoDecorativo from '../components/MarcoDecorativo.vue'
import { useInventario } from '../composables/useInventario.js'
import { useNotificacion } from '../composables/useNotificacion.js'

const route = useRoute()
const router = useRouter()

const { obtenerProducto, crearProducto, actualizarProducto } = useInventario()
const { notificar } = useNotificacion()

const esEdicion = computed(() => Boolean(route.params.id))
const producto = ref(null)
const cargando = ref(false)
const errorCarga = ref('')
const guardando = ref(false)
const errorGuardado = ref('')

const script = computed(() => (esEdicion.value ? 'editar' : 'agregar'))
const subtitulo = computed(() =>
  esEdicion.value ? 'EDITAR PRODUCTO • INVENTARIO' : 'NUEVO PRODUCTO • INVENTARIO',
)

onMounted(async () => {
  if (!esEdicion.value) return

  cargando.value = true
  errorCarga.value = ''
  try {
    producto.value = await obtenerProducto(route.params.id)
  } catch (fallo) {
    errorCarga.value = fallo?.message || 'No se pudo cargar la prenda solicitada.'
  } finally {
    cargando.value = false
  }
})

async function guardar(datos) {
  if (guardando.value) return
  guardando.value = true
  errorGuardado.value = ''

  try {
    if (esEdicion.value) {
      const actualizado = await actualizarProducto(route.params.id, datos)
      notificar(`«${actualizado.modelo}» se actualizó correctamente.`)
    } else {
      const creado = await crearProducto(datos)
      notificar(`«${creado.modelo}» se agregó al inventario.`)
    }
    await router.push({ name: 'inventario' })
  } catch (fallo) {
    errorGuardado.value = fallo?.message || 'No se pudo guardar la prenda. Inténtalo nuevamente.'
  } finally {
    guardando.value = false
  }
}

function cancelar() {
  router.push({ name: 'inventario' })
}
</script>

<template>
  <div class="vista">
    <MarcoDecorativo ancho="angosto">
      <EncabezadoDecorativo
        :script="script"
        titulo="PRODUCTO"
        :subtitulo="subtitulo"
        icono-divisor="corazon"
        compacto
      />

      <div v-if="cargando" class="estado" role="status">
        <span class="cargador" aria-hidden="true"></span>
        <p class="estado__texto">Cargando prenda…</p>
      </div>

      <div v-else-if="errorCarga" class="estado estado--error" role="alert">
        <Icono nombre="alerta" :tamano="30" />
        <h2 class="estado__titulo">No se pudo cargar la prenda</h2>
        <p class="estado__texto">{{ errorCarga }}</p>
        <button type="button" class="boton boton--contorno boton--pequeno" @click="cancelar">
          <Icono nombre="flecha-izq" :tamano="16" />
          Volver al inventario
        </button>
      </div>

      <FormularioProducto
        v-else
        :producto="producto"
        :guardando="guardando"
        :error-servidor="errorGuardado"
        @guardar="guardar"
        @cancelar="cancelar"
        @cambio="errorGuardado = ''"
      />

      <div class="pie-decorativo" aria-hidden="true">
        <span></span>
        <Icono nombre="corazon" :tamano="18" :trazo="1.4" />
        <span></span>
      </div>
    </MarcoDecorativo>
  </div>
</template>

<style scoped>
.vista :deep(.encabezado__ramo) {
  top: 4px;
  right: -52px;
  width: clamp(150px, 17vw, 205px);
  opacity: 0.9;
}

@media (max-width: 900px) {
  .vista :deep(.encabezado__ramo) {
    top: 0;
    right: -34px;
    width: 150px;
  }
}
</style>
