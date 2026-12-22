<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import Icono from './Icono.vue'

const props = defineProps({
  producto: {
    type: Object,
    default: null,
  },
  eliminando: {
    type: Boolean,
    default: false,
  },
  error: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['confirmar', 'cancelar'])

const btnCancelar = ref(null)
let overflowAnterior = ''

watch(
  () => props.producto,
  async (producto) => {
    if (producto) {
      overflowAnterior = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      await nextTick()
      btnCancelar.value?.focus()
    } else {
      document.body.style.overflow = overflowAnterior || ''
    }
  },
)

onBeforeUnmount(() => {
  document.body.style.overflow = overflowAnterior || ''
})

function cerrar() {
  if (props.eliminando) return
  emit('cancelar')
}

function confirmar() {
  if (props.eliminando) return
  emit('confirmar')
}
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="producto"
        class="modal-fondo"
        role="presentation"
        @click.self="cerrar"
        @keydown.esc.stop="cerrar"
      >
        <div
          class="modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-eliminar"
          aria-describedby="descripcion-eliminar"
        >
          <button
            type="button"
            class="modal__cerrar"
            aria-label="Cerrar confirmación"
            :disabled="eliminando"
            @click="cerrar"
          >
            <Icono nombre="cerrar" :tamano="16" />
          </button>

          <div class="modal__icono" aria-hidden="true">
            <Icono nombre="papelera" :tamano="26" :trazo="1.45" />
          </div>

          <h2 id="titulo-eliminar" class="modal__titulo">Eliminar prenda</h2>

          <p id="descripcion-eliminar" class="modal__texto">
            ¿Seguro que deseas eliminar
            <strong>{{ producto.modelo }}</strong>
            <span class="modal__detalle">
              Color {{ producto.color }} · Talla {{ producto.talla }} · Existencia
              {{ producto.existencia }}
            </span>
            Esta acción no se puede deshacer.
          </p>

          <p v-if="error" class="modal__error" role="alert">{{ error }}</p>

          <div class="modal__acciones">
            <button
              type="button"
              class="boton boton--peligro"
              :disabled="eliminando"
              @click="confirmar"
            >
              {{ eliminando ? 'Eliminando…' : 'Sí, eliminar' }}
            </button>
            <button
              ref="btnCancelar"
              type="button"
              class="boton boton--contorno"
              :disabled="eliminando"
              @click="cerrar"
            >
              Cancelar
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-fondo {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.25rem;
  background: rgba(55, 40, 27, 0.44);
  backdrop-filter: blur(4px);
}

.modal {
  position: relative;
  width: min(100%, 470px);
  padding: 2.25rem 2rem 1.85rem;
  border: 1px solid var(--borde);
  border-radius: 14px;
  background: linear-gradient(160deg, #fdfaf4 0%, #f8f1e5 100%);
  box-shadow:
    0 34px 70px -24px rgba(45, 30, 18, 0.6),
    inset 0 0 0 4px rgba(255, 252, 247, 0.55);
  text-align: center;
}

.modal::before {
  content: '';
  position: absolute;
  top: 10px;
  right: 16px;
  left: 16px;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--borde), transparent);
}

.modal__cerrar {
  position: absolute;
  top: 0.85rem;
  right: 0.85rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 50%;
  background: transparent;
  color: #836b55;
  cursor: pointer;
  transition:
    background-color 0.18s ease,
    color 0.18s ease;
}

.modal__cerrar:hover:not(:disabled) {
  background: #f0e5d6;
  color: var(--marron-oscuro);
}

.modal__icono {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 62px;
  height: 62px;
  margin-bottom: 0.9rem;
  border: 1px solid rgba(165, 87, 59, 0.26);
  border-radius: 50%;
  background: rgba(165, 87, 59, 0.09);
  color: var(--terracota);
}

.modal__titulo {
  margin-bottom: 0.65rem;
  font-family: var(--fuente-serif);
  font-size: 2rem;
  font-weight: 600;
  line-height: 1.15;
  color: var(--marron-oscuro);
}

.modal__texto {
  font-size: 0.97rem;
  font-weight: 300;
  line-height: 1.55;
  color: #6c5541;
}

.modal__texto strong {
  font-weight: 500;
  color: var(--marron-oscuro);
}

.modal__detalle {
  display: block;
  margin: 0.4rem 0;
  font-size: 0.86rem;
  font-weight: 400;
  letter-spacing: 0.02em;
  color: #8a7159;
}

.modal__error {
  margin-top: 0.85rem;
  padding: 0.55rem 0.75rem;
  border: 1px solid rgba(165, 87, 59, 0.28);
  border-radius: 8px;
  background: rgba(165, 87, 59, 0.08);
  font-size: 0.82rem;
  color: var(--terracota-oscuro);
}

.modal__acciones {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
  margin-top: 1.45rem;
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}

.modal-enter-active .modal,
.modal-leave-active .modal {
  transition:
    transform 0.22s ease,
    opacity 0.22s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-from .modal,
.modal-leave-to .modal {
  opacity: 0;
  transform: translateY(12px) scale(0.98);
}

@media (max-width: 440px) {
  .modal {
    padding: 2rem 1.25rem 1.5rem;
  }

  .modal__acciones {
    grid-template-columns: 1fr;
  }
}
</style>
