<script setup>
import Icono from './Icono.vue'

defineProps({
  tamanoIcono: {
    type: [Number, String],
    default: 34,
  },
})
</script>

<template>
  <div class="cinta" aria-hidden="true">
    <Icono nombre="bolsa" :tamano="tamanoIcono" :trazo="1.4" />
  </div>
</template>

<style scoped>
.cinta {
  position: absolute;
  top: -10px;
  left: clamp(1.2rem, 5vw, 4.2rem);
  z-index: 5;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  width: 84px;
  height: 148px;
  padding-top: 30px;
  color: #fbf3e7;
  background: linear-gradient(180deg, #b7a28b 0%, #a48d75 55%, #97806a 100%);
  clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%);
  filter: drop-shadow(0 10px 12px rgba(72, 51, 34, 0.22));
  pointer-events: none;
}

.cinta::before {
  content: '';
  position: absolute;
  top: 5px;
  right: 6px;
  left: 6px;
  height: 1px;
  background: rgba(255, 250, 240, 0.3);
}

.cinta svg {
  opacity: 0.95;
}

@media (max-width: 640px) {
  .cinta {
    top: -7px;
    left: 0.85rem;
    width: 62px;
    height: 112px;
    padding-top: 20px;
  }

  .cinta svg {
    width: 26px;
    height: 26px;
  }
}

@media (max-width: 470px) {
  .cinta {
    display: none;
  }
}
</style>
