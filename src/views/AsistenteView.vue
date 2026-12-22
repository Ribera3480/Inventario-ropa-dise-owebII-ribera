<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import EncabezadoDecorativo from '../components/EncabezadoDecorativo.vue'
import Icono from '../components/Icono.vue'
import MarcoDecorativo from '../components/MarcoDecorativo.vue'
import { useNotificacion } from '../composables/useNotificacion.js'
import { enviarMensajeIA, obtenerEstadoIA } from '../services/api.js'
import { formatearEntero, formatearNumero } from '../utils/formato.js'

const router = useRouter()
const { notificar } = useNotificacion()

const MAX_CARACTERES = 500

const PREGUNTAS = [
  '¿Qué prendas tienen pocas existencias?',
  '¿Qué debo reponer y cuánto cuesta?',
  '¿Hay prendas agotadas?',
  '¿Cuántas prendas hay y cuál es el valor del inventario?',
]

const BIENVENIDA =
  'Hola, soy tu asistente de inventario. Puedo ayudarte a revisar existencias, detectar prendas con pocas unidades, saber qué conviene reponer y estimar cuánto costaría, usando únicamente los datos reales de tu inventario.'

let siguienteId = 1

function crearBienvenida() {
  return {
    id: siguienteId++,
    rol: 'assistant',
    contenido: BIENVENIDA,
    contexto: null,
    detalle: null,
    aviso: '',
    generadoPor: '',
    modelo: '',
    bienvenida: true,
  }
}

const mensajes = ref([crearBienvenida()])
const pregunta = ref('')
const enviando = ref(false)
const error = ref('')
const ultimaPregunta = ref('')
const areaMensajes = ref(null)
const campo = ref(null)

const estado = ref({ cargando: true, disponible: false, modelo: '', error: '' })

const puedeEnviar = computed(() => pregunta.value.trim().length > 0 && !enviando.value)

const claseEstado = computed(() => {
  if (estado.value.cargando) return 'asistente__estado--cargando'
  return estado.value.disponible
    ? 'asistente__estado--disponible'
    : 'asistente__estado--error'
})

function desplazarAlFinal() {
  nextTick(() => {
    const area = areaMensajes.value
    if (area) area.scrollTop = area.scrollHeight
  })
}

async function comprobarEstado() {
  estado.value = { cargando: true, disponible: false, modelo: '', error: '' }
  try {
    const datos = await obtenerEstadoIA()
    estado.value = {
      cargando: false,
      disponible: Boolean(datos?.disponible),
      modelo: datos?.modelo || '',
      error: datos?.error || '',
    }
  } catch (fallo) {
    estado.value = {
      cargando: false,
      disponible: false,
      modelo: '',
      error: fallo?.message || 'No se pudo comprobar el estado de Ollama.',
    }
  }
}

function historialReciente() {
  return mensajes.value
    .filter((mensaje) => !mensaje.bienvenida)
    .slice(-6)
    .map((mensaje) => ({ role: mensaje.rol, content: mensaje.contenido }))
}

async function enviar(texto = pregunta.value) {
  const contenido = String(texto ?? '').trim()
  if (!contenido || enviando.value) return
  if (contenido.length > MAX_CARACTERES) {
    error.value = `La pregunta no puede superar los ${MAX_CARACTERES} caracteres.`
    return
  }

  error.value = ''
  ultimaPregunta.value = contenido
  const historial = historialReciente()

  mensajes.value.push({
    id: siguienteId++,
    rol: 'user',
    contenido,
    contexto: null,
    detalle: null,
    aviso: '',
    generadoPor: '',
    modelo: '',
  })
  pregunta.value = ''
  enviando.value = true
  desplazarAlFinal()

  try {
    const datos = await enviarMensajeIA({ mensaje: contenido, historial })
    mensajes.value.push({
      id: siguienteId++,
      rol: 'assistant',
      contenido: datos.respuesta,
      contexto: datos.contexto || null,
      detalle: datos.detalle || null,
      aviso: datos.aviso || '',
      generadoPor: datos.generadoPor || '',
      modelo: datos.modelo || '',
    })
  } catch (fallo) {
    error.value =
      fallo?.message || 'No se pudo obtener la respuesta del asistente. Inténtalo nuevamente.'
  } finally {
    enviando.value = false
    desplazarAlFinal()
    nextTick(() => campo.value?.focus())
  }
}

