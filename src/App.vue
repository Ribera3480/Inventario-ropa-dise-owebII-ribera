<script setup>
import ToastNotificacion from './components/ToastNotificacion.vue'
</script>

<template>
  <RouterView v-slot="{ Component }">
    <Transition name="pagina" mode="out-in">
      <component :is="Component" />
    </Transition>
  </RouterView>

  <ToastNotificacion />
</template>
