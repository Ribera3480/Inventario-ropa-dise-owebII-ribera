<script setup>
import CintaDecorativa from './CintaDecorativa.vue'
import EsquinaMarco from './EsquinaMarco.vue'
import SombrasHojas from './SombrasHojas.vue'

defineProps({
  ancho: {
    type: String,
    default: 'ancho',
  },
  cinta: {
    type: Boolean,
    default: true,
  },
})
</script>

<template>
  <div class="pagina">
    <SombrasHojas class="pagina__hojas" />

    <div class="marco" :class="`marco--${ancho}`">
      <CintaDecorativa v-if="cinta" />

      <div class="marco__interior">
        <div class="marco__fondo" aria-hidden="true">
          <SombrasHojas class="marco__hojas" />
        </div>
        <div class="marco__contenido">
          <slot />
        </div>
      </div>

      <EsquinaMarco class="esquina esquina--tl" />
      <EsquinaMarco class="esquina esquina--tr" />
      <EsquinaMarco class="esquina esquina--br" />
      <EsquinaMarco class="esquina esquina--bl" />
    </div>
  </div>
</template>

<style scoped>
.pagina {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: clamp(1rem, 2.6vw, 2.2rem) clamp(0.85rem, 2.8vw, 2.5rem);
  overflow-x: clip;
}

.pagina__hojas {
  z-index: 0;
  opacity: 0.9;
}

.marco {
  position: relative;
  z-index: 1;
  width: 100%;
  padding: 14px;
  border: 1px solid rgba(153, 126, 92, 0.55);
  border-radius: 9px;
  background: rgba(253, 250, 244, 0.55);
  box-shadow:
    0 30px 70px -42px rgba(72, 51, 34, 0.6),
    inset 0 0 0 1px rgba(255, 255, 255, 0.35);
}

.marco--ancho {
  max-width: 1180px;
}

.marco--angosto {
  max-width: 780px;
}

.marco--medio {
  max-width: 1020px;
}

.marco__interior {
  position: relative;
  border: 1px solid rgba(180, 154, 120, 0.7);
  border-radius: 6px;
  background: linear-gradient(155deg, #fdfaf4 0%, #fbf6ee 52%, #f7f0e4 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.8),
    0 1px 0 rgba(255, 255, 255, 0.5);
}

.marco__fondo {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: 5px;
  pointer-events: none;
}

.marco__hojas {
  opacity: 0.55;
}

.marco__contenido {
  position: relative;
  z-index: 1;
  padding: clamp(1.6rem, 4vw, 3rem) clamp(1.1rem, 4.6vw, 3.9rem)
    clamp(1.35rem, 2.6vw, 2rem);
}

.esquina {
  position: absolute;
  z-index: 2;
  width: 54px;
  height: 54px;
  color: var(--marron-claro);
  pointer-events: none;
}

.esquina--tl {
  top: 9px;
  left: 9px;
}

.esquina--tr {
  top: 9px;
  right: 9px;
  transform: rotate(90deg);
}

.esquina--br {
  right: 9px;
  bottom: 9px;
  transform: rotate(180deg);
}

.esquina--bl {
  bottom: 9px;
  left: 9px;
  transform: rotate(270deg);
}

@media (max-width: 640px) {
  .pagina {
    padding: 0.85rem 0.55rem 1.3rem;
  }

  .marco {
    padding: 9px;
  }

  .marco__contenido {
    padding: 1.55rem 0.95rem 1.35rem;
  }

  .esquina {
    width: 38px;
    height: 38px;
  }

  .esquina--tl {
    top: 4px;
    left: 4px;
  }

  .esquina--tr {
    top: 4px;
    right: 4px;
  }

  .esquina--br {
    right: 4px;
    bottom: 4px;
  }

  .esquina--bl {
    bottom: 4px;
    left: 4px;
  }
}
</style>