function reintentar() {
  if (enviando.value || !ultimaPregunta.value) return
  const ultimo = mensajes.value[mensajes.value.length - 1]
  if (ultimo?.rol === 'user' && ultimo.contenido === ultimaPregunta.value) {
    mensajes.value.pop()
  }
  enviar(ultimaPregunta.value)
}

function limpiar() {
  if (enviando.value) return
  mensajes.value = [crearBienvenida()]
  error.value = ''
  ultimaPregunta.value = ''
  pregunta.value = ''
  notificar('Conversación borrada.', 'info')
  nextTick(() => campo.value?.focus())
}

function alPresionarTecla(evento) {
  if (evento.key === 'Enter' && !evento.shiftKey) {
    evento.preventDefault()
    enviar()
  }
}

function irSugerencias() {
  router.push({ name: 'sugerencias' })
}

function volver() {
  router.push({ name: 'inventario' })
}

onMounted(() => {
  comprobarEstado()
})
</script>

<template>
  <div class="vista">
    <MarcoDecorativo ancho="medio">
      <EncabezadoDecorativo
        script="tu asistente"
        titulo="IA"
        subtitulo="CONSULTAS SOBRE EL INVENTARIO"
        icono-divisor="chispa"
        compacto
      />

      <section class="asistente" aria-label="Asistente de inventario con IA local">
        <p class="asistente__intro">
          Pregunta por las existencias, las prendas con pocas unidades, lo que conviene reponer y
          cuánto costaría. Las respuestas se apoyan en los datos reales de tu inventario y se
          generan en este equipo con Ollama, sin servicios en la nube.
        </p>

        <div
          class="asistente__estado"
          :class="claseEstado"
          role="status"
          aria-live="polite"
        >
          <span class="asistente__punto" aria-hidden="true"></span>
          <span v-if="estado.cargando">Comprobando la IA local…</span>
          <span v-else-if="estado.disponible">
            IA local lista · <strong>{{ estado.modelo }}</strong>
          </span>
          <span v-else>
            IA local no disponible<span v-if="estado.error">: {{ estado.error }}</span>
          </span>
          <button
            v-if="!estado.cargando && !estado.disponible"
            type="button"
            class="asistente__reintentar"
            @click="comprobarEstado"
          >
            Comprobar de nuevo
          </button>
        </div>

        <div class="chat" :aria-busy="enviando">
          <div
            ref="areaMensajes"
            class="chat__mensajes"
            role="log"
            aria-live="polite"
            aria-label="Conversación con el asistente"
          >
            <article
              v-for="mensaje in mensajes"
              :key="mensaje.id"
              class="mensaje"
              :class="`mensaje--${mensaje.rol}`"
            >
              <span class="mensaje__avatar" aria-hidden="true">
                <Icono
                  :nombre="mensaje.rol === 'user' ? 'usuario' : 'chispa'"
                  :tamano="15"
                  :trazo="1.7"
                />
              </span>
              <div class="mensaje__cuerpo">
                <span class="mensaje__autor">
                  {{ mensaje.rol === 'user' ? 'Tú' : 'Asistente' }}
                </span>
                <p class="mensaje__texto">{{ mensaje.contenido }}</p>

                <ul
                  v-if="mensaje.detalle?.tipo === 'reposicion' && mensaje.detalle.items.length"
                  class="mensaje__lista"
                  aria-label="Detalle calculado de reposición"
                >
                  <li
                    v-for="(item, indice) in mensaje.detalle.items"
                    :key="`${item.id}-${indice}`"
                    class="mensaje__item"
                  >
                    <span class="mensaje__item-nombre">
                      {{ item.modelo }} · {{ item.color }} · Talla {{ item.talla }}
                    </span>
                    <span class="mensaje__item-datos">
                      Existencia: {{ formatearEntero(item.existencia) }} · Reponer:
                      {{ formatearEntero(item.cantidadSugerida) }} · Costo est.: Bs
                      {{ formatearNumero(item.costoEstimado) }}
                    </span>
                  </li>
                  <li class="mensaje__item mensaje__item--total">
                    <span>
                      Total: {{ formatearEntero(mensaje.detalle.totalUnidades) }}
                      {{ mensaje.detalle.totalUnidades === 1 ? 'unidad' : 'unidades' }}
                    </span>
                    <span>
                      Costo estimado: Bs {{ formatearNumero(mensaje.detalle.costoEstimado) }}
                    </span>
                  </li>
                </ul>

                <ul
                  v-else-if="mensaje.detalle?.tipo === 'productos' && mensaje.detalle.items.length"
                  class="mensaje__lista"
                  aria-label="Detalle calculado de productos"
                >
                  <li
                    v-for="(item, indice) in mensaje.detalle.items"
                    :key="`${item.id}-${indice}`"
                    class="mensaje__item"
                  >
                    <span class="mensaje__item-nombre">
                      {{ item.modelo }} · {{ item.color }} · Talla {{ item.talla }}
                    </span>
                    <span class="mensaje__item-datos">
                      Existencia: {{ formatearEntero(item.existencia) }} · Precio: Bs
                      {{ formatearNumero(item.precio) }}
                    </span>
                  </li>
                </ul>

                <p v-if="mensaje.contexto" class="mensaje__contexto">
                  Datos consultados: {{ formatearEntero(mensaje.contexto.totalProductos) }}
                  productos · {{ formatearEntero(mensaje.contexto.totalPrendas) }} prendas · Bs
                  {{ formatearNumero(mensaje.contexto.valorInventario) }}
                </p>
                <p v-if="mensaje.generadoPor" class="mensaje__fuente">
                  {{
                    mensaje.generadoPor === 'ollama'
                      ? `Redactado por ${mensaje.modelo} en Ollama local; datos calculados por el sistema.`
                      : 'Respuesta calculada por el sistema; la IA local no pudo verificarse.'
                  }}
                </p>
                <p v-if="mensaje.aviso" class="mensaje__aviso">
                  <Icono nombre="alerta" :tamano="14" />
                  <span>{{ mensaje.aviso }}</span>
                </p>
              </div>
            </article>

            <article v-if="enviando" class="mensaje mensaje--assistant mensaje--pensando">
              <span class="mensaje__avatar" aria-hidden="true">
                <Icono nombre="chispa" :tamano="15" :trazo="1.7" />
              </span>
              <div class="mensaje__cuerpo">
                <span class="mensaje__autor">Asistente</span>
                <p class="mensaje__pensando">
                  <span class="chat__puntos" aria-hidden="true">
                    <i></i><i></i><i></i>
                  </span>
                  La IA local está pensando…
                </p>
                <p class="mensaje__nota">La primera respuesta puede tardar unos segundos.</p>
              </div>
            </article>
          </div>
        </div>

        <div v-if="error" class="asistente__error" role="alert">
          <Icono nombre="alerta" :tamano="18" />
          <div class="asistente__error-cuerpo">
            <p class="asistente__error-texto">{{ error }}</p>
            <button
              v-if="ultimaPregunta"
              type="button"
              class="boton boton--contorno boton--pequeno"
              :disabled="enviando"
              @click="reintentar"
            >
              <Icono nombre="actualizar" :tamano="15" />
              Reintentar
            </button>
          </div>
        </div>

        <div class="preguntas" aria-label="Preguntas sugeridas">
          <span class="preguntas__etiqueta">Preguntas de ejemplo</span>
          <div class="preguntas__lista">
            <button
              v-for="preguntaSugerida in PREGUNTAS"
              :key="preguntaSugerida"
              type="button"
              class="preguntas__boton"
              :disabled="enviando"
              @click="enviar(preguntaSugerida)"
            >
              {{ preguntaSugerida }}
            </button>
          </div>
        </div>

        <form class="chat__formulario" @submit.prevent="enviar()">
          <label for="pregunta-asistente" class="sr-only">
            Escribe tu pregunta para el asistente
          </label>
          <textarea
            id="pregunta-asistente"
            ref="campo"
            v-model="pregunta"
            class="chat__campo"
            rows="2"
            :maxlength="MAX_CARACTERES"
            placeholder="Pregunta por existencias, reposición o costos…"
            :disabled="enviando"
            aria-describedby="ayuda-pregunta"
            @keydown="alPresionarTecla"
          ></textarea>
          <div class="chat__pie">
            <span id="ayuda-pregunta" class="chat__ayuda">
              Enter para enviar · Mayús+Enter para nueva línea
            </span>
            <div class="chat__envio">
              <span class="chat__contador" aria-hidden="true">
                {{ pregunta.length }}/{{ MAX_CARACTERES }}
              </span>
              <button
                type="submit"
                class="boton boton--principal chat__boton"
                :disabled="!puedeEnviar"
              >
                <Icono nombre="enviar" :tamano="17" />
                {{ enviando ? 'Enviando…' : 'Enviar' }}
              </button>
            </div>
          </div>
        </form>

        <div class="asistente__acciones">
          <button
            type="button"
            class="boton boton--contorno boton--pequeno"
            @click="irSugerencias"
          >
            <Icono nombre="corazon" :tamano="16" />
            Ver sugerencias de compra
          </button>
          <button
            type="button"
            class="boton boton--contorno boton--pequeno"
            :disabled="enviando"
            @click="limpiar"
          >
            <Icono nombre="papelera" :tamano="16" />
            Limpiar conversación
          </button>
          <button
            type="button"
            class="boton boton--contorno boton--pequeno"
            @click="volver"
          >
            <Icono nombre="flecha-izq" :tamano="16" />
            Volver al inventario
          </button>
        </div>

        <p class="asistente__nota">
          <Icono nombre="hoja" :tamano="14" />
          Ollama y el modelo se ejecutan en tu equipo. El navegador solo se comunica con el
          backend; tus datos no se envían a ningún servicio en la nube.
        </p>

        <div class="pie-decorativo" aria-hidden="true">
          <span></span>
          <Icono nombre="corazon" :tamano="18" :trazo="1.4" />
          <span></span>
        </div>
      </section>
    </MarcoDecorativo>
  </div>
