<script setup>
import { useId } from 'vue'

const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
const idFiltro = `filtro-hojas-${uid}`
const idHoja = `hoja-${uid}`
</script>

<template>
  <svg
    class="sombras-hojas"
    viewBox="0 0 1200 900"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <filter :id="idFiltro" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="15" />
      </filter>
      <g :id="idHoja">
        <path d="M0 0C14-20 42-26 68-12 55 10 26 18 0 0Z" />
        <path d="M4 0C22-7 44-11 62-11" fill="none" stroke="#f4ecdf" stroke-width="1.2" opacity="0.4" />
      </g>
    </defs>

    <g :filter="`url(#${idFiltro})`" fill="#6d5841" opacity="0.2">
      <!-- Ramas superiores izquierdas -->
      <use :href="`#${idHoja}`" transform="translate(30 120) rotate(-28) scale(2.5)" />
      <use :href="`#${idHoja}`" transform="translate(110 55) rotate(16) scale(2.1)" />
      <use :href="`#${idHoja}`" transform="translate(18 235) rotate(8) scale(1.8)" />
      <use :href="`#${idHoja}`" transform="translate(150 170) rotate(46) scale(1.7)" />
      <use :href="`#${idHoja}`" transform="translate(250 35) rotate(-12) scale(1.45)" />
      <use :href="`#${idHoja}`" transform="translate(330 125) rotate(24) scale(1.15)" />

      <!-- Ramas inferiores derechas -->
      <use :href="`#${idHoja}`" transform="translate(1000 705) rotate(-32) scale(2.3)" />
      <use :href="`#${idHoja}`" transform="translate(915 790) rotate(14) scale(1.9)" />
      <use :href="`#${idHoja}`" transform="translate(1085 805) rotate(22) scale(1.75)" />
      <use :href="`#${idHoja}`" transform="translate(860 715) rotate(-58) scale(1.5)" />
      <use :href="`#${idHoja}`" transform="translate(1045 625) rotate(36) scale(1.45)" />

      <!-- Toques inferiores izquierdos -->
      <use :href="`#${idHoja}`" transform="translate(95 765) rotate(22) scale(1.65)" />
      <use :href="`#${idHoja}`" transform="translate(35 845) rotate(-18) scale(1.3)" />
    </g>
  </svg>
</template>

<style scoped>
.sombras-hojas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
