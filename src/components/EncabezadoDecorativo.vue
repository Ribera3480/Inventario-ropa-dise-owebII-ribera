<script setup>
import Icono from './Icono.vue'
import RamoSeco from './RamoSeco.vue'

defineProps({
  script: {
    type: String,
    default: '',
  },
  titulo: {
    type: String,
    required: true,
  },
  subtitulo: {
    type: String,
    default: '',
  },
  iconoDivisor: {
    type: String,
    default: 'corazon',
  },
  ramo: {
    type: Boolean,
    default: true,
  },
  compacto: {
    type: Boolean,
    default: false,
  },
})
</script>

<template>
  <header class="encabezado" :class="{ 'encabezado--compacto': compacto }">
    <RamoSeco v-if="ramo" class="encabezado__ramo" />

    <div class="encabezado__centro">
      <p v-if="script" class="encabezado__script">{{ script }}</p>
      <h1 class="encabezado__titulo">{{ titulo }}</h1>

      <div class="encabezado__divisor" aria-hidden="true">
        <span></span>
        <Icono
          :nombre="iconoDivisor"
          :tamano="iconoDivisor === 'chispa' ? 22 : 18"
          :trazo="1.4"
        />
        <span></span>
      </div>

      <p v-if="subtitulo" class="encabezado__subtitulo">{{ subtitulo }}</p>
    </div>
  </header>
</template>

<style scoped>
.encabezado {
  position: relative;
  margin-bottom: 1.5rem;
  padding-top: 0.25rem;
  text-align: center;
}

.encabezado__centro {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.encabezado__script {
  margin-bottom: -0.35rem;
  font-family: var(--fuente-script);
  font-size: clamp(2.5rem, 5.2vw, 3.85rem);
  line-height: 1;
  color: #7d6249;
  transform: rotate(-4deg);
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.65);
}

.encabezado__titulo {
  padding-left: 0.17em;
  font-family: var(--fuente-titulo);
  font-size: clamp(3.1rem, 8vw, 5.7rem);
  font-weight: 600;
  line-height: 0.95;
  letter-spacing: 0.17em;
  color: #463224;
  text-transform: uppercase;
}

.encabezado__divisor {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.8rem;
  width: min(330px, 74%);
  margin-top: 0.7rem;
  color: var(--marron-claro);
}

.encabezado__divisor span {
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--marron-claro));
  opacity: 0.85;
}

.encabezado__divisor span:last-child {
  background: linear-gradient(90deg, var(--marron-claro), transparent);
}

.encabezado__divisor svg {
  flex: 0 0 auto;
}

.encabezado__subtitulo {
  margin-top: 0.7rem;
  font-size: 0.76rem;
  font-weight: 500;
  letter-spacing: 0.24em;
  color: #7b6047;
  text-transform: uppercase;
}

.encabezado__ramo {
  position: absolute;
  top: -18px;
  right: -30px;
  z-index: 1;
  width: clamp(150px, 20vw, 225px);
  height: auto;
  opacity: 0.95;
  transform: rotate(5deg);
  pointer-events: none;
}

.encabezado--compacto {
  margin-bottom: 1.35rem;
}

.encabezado--compacto .encabezado__titulo {
  font-size: clamp(2.75rem, 7vw, 4.5rem);
}

.encabezado--compacto .encabezado__script {
  font-size: clamp(2.3rem, 5vw, 3.4rem);
}

@media (max-width: 900px) {
  .encabezado__ramo {
    top: -6px;
    right: -20px;
    width: 140px;
    opacity: 0.78;
  }
}

@media (max-width: 680px) {
  .encabezado__ramo {
    display: none;
  }

  .encabezado {
    margin-bottom: 1.2rem;
  }
}
</style>