</template>

<style scoped>
.asistente {
  position: relative;
  z-index: 2;
  width: 100%;
  max-width: 860px;
  margin: 0 auto;
}

.asistente__intro {
  max-width: 640px;
  margin: 0 auto 0.9rem;
  font-size: 0.96rem;
  font-weight: 300;
  line-height: 1.6;
  color: #7b6450;
  text-align: center;
}

.asistente__estado {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  width: fit-content;
  max-width: 100%;
  margin: 0 auto 1rem;
  padding: 0.4rem 0.9rem;
  border: 1px solid var(--borde-suave);
  border-radius: 999px;
  background: rgba(253, 250, 244, 0.72);
  font-size: 0.76rem;
  font-weight: 400;
  line-height: 1.45;
  color: #6f5843;
  text-align: center;
}

.asistente__estado strong {
  font-weight: 600;
  color: var(--marron-oscuro);
}

.asistente__punto {
  flex: 0 0 auto;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--marron-claro);
  box-shadow: 0 0 0 3px rgba(180, 154, 120, 0.18);
}

.asistente__estado--cargando .asistente__punto {
  animation: pulso-estado 1.2s ease-in-out infinite;
}

.asistente__estado--disponible {
  border-color: rgba(108, 118, 80, 0.3);
  background: rgba(108, 118, 80, 0.08);
  color: #56613e;
}

