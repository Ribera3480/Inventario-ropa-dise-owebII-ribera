<script setup>
defineProps({
  nombre: {
    type: String,
    required: true,
  },
  tamano: {
    type: [Number, String],
    default: 20,
  },
  trazo: {
    type: [Number, String],
    default: 1.6,
  },
})
</script>

<template>
  <svg
    :width="tamano"
    :height="tamano"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    :stroke-width="trazo"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <template v-if="nombre === 'buscar'">
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </template>

    <template v-else-if="nombre === 'mas'">
      <path d="M12 5v14M5 12h14" />
    </template>

    <template v-else-if="nombre === 'lapiz'">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
      <path d="m14.5 5.5 4 4" />
    </template>

    <template v-else-if="nombre === 'papelera'">
      <path d="M4 7h16" />
      <path d="M10 11v6M14 11v6" />
      <path d="m6 7 1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12" />
      <path d="M9 7V4.5h6V7" />
    </template>

    <template v-else-if="nombre === 'bolsa'">
      <path d="M4.5 8h15l-1.3 12H5.8L4.5 8Z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" />
      <path
        d="M12 17.8c-.8-1.2-3.6-2.6-3.6-4.7 0-1.2.95-2.05 2.1-2.05.7 0 1.25.37 1.5.95.25-.58.8-.95 1.5-.95 1.15 0 2.1.85 2.1 2.05 0 2.1-2.8 3.5-3.6 4.7Z"
      />
    </template>

    <template v-else-if="nombre === 'corazon'">
      <path
        d="M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 0 0-7.1 7.1L12 21.5l8.8-8.8a5 5 0 0 0 0-7.1Z"
      />
    </template>

    <template v-else-if="nombre === 'chispa'">
      <path
        d="M11 2.5c.62 5.5 2.4 7.28 7.9 7.9-5.5.62-7.28 2.4-7.9 7.9-.62-5.5-2.4-7.28-7.9-7.9 5.5-.62 7.28-2.4 7.9-7.9Z"
        fill="currentColor"
        stroke="none"
      />
      <path
        d="M18.8 15.4c.24 2.1.96 2.82 3.1 3.05-2.14.24-2.86.96-3.1 3.05-.24-2.1-.96-2.82-3.1-3.05 2.14-.23 2.86-.95 3.1-3.05Z"
        fill="currentColor"
        stroke="none"
        opacity="0.72"
      />
    </template>

    <template v-else-if="nombre === 'angulo-abajo'">
      <path d="m6 9 6 6 6-6" />
    </template>

    <template v-else-if="nombre === 'flecha-izq'">
      <path d="M19 12H5" />
      <path d="m11 6-6 6 6 6" />
    </template>

    <template v-else-if="nombre === 'actualizar'">
      <path d="M20 11a8 8 0 0 0-14.3-4.3L4 8.5" />
      <path d="M4 4v4.5h4.5" />
      <path d="M4 13a8 8 0 0 0 14.3 4.3L20 15.5" />
      <path d="M20 20v-4.5h-4.5" />
    </template>

    <template v-else-if="nombre === 'cerrar'">
      <path d="m6 6 12 12M18 6 6 18" />
    </template>

    <template v-else-if="nombre === 'check'">
      <path d="m5 12.5 4.5 4.5L19 7" />
    </template>

    <template v-else-if="nombre === 'alerta'">
      <path d="M12 3.5 2.5 20h19L12 3.5Z" />
      <path d="M12 10v4.5" />
      <circle cx="12" cy="17.2" r="0.7" fill="currentColor" stroke="none" />
    </template>

    <template v-else-if="nombre === 'etiqueta'">
      <path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3-8.7 8.7-8.3-8.3Z" />
      <circle cx="8.2" cy="8.2" r="1.2" />
    </template>

    <template v-else-if="nombre === 'hoja'">
      <path d="M5 19c0-8 4.5-13 14-14 0 9.5-5 14-13 14" />
      <path d="M5 19c3-5.5 6.8-8.5 11-10.5" />
    </template>

    <template v-else-if="nombre === 'usuario'">
      <circle cx="12" cy="8" r="3.6" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </template>

    <template v-else-if="nombre === 'enviar'">
      <path d="M21 3 10.5 13.5" />
      <path d="M21 3l-6.5 18-4-8.5L2 8.5 21 3Z" />
    </template>
  </svg>
</template>
