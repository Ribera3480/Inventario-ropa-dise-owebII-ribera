<script setup>
import { computed, reactive, ref, watch } from 'vue'
import Icono from './Icono.vue'

const props = defineProps({
  producto: {
    type: Object,
    default: null,
  },
  guardando: {
    type: Boolean,
    default: false,
  },
  errorServidor: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['guardar', 'cancelar', 'cambio'])

const LIMITES = {
  modelo: 80,
  color: 40,
  talla: 20,
}
const MAX_PRECIO = 1_000_000_000
const MAX_EXISTENCIA = 1_000_000

const formularioVacio = () => ({
  modelo: '',
  color: '',
  talla: '',
  precio: '',
  existencia: '',
})

const form = reactive(formularioVacio())
const errores = reactive({})
const enviado = ref(false)

const modeloRef = ref(null)
const colorRef = ref(null)
const tallaRef = ref(null)
const precioRef = ref(null)
const existenciaRef = ref(null)

const refsPorCampo = {
  modelo: modeloRef,
  color: colorRef,
  talla: tallaRef,
  precio: precioRef,
  existencia: existenciaRef,
}

const esEdicion = computed(() => Boolean(props.producto))

function limpiarErrores() {
  Object.keys(errores).forEach((clave) => {
    delete errores[clave]
  })
}

function validar() {
  limpiarErrores()

  const modelo = form.modelo.trim()
  const color = form.color.trim()
  const talla = form.talla.trim()

  if (!modelo) {
    errores.modelo = 'Modelo es obligatorio.'
  } else if (modelo.length > LIMITES.modelo) {
    errores.modelo = `Modelo no puede superar los ${LIMITES.modelo} caracteres.`
  }

  if (!color) {
    errores.color = 'Color es obligatorio.'
  } else if (color.length > LIMITES.color) {
    errores.color = `Color no puede superar los ${LIMITES.color} caracteres.`
  }

  if (!talla) {
    errores.talla = 'Talla es obligatoria.'
  } else if (talla.length > LIMITES.talla) {
    errores.talla = `Talla no puede superar los ${LIMITES.talla} caracteres.`
  }

  const precioTexto = String(form.precio ?? '').trim()
  if (precioTexto === '') {
    errores.precio = 'El precio es obligatorio.'
  } else {
    const precio = Number(precioTexto)
    if (!Number.isFinite(precio)) {
      errores.precio = 'El precio debe ser un número.'
    } else if (precio < 0) {
      errores.precio = 'El precio no puede ser negativo.'
    } else if (precio > MAX_PRECIO) {
      errores.precio = 'El precio es demasiado alto.'
    }
  }

  const existenciaTexto = String(form.existencia ?? '').trim()
  if (existenciaTexto === '') {
    errores.existencia = 'La existencia es obligatoria.'
  } else {
    const existencia = Number(existenciaTexto)
    if (!Number.isFinite(existencia) || !Number.isInteger(existencia)) {
      errores.existencia = 'La existencia debe ser un número entero.'
    } else if (existencia < 0) {
      errores.existencia = 'La existencia no puede ser negativa.'
    } else if (existencia > MAX_EXISTENCIA) {
      errores.existencia = 'La existencia es demasiado alta.'
    }
  }

  return Object.keys(errores).length === 0
}

function enfocarPrimerError() {
  const primerCampo = ['modelo', 'color', 'talla', 'precio', 'existencia'].find(
    (campo) => errores[campo],
  )
  if (primerCampo) {
    refsPorCampo[primerCampo].value?.focus()
  }
}

function alEscribir() {
  emit('cambio')
  if (enviado.value) validar()
}

function enviar() {
  if (props.guardando) return
  enviado.value = true
  if (!validar()) {
    enfocarPrimerError()
    return
  }

  emit('guardar', {
    modelo: form.modelo.trim(),
    color: form.color.trim(),
    talla: form.talla.trim(),
    precio: Number(form.precio),
    existencia: Number(form.existencia),
  })
}

function cancelar() {
  if (props.guardando) return
  emit('cancelar')
}

watch(
  () => props.producto,
  (producto) => {
    enviado.value = false
    limpiarErrores()

    if (producto) {
      Object.assign(form, {
        modelo: producto.modelo ?? '',
        color: producto.color ?? '',
        talla: producto.talla ?? '',
        precio:
          producto.precio !== undefined && producto.precio !== null
            ? String(producto.precio)
            : '',
        existencia:
          producto.existencia !== undefined && producto.existencia !== null
            ? String(producto.existencia)
            : '',
      })
    } else {
      Object.assign(form, formularioVacio())
    }
  },
  { immediate: true },
)
</script>

<template>
  <form
    class="formulario-producto"
    novalidate
    @submit.prevent="enviar"
    @input="alEscribir"
  >
    <div class="campo" :class="{ 'campo--invalido': errores.modelo }">
      <label for="producto-modelo" class="campo__etiqueta">
        Modelo
        <Icono nombre="chispa" :tamano="14" class="campo__chispa" />
      </label>
      <input
        id="producto-modelo"
        ref="modeloRef"
        v-model="form.modelo"
        class="campo__input"
        type="text"
        maxlength="80"
        autocomplete="off"
        placeholder="Escribir modelo del producto..."
        :aria-invalid="Boolean(errores.modelo)"
        :aria-describedby="errores.modelo ? 'error-modelo' : undefined"
      />
      <p v-if="errores.modelo" id="error-modelo" class="campo__error">
        {{ errores.modelo }}
      </p>
    </div>

    <div class="campo" :class="{ 'campo--invalido': errores.color }">
      <label for="producto-color" class="campo__etiqueta">Color</label>
      <input
        id="producto-color"
        ref="colorRef"
        v-model="form.color"
        class="campo__input"
        type="text"
        maxlength="40"
        autocomplete="off"
        placeholder="Escribir color..."
        :aria-invalid="Boolean(errores.color)"
        :aria-describedby="errores.color ? 'error-color' : undefined"
      />
      <p v-if="errores.color" id="error-color" class="campo__error">
        {{ errores.color }}
      </p>
    </div>

    <div class="campo" :class="{ 'campo--invalido': errores.talla }">
      <label for="producto-talla" class="campo__etiqueta">Talla</label>
      <input
        id="producto-talla"
        ref="tallaRef"
        v-model="form.talla"
        class="campo__input"
        type="text"
        maxlength="20"
        autocomplete="off"
        placeholder="Escribir talla..."
        :aria-invalid="Boolean(errores.talla)"
        :aria-describedby="errores.talla ? 'error-talla' : undefined"
      />
      <p v-if="errores.talla" id="error-talla" class="campo__error">
        {{ errores.talla }}
      </p>
    </div>

    <div class="campo" :class="{ 'campo--invalido': errores.precio }">
      <label for="producto-precio" class="campo__etiqueta">Precio (Bs)</label>
      <div class="campo__con-sufijo">
        <input
          id="producto-precio"
          ref="precioRef"
          v-model="form.precio"
          class="campo__input campo__input--sufijo"
          type="number"
          inputmode="decimal"
          min="0"
          step="0.01"
          placeholder="Ingresar precio..."
          :aria-invalid="Boolean(errores.precio)"
          :aria-describedby="errores.precio ? 'error-precio' : undefined"
        />
        <span class="campo__sufijo" aria-hidden="true">Bs</span>
      </div>
      <p v-if="errores.precio" id="error-precio" class="campo__error">
        {{ errores.precio }}
      </p>
    </div>

    <div class="campo" :class="{ 'campo--invalido': errores.existencia }">
      <label for="producto-existencia" class="campo__etiqueta">
        Existencia o cantidad
      </label>
      <input
        id="producto-existencia"
        ref="existenciaRef"
        v-model="form.existencia"
        class="campo__input"
        type="number"
        inputmode="numeric"
        min="0"
        step="1"
        placeholder="Ingresar unidades / stock..."
        :aria-invalid="Boolean(errores.existencia)"
        :aria-describedby="errores.existencia ? 'error-existencia' : undefined"
      />
      <p v-if="errores.existencia" id="error-existencia" class="campo__error">
        {{ errores.existencia }}
      </p>
    </div>

    <p v-if="errorServidor" class="formulario-producto__error" role="alert">
      <Icono nombre="alerta" :tamano="17" />
      <span>{{ errorServidor }}</span>
    </p>

    <div class="formulario-producto__acciones">
      <button
        type="submit"
        class="boton boton--principal boton--mayusculas formulario-producto__guardar"
        :disabled="guardando"
      >
        <span>{{ guardando ? 'Guardando…' : esEdicion ? 'Guardar cambios' : 'Guardar producto' }}</span>
        <Icono
          v-if="!guardando"
          nombre="corazon"
          :tamano="15"
          :trazo="1.5"
          class="formulario-producto__corazon"
        />
      </button>
      <button
        type="button"
        class="boton boton--contorno boton--mayusculas formulario-producto__cancelar"
        :disabled="guardando"
        @click="cancelar"
      >
        Cancelar
      </button>
    </div>
  </form>
</template>

<style scoped>
.formulario-producto {
  position: relative;
  z-index: 3;
  display: flex;
  flex-direction: column;
  gap: 1.05rem;
  width: 100%;
  max-width: 610px;
  margin: 0 auto;
}

.formulario-producto__error {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  margin-top: 0.1rem;
  padding: 0.65rem 0.8rem;
  border: 1px solid rgba(165, 87, 59, 0.3);
  border-radius: 9px;
  background: rgba(165, 87, 59, 0.07);
  font-size: 0.86rem;
  line-height: 1.45;
  color: var(--terracota-oscuro);
}

.formulario-producto__error svg {
  flex: 0 0 auto;
  margin-top: 0.1rem;
}

.formulario-producto__acciones {
  display: grid;
  grid-template-columns: 1.08fr 1fr;
  gap: 0.95rem;
  margin-top: 0.55rem;
}

.formulario-producto__guardar,
.formulario-producto__cancelar {
  min-height: 54px;
  padding-inline: 0.85rem;
}

.formulario-producto__corazon {
  margin-top: -0.55rem;
  opacity: 0.9;
}

@media (max-width: 460px) {
  .formulario-producto__acciones {
    grid-template-columns: 1fr;
    gap: 0.65rem;
  }

  .formulario-producto__corazon {
    margin-top: 0;
  }
}
</style>