.asistente__estado--disponible strong {
  color: #4c5737;
}

.asistente__estado--disponible .asistente__punto {
  background: var(--oliva);
  box-shadow: 0 0 0 3px rgba(108, 118, 80, 0.16);
}

.asistente__estado--error {
  border-color: rgba(165, 87, 59, 0.32);
  border-radius: 12px;
  background: rgba(165, 87, 59, 0.06);
  color: var(--terracota-oscuro);
}

.asistente__estado--error .asistente__punto {
  background: var(--terracota);
  box-shadow: 0 0 0 3px rgba(165, 87, 59, 0.14);
}

.asistente__reintentar {
  padding: 0;
  border: none;
  background: transparent;
  font-size: 0.74rem;
  font-weight: 500;
  color: inherit;
  text-decoration: underline;
  text-underline-offset: 2px;
  cursor: pointer;
}

.chat {
  border: 1px solid var(--borde);
  border-radius: 14px;
  background:
    linear-gradient(180deg, rgba(255, 253, 249, 0.82), rgba(249, 243, 234, 0.72));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.7),
    0 16px 32px -30px rgba(74, 52, 36, 0.65);
  overflow: hidden;
}

.chat__mensajes {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  min-height: 244px;
  max-height: min(56vh, 520px);
  padding: 1.05rem 1rem;
  overflow-y: auto;
  scrollbar-color: var(--marron-claro) transparent;
  scrollbar-width: thin;
}

.chat__mensajes::-webkit-scrollbar {
  width: 8px;
}

.chat__mensajes::-webkit-scrollbar-thumb {
  border: 2px solid transparent;
  border-radius: 999px;
  background: rgba(180, 154, 120, 0.65);
  background-clip: content-box;
}

