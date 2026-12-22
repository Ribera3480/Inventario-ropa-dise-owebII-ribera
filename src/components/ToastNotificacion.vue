<script setup>
import Icono from './Icono.vue'
import { useNotificacion } from '../composables/useNotificacion.js'

const { notificacion, cerrarNotificacion } = useNotificacion()

function iconoPara(tipo) {
  if (tipo === 'peligro') return 'alerta'
  if (tipo === 'info') return 'hoja'
  return 'check'
}
</script>

<template>
  <Teleport to="body">
    <Transition name="toast">
      <div
        v-if="notificacion"
        :key="notificacion.id"
        class="toast"
        :class="`toast--${notificacion.tipo}`"
        role="status"
        aria-live="polite"
      >
        <span class="toast__icono" aria-hidden="true">
          <Icono :nombre="iconoPara(notificacion.tipo)" :tamano="17" :trazo="1.8" />
        </span>
        <p class="toast__mensaje">{{ notificacion.mensaje }}</p>
        <button
          type="button"
          class="toast__cerrar"
          aria-label="Cerrar aviso"
          @click="cerrarNotificacion"
        >
          <Icono nombre="cerrar" :tamano="15" />
        </button>
        <span class="toast__progreso" aria-hidden="true"></span>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.toast {
  position: fixed;
  top: 1.15rem;
  left: 50%;
  z-index: 1200;
  display: flex;
  align-items: flex-start;
  gap: 0.65rem;
  width: min(430px, calc(100vw - 2rem));
  padding: 0.78rem 0.8rem 0.82rem 0.8rem;
  border: 1px solid var(--borde);
  border-radius: 12px;
  background: rgba(254, 252, 247, 0.98);
  box-shadow:
    0 20px 44px -24px rgba(58, 40, 24, 0.65),
    inset 0 1px 0 rgba(255, 255, 255, 0.7);
  color: var(--marron-oscuro);
  transform: translateX(-50%);
  overflow: hidden;
}

.toast__icono {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: rgba(108, 118, 80, 0.13);
  color: var(--oliva);
}

.toast--peligro .toast__icono {
  background: rgba(165, 87, 59, 0.12);
  color: var(--terracota);
}

.toast--info .toast__icono {
  background: rgba(180, 154, 120, 0.18);
  color: var(--marron-medio);
}

.toast__mensaje {
  flex: 1;
  padding-top: 0.25rem;
  font-size: 0.92rem;
  font-weight: 400;
  line-height: 1.42;
}

.toast__cerrar {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: #8b735d;
  cursor: pointer;
  transition:
    background-color 0.18s ease,
    color 0.18s ease;
}

.toast__cerrar:hover {
  background: #f0e5d6;
  color: var(--marron-oscuro);
}

.toast__progreso {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 2px;
  background: var(--oliva);
  opacity: 0.65;
  transform-origin: left center;
  animation: progreso-toast 4.2s linear forwards;
}

.toast--peligro .toast__progreso {
  background: var(--terracota);
}

.toast--info .toast__progreso {
  background: var(--marron-claro);
}

@keyframes progreso-toast {
  from {
    transform: scaleX(1);
  }
  to {
    transform: scaleX(0);
  }
}

.toast-enter-active,
.toast-leave-active {
  transition:
    opacity 0.24s ease,
    transform 0.24s ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translate(-50%, -12px);
}
</style>
