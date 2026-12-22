import { ref } from 'vue'

const notificacion = ref(null)
let temporizador = null
let siguienteId = 0

function cerrarNotificacion() {
  clearTimeout(temporizador)
  notificacion.value = null
}

function notificar(mensaje, tipo = 'exito') {
  siguienteId += 1
  notificacion.value = { id: siguienteId, mensaje, tipo }
  clearTimeout(temporizador)
  temporizador = setTimeout(() => {
    notificacion.value = null
  }, 4200)
}

export function useNotificacion() {
  return { notificacion, notificar, cerrarNotificacion }
}