.mensaje {
  display: flex;
  align-items: flex-start;
  gap: 0.55rem;
  max-width: 88%;
}

.mensaje--user {
  flex-direction: row-reverse;
  margin-left: auto;
}

.mensaje__avatar {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  margin-top: 0.1rem;
  border: 1px solid rgba(180, 154, 120, 0.5);
  border-radius: 50%;
  background: rgba(245, 238, 227, 0.9);
  color: #7a5f48;
}

.mensaje--user .mensaje__avatar {
  border-color: #8b6d52;
  background: linear-gradient(180deg, #a98d71 0%, #8f7257 100%);
  color: #fdf8f0;
}

.mensaje__cuerpo {
  min-width: 0;
  padding: 0.55rem 0.85rem 0.6rem;
  border: 1px solid var(--borde-suave);
  border-radius: 14px;
  border-top-left-radius: 4px;
  background: rgba(255, 253, 249, 0.82);
  box-shadow: 0 10px 20px -24px rgba(74, 52, 36, 0.7);
}

.mensaje--user .mensaje__cuerpo {
  border-color: var(--borde);
  border-top-left-radius: 14px;
  border-top-right-radius: 4px;
  background: linear-gradient(180deg, #f1e7d9 0%, #ebddca 100%);
}

.mensaje__autor {
  display: block;
  margin-bottom: 0.15rem;
  font-size: 0.62rem;
  font-weight: 500;
  letter-spacing: 0.15em;
  line-height: 1.4;
  color: #8b7157;
  text-transform: uppercase;
}

.mensaje__texto {
  font-family: var(--fuente-texto);
  font-size: 0.94rem;
  font-weight: 400;
  line-height: 1.55;
  color: #493525;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.mensaje__contexto {
  margin-top: 0.45rem;
  padding-top: 0.4rem;
  border-top: 1px dashed var(--borde-suave);
  font-size: 0.69rem;
  font-weight: 400;
  letter-spacing: 0.015em;
  line-height: 1.45;
  color: #8b7157;
}

.mensaje__lista {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  margin: 0.55rem 0 0;
  padding: 0.5rem 0 0;
  border-top: 1px dashed var(--borde-suave);
  list-style: none;
}

.mensaje__item {
  display: flex;
  flex-direction: column;
  gap: 0.08rem;
  padding: 0.38rem 0.55rem;
  border: 1px solid rgba(201, 181, 150, 0.55);
  border-radius: 8px;
  background: rgba(245, 238, 227, 0.6);
  font-size: 0.78rem;
  line-height: 1.4;
  color: #5d4637;
}

.mensaje__item-nombre {
  font-weight: 500;
  color: var(--marron-oscuro);
  overflow-wrap: anywhere;
}

.mensaje__item-datos {
  font-size: 0.72rem;
  font-weight: 300;
  font-variant-numeric: tabular-nums;
  color: #7b6450;
  overflow-wrap: anywhere;
}

.mensaje__item--total {
  flex-direction: row;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.25rem 0.75rem;
  border-color: rgba(135, 107, 82, 0.35);
  background: rgba(135, 107, 82, 0.1);
  font-weight: 500;
  color: var(--marron-oscuro);
  font-variant-numeric: tabular-nums;
}

.mensaje__fuente {
  margin-top: 0.35rem;
  font-size: 0.66rem;
  font-weight: 300;
  line-height: 1.4;
  color: #9b8874;
}

.mensaje__aviso {
  display: flex;
  align-items: flex-start;
  gap: 0.3rem;
  margin-top: 0.4rem;
  font-size: 0.72rem;
  line-height: 1.45;
  color: var(--terracota-oscuro);
}

.mensaje__aviso svg {
  flex: 0 0 auto;
  margin-top: 0.12rem;
}

.mensaje__pensando {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.9rem;
  color: #6f5843;
}

.chat__puntos {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.chat__puntos i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--marron-medio);
  animation: pulso-punto 1.1s ease-in-out infinite;
}

.chat__puntos i:nth-child(2) {
  animation-delay: 0.16s;
}

.chat__puntos i:nth-child(3) {
  animation-delay: 0.32s;
}

.mensaje__nota {
  margin-top: 0.2rem;
  font-size: 0.72rem;
  font-weight: 300;
  color: #8b7157;
}

.asistente__error {
  display: flex;
  align-items: flex-start;
  gap: 0.55rem;
  margin-top: 0.85rem;
  padding: 0.75rem 0.9rem;
  border: 1px solid rgba(165, 87, 59, 0.35);
  border-radius: 10px;
  background: rgba(165, 87, 59, 0.06);
  color: var(--terracota-oscuro);
}

.asistente__error > svg {
  flex: 0 0 auto;
  margin-top: 0.1rem;
}

.asistente__error-cuerpo {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.55rem;
  min-width: 0;
}

.asistente__error-texto {
  font-size: 0.85rem;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.preguntas {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  margin-top: 0.95rem;
}

.preguntas__etiqueta {
  font-size: 0.66rem;
  font-weight: 500;
  letter-spacing: 0.16em;
  color: #8b7157;
  text-transform: uppercase;
}

.preguntas__lista {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.preguntas__boton {
  padding: 0.34rem 0.8rem;
  border: 1px solid var(--borde);
  border-radius: 999px;
  background: rgba(253, 250, 244, 0.7);
  font-family: var(--fuente-texto);
  font-size: 0.78rem;
  font-weight: 400;
  line-height: 1.4;
  color: #6f5843;
  text-align: left;
  cursor: pointer;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease,
    color 0.18s ease;
}

.preguntas__boton:hover:not(:disabled) {
  border-color: var(--marron-claro);
  background: #f3e9db;
  color: var(--marron-oscuro);
}

.preguntas__boton:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.chat__formulario {
  margin-top: 0.95rem;
  padding: 0.55rem 0.75rem 0.55rem;
  border: 1px solid var(--borde);
  border-radius: 12px;
  background: rgba(254, 252, 248, 0.8);
  transition:
    border-color 0.18s ease,
    box-shadow 0.18s ease,
    background-color 0.18s ease;
}

.chat__formulario:hover {
  border-color: var(--marron-claro);
}

.chat__formulario:focus-within {
  border-color: var(--marron-medio);
  background: #fffdf9;
  box-shadow: 0 0 0 4px rgba(135, 107, 82, 0.14);
}

.chat__campo {
  display: block;
  width: 100%;
  min-height: 58px;
  max-height: 160px;
  padding: 0.25rem 0.2rem;
  border: none;
  background: transparent;
  color: var(--marron-oscuro);
  font-family: var(--fuente-texto);
  font-size: 0.96rem;
  line-height: 1.5;
  resize: vertical;
}

.chat__campo::placeholder {
  color: #a69682;
  font-weight: 300;
  opacity: 1;
}

.chat__campo:focus {
  outline: none;
}

.chat__campo:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.chat__pie {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem;
  margin-top: 0.3rem;
  padding-top: 0.45rem;
  border-top: 1px solid var(--borde-suave);
}

.chat__ayuda {
  font-size: 0.71rem;
  font-weight: 300;
  color: #8b7157;
}

.chat__envio {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  margin-left: auto;
}

.chat__contador {
  font-size: 0.71rem;
  color: #9b8874;
  font-variant-numeric: tabular-nums;
}

.chat__boton {
  min-height: 42px;
  padding: 0.45rem 1.1rem;
  font-size: 0.9rem;
}

.asistente__acciones {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.55rem;
  margin-top: 1.1rem;
}

.asistente__nota {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: 0.4rem;
  max-width: 640px;
  margin: 0.9rem auto 0;
  font-size: 0.74rem;
  font-weight: 300;
  line-height: 1.5;
  color: #8b7157;
  text-align: center;
}

.asistente__nota svg {
  flex: 0 0 auto;
  margin-top: 0.12rem;
}

@keyframes pulso-punto {
  0%,
  80%,
  100% {
    opacity: 0.35;
    transform: translateY(0);
  }

  40% {
    opacity: 1;
    transform: translateY(-2px);
  }
}

@keyframes pulso-estado {
  0%,
  100% {
    opacity: 0.45;
  }

  50% {
    opacity: 1;
  }
}

@media (max-width: 640px) {
  .asistente__estado {
    border-radius: 12px;
    font-size: 0.74rem;
  }

  .chat__mensajes {
    min-height: 210px;
    max-height: 58vh;
    padding: 0.85rem 0.7rem;
  }

  .mensaje {
    max-width: 94%;
  }

  .mensaje__avatar {
    width: 27px;
    height: 27px;
  }

  .chat__ayuda {
    display: none;
  }

  .asistente__acciones .boton {
    flex: 1 1 auto;
  }
}
</style>
