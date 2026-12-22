<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import EncabezadoDecorativo from '../components/EncabezadoDecorativo.vue'
import Icono from '../components/Icono.vue'
import MarcoDecorativo from '../components/MarcoDecorativo.vue'
import ResumenDatos from '../components/ResumenDatos.vue'
import { obtenerSugerencias, explicarSugerencias } from '../services/api.js'
import { formatearEntero, formatearNumero } from '../utils/formato.js'

const router = useRouter()

const umbral = ref(3)
const objetivo = ref(10)
const datos = ref(null)
const cargando = ref(false)
const error = ref('')

const explicacion = ref(null)
const cargandoExplicacion = ref(false)
const errorExplicacion = ref('')
const resumenCalculado = ref('')

let temporizador = null
let solicitudId = 0
let solicitudExplicacion = 0

function limpiarExplicacion() {
  solicitudExplicacion += 1
  explicacion.value = null
  cargandoExplicacion.value = false
  errorExplicacion.value = ''
  resumenCalculado.value = ''
}

function aEntero(valor) {
  if (valor === '' || valor === null || valor === undefined) return null
  const numero = Number(valor)
  return Number.isInteger(numero) ? numero : null
}

const umbralNumero = computed(() => aEntero(umbral.value))
const objetivoNumero = computed(() => aEntero(objetivo.value))

const parametrosValidos = computed(() => {
  if (umbralNumero.value === null || objetivoNumero.value === null) return false
  return umbralNumero.value >= 0 && objetivoNumero.value >= 1 && objetivoNumero.value > umbralNumero.value
})

const mensajeParametros = computed(() => {
  if (parametrosValidos.value) return ''
  if (umbralNumero.value === null || objetivoNumero.value === null) {
    return 'Escribe números enteros en ambos campos.'
  }
  if (umbralNumero.value < 0) return 'El umbral de pocas existencias no puede ser negativo.'
  if (objetivoNumero.value < 1) return 'El objetivo debe ser al menos 1 unidad.'
  return 'El objetivo debe ser mayor que el umbral de pocas existencias.'
})

const resumenSugerencias = computed(() => [
  { etiqueta: 'Prendas por reponer', valor: formatearEntero(datos.value?.totalProductos ?? 0) },
  { etiqueta: 'Unidades sugeridas', valor: formatearEntero(datos.value?.totalUnidades ?? 0) },
  { etiqueta: 'Costo est. (Bs)', valor: formatearNumero(datos.value?.costoEstimado ?? 0) },
])

async function cargar() {
  if (!parametrosValidos.value) return

  limpiarExplicacion()
  const idSolicitud = ++solicitudId
  cargando.value = true
  error.value = ''

  try {
    const respuesta = await obtenerSugerencias({
      umbral: umbralNumero.value,
      objetivo: objetivoNumero.value,
    })
    if (idSolicitud !== solicitudId) return
    datos.value = respuesta
  } catch (fallo) {
    if (idSolicitud !== solicitudId) return
    datos.value = null
    error.value = fallo?.message || 'No se pudieron calcular las sugerencias de compra.'
  } finally {
    if (idSolicitud === solicitudId) cargando.value = false
  }
}

function actualizarManual() {
  clearTimeout(temporizador)
  if (!parametrosValidos.value) return
  cargar()
}

async function pedirExplicacion() {
  if (!datos.value || cargandoExplicacion.value) return

  const idSolicitud = ++solicitudExplicacion
  cargandoExplicacion.value = true
  errorExplicacion.value = ''
  resumenCalculado.value = ''
  explicacion.value = null

  try {
    const respuesta = await explicarSugerencias({
      umbral: datos.value.umbral,
      objetivo: datos.value.objetivo,
    })
    if (idSolicitud !== solicitudExplicacion) return
    explicacion.value = respuesta
  } catch (fallo) {
    if (idSolicitud !== solicitudExplicacion) return
    errorExplicacion.value =
      fallo?.message || 'No se pudo generar la explicación con la IA local.'
    resumenCalculado.value = fallo?.resumen || ''
  } finally {
    if (idSolicitud === solicitudExplicacion) cargandoExplicacion.value = false
  }
}

function irAsistente() {
  router.push({ name: 'asistente' })
}

function volver() {
  router.push({ name: 'inventario' })
}

onMounted(() => {
  cargar()
})

watch([umbral, objetivo], () => {
  clearTimeout(temporizador)
  limpiarExplicacion()
  if (!parametrosValidos.value) {
    datos.value = null
    error.value = ''
    return
  }
  temporizador = setTimeout(() => {
    cargar()
  }, 350)
})

onBeforeUnmount(() => {
  clearTimeout(temporizador)
})
</script>

<template>
  <div class="vista">
    <MarcoDecorativo ancho="medio">
      <EncabezadoDecorativo
        script="sugerir"
        titulo="COMPRA"
        subtitulo="PRENDAS CON POCAS EXISTENCIAS"
        icono-divisor="corazon"
        compacto
      />

      <div class="sugerencias">
        <p class="sugerencias__intro">
          Revisa las prendas que necesitan reponerse según sus existencias actuales. Ajusta el
          umbral y el objetivo para calcular cuántas unidades conviene comprar.
        </p>

        <div class="reglas" aria-label="Criterios de la sugerencia de compra">
          <div class="campo">
            <label for="umbral-stock" class="campo__etiqueta">Pocas existencias (≤)</label>
            <input
              id="umbral-stock"
              v-model="umbral"
              class="campo__input reglas__input"
              type="number"
              inputmode="numeric"
              min="0"
              step="1"
            />
          </div>

          <div class="campo">
            <label for="objetivo-stock" class="campo__etiqueta">Reponer hasta</label>
            <input
              id="objetivo-stock"
              v-model="objetivo"
              class="campo__input reglas__input"
              type="number"
              inputmode="numeric"
              min="1"
              step="1"
            />
          </div>

          <button
            type="button"
            class="boton boton--contorno reglas__boton"
            :disabled="!parametrosValidos || cargando"
            @click="actualizarManual"
          >
            <Icono
              nombre="actualizar"
              :tamano="18"
              :class="{ 'icono-girando': cargando }"
            />
            Actualizar
          </button>
        </div>

        <p v-if="mensajeParametros" class="reglas__aviso" role="alert">
          <Icono nombre="alerta" :tamano="15" />
          <span>{{ mensajeParametros }}</span>
        </p>

        <template v-if="parametrosValidos">
          <div v-if="cargando && !datos" class="estado" role="status">
            <span class="cargador" aria-hidden="true"></span>
            <p class="estado__texto">Calculando sugerencias…</p>
          </div>

          <div v-else-if="error" class="estado estado--error" role="alert">
            <Icono nombre="alerta" :tamano="30" />
            <h2 class="estado__titulo">No se pudieron calcular las sugerencias</h2>
            <p class="estado__texto">{{ error }}</p>
            <button
              type="button"
              class="boton boton--contorno boton--pequeno"
              @click="actualizarManual"
            >
              <Icono nombre="actualizar" :tamano="16" />
              Reintentar
            </button>
          </div>

          <template v-else-if="datos">
            <ResumenDatos
              :elementos="resumenSugerencias"
              etiqueta-aria="Resumen de la sugerencia de compra"
            />

            <div v-if="datos.sugerencias.length === 0" class="estado estado--exito">
              <Icono nombre="check" :tamano="40" :trazo="1.5" />
              <h2 class="estado__titulo">Todo está bien abastecido</h2>
              <p class="estado__texto">
                Ninguna prenda tiene {{ datos.umbral }} o menos unidades. No necesitas reponer
                por ahora.
              </p>
            </div>

            <div v-else class="tabla-envoltura">
              <table class="tabla tabla--sugerencias">
                <caption class="sr-only">
                  Prendas recomendadas para reponer
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Modelo</th>
                    <th scope="col">Color</th>
                    <th scope="col">Talla</th>
                    <th scope="col">Precio (Bs)</th>
                    <th scope="col">Existencia</th>
                    <th scope="col">Reponer</th>
                    <th scope="col">Costo est. (Bs)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="item in datos.sugerencias" :key="item.id">
                    <td class="celda-modelo" data-label="Modelo">{{ item.modelo }}</td>
                    <td class="centro" data-label="Color">{{ item.color }}</td>
                    <td class="centro" data-label="Talla">{{ item.talla }}</td>
                    <td class="centro" data-label="Precio (Bs)">
                      {{ formatearNumero(item.precio) }}
                    </td>
                    <td class="centro" data-label="Existencia">
                      <span
                        class="etiqueta"
                        :class="item.existencia === 0 ? 'etiqueta--agotado' : 'etiqueta--bajo'"
                      >
                        {{ item.existencia }} ·
                        {{ item.existencia === 0 ? 'Agotado' : 'Bajo' }}
                      </span>
                    </td>
                    <td class="centro" data-label="Reponer">
                      <span class="cantidad-reponer">{{ item.cantidadSugerida }}</span>
                    </td>
                    <td class="centro" data-label="Costo est. (Bs)">
                      {{ formatearNumero(item.costoEstimado) }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <p v-if="datos.sugerencias.length > 0" class="sugerencias__nota">
              Sugerencia calculada para prendas con {{ datos.umbral }} o menos unidades,
              reponiendo hasta {{ datos.objetivo }} unidades por prenda.
            </p>

            <section class="explicacion" aria-labelledby="titulo-explicacion">
              <div class="explicacion__cabecera">
                <div>
                  <h2 id="titulo-explicacion" class="explicacion__titulo">
                    <Icono nombre="chispa" :tamano="18" :trazo="1.5" />
                    Explicación del asistente
                  </h2>
                  <p class="explicacion__ayuda">
                    Ollama redacta una explicación a partir de los cálculos de la tabla, sin
                    cambiar los productos, las cantidades ni los importes.
                  </p>
                </div>
                <button
                  type="button"
                  class="boton boton--contorno boton--pequeno explicacion__boton"
                  :disabled="cargandoExplicacion"
                  @click="pedirExplicacion"
                >
                  <Icono
                    :nombre="cargandoExplicacion ? 'actualizar' : 'chispa'"
                    :tamano="16"
                    :class="{ 'icono-girando': cargandoExplicacion }"
                  />
                  {{
                    cargandoExplicacion
                      ? 'Generando…'
                      : explicacion
                        ? 'Volver a explicar'
                        : 'Explicar con IA'
                  }}
                </button>
              </div>

              <div
                v-if="cargandoExplicacion"
                class="explicacion__cargando"
                role="status"
                aria-live="polite"
              >
                <span class="cargador" aria-hidden="true"></span>
                <p>
                  La IA local está redactando la explicación… Puede tardar unos segundos.
                </p>
              </div>

              <div v-else-if="errorExplicacion" class="explicacion__error" role="alert">
                <p>{{ errorExplicacion }}</p>
                <div v-if="resumenCalculado" class="explicacion__respaldo">
                  <p class="explicacion__respaldo-titulo">
                    Resumen calculado por el sistema (sin IA)
                  </p>
                  <p class="explicacion__texto">{{ resumenCalculado }}</p>
                </div>
                <button
                  type="button"
                  class="boton boton--contorno boton--pequeno"
                  @click="pedirExplicacion"
                >
                  <Icono nombre="actualizar" :tamano="15" />
                  Reintentar
                </button>
              </div>

              <template v-else-if="explicacion">
                <p class="explicacion__texto">{{ explicacion.explicacion }}</p>
                <p v-if="explicacion.aviso" class="explicacion__aviso" role="status">
                  <Icono nombre="alerta" :tamano="14" />
                  <span>{{ explicacion.aviso }}</span>
                </p>
                <p class="explicacion__fuente">
                  <template v-if="explicacion.generadoPor === 'ollama'">
                    Generado con {{ explicacion.modelo }} en Ollama local.
                  </template>
                  <template v-else>
                    Resumen calculado por el sistema; la IA local no pudo verificar su respuesta.
                  </template>
                  Los importes de la tabla son los datos oficiales.
                </p>
              </template>
            </section>
          </template>
        </template>

        <div class="sugerencias__pie">
          <button type="button" class="boton boton--contorno" @click="irAsistente">
            <Icono nombre="chispa" :tamano="18" />
            Preguntar al asistente
          </button>
          <button type="button" class="boton boton--contorno" @click="volver">
            <Icono nombre="flecha-izq" :tamano="18" />
            Volver al inventario
          </button>
        </div>

        <div class="pie-decorativo" aria-hidden="true">
          <span></span>
          <Icono nombre="corazon" :tamano="18" :trazo="1.4" />
          <span></span>
        </div>
      </div>
    </MarcoDecorativo>
  </div>
</template>

<style scoped>
.sugerencias {
  position: relative;
  z-index: 2;
  width: 100%;
  max-width: 880px;
  margin: 0 auto;
}

.sugerencias__intro {
  max-width: 620px;
  margin: 0 auto 1.15rem;
  font-size: 0.96rem;
  font-weight: 300;
  line-height: 1.6;
  color: #7b6450;
  text-align: center;
}

.reglas {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
  align-items: end;
  gap: 0.9rem;
  margin-bottom: 0.85rem;
  padding: 1rem 1.1rem 1.05rem;
  border: 1px solid var(--borde);
  border-radius: 12px;
  background: linear-gradient(180deg, rgba(245, 237, 225, 0.72), rgba(249, 243, 234, 0.62));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.6);
}

.reglas__input {
  height: 48px;
}

.reglas__boton {
  min-height: 48px;
  padding-inline: 1.2rem;
}

.reglas__aviso {
  display: flex;
  align-items: flex-start;
  gap: 0.45rem;
  margin: 0 0 0.9rem;
  padding: 0.55rem 0.75rem;
  border: 1px solid rgba(165, 87, 59, 0.28);
  border-radius: 8px;
  background: rgba(165, 87, 59, 0.06);
  font-size: 0.83rem;
  line-height: 1.45;
  color: var(--terracota-oscuro);
}

.reglas__aviso svg {
  flex: 0 0 auto;
  margin-top: 0.1rem;
}

.cantidad-reponer {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 2.1rem;
  padding: 0.14rem 0.55rem;
  border: 1px solid rgba(135, 107, 82, 0.2);
  border-radius: 999px;
  background: rgba(135, 107, 82, 0.11);
  color: var(--marron-oscuro);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.sugerencias__nota {
  margin: 0.8rem 0 0;
  font-size: 0.78rem;
  font-weight: 300;
  line-height: 1.5;
  color: #8a725b;
  text-align: center;
}

.explicacion {
  margin-top: 1.15rem;
  padding: 1rem 1.1rem 1.05rem;
  border: 1px solid var(--borde);
  border-radius: 12px;
  background: linear-gradient(180deg, rgba(245, 237, 225, 0.72), rgba(249, 243, 234, 0.62));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.6);
}

.explicacion__cabecera {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem 1rem;
}

.explicacion__titulo {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  font-family: var(--fuente-serif);
  font-size: 1.35rem;
  font-weight: 600;
  line-height: 1.25;
  color: var(--marron-oscuro);
}

.explicacion__titulo svg {
  flex: 0 0 auto;
  color: var(--marron-claro);
}

.explicacion__ayuda {
  max-width: 520px;
  margin-top: 0.2rem;
  font-size: 0.82rem;
  font-weight: 300;
  line-height: 1.5;
  color: #806a54;
}

.explicacion__boton {
  flex: 0 0 auto;
}

.explicacion__cargando {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  margin-top: 0.85rem;
  font-size: 0.88rem;
  line-height: 1.5;
  color: #7b6450;
}

.explicacion__cargando .cargador {
  flex: 0 0 auto;
  width: 26px;
  height: 26px;
}

.explicacion__texto {
  margin-top: 0.8rem;
  font-size: 0.95rem;
  line-height: 1.65;
  color: #4a3627;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.explicacion__aviso {
  display: flex;
  align-items: flex-start;
  gap: 0.35rem;
  margin-top: 0.6rem;
  font-size: 0.78rem;
  line-height: 1.5;
  color: var(--terracota-oscuro);
}

.explicacion__aviso svg {
  flex: 0 0 auto;
  margin-top: 0.12rem;
}

.explicacion__fuente {
  margin-top: 0.65rem;
  padding-top: 0.55rem;
  border-top: 1px dashed var(--borde-suave);
  font-size: 0.72rem;
  font-weight: 300;
  line-height: 1.5;
  color: #8b7157;
}

.explicacion__error {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.6rem;
  margin-top: 0.85rem;
  padding: 0.75rem 0.85rem;
  border: 1px solid rgba(165, 87, 59, 0.35);
  border-radius: 10px;
  background: rgba(165, 87, 59, 0.06);
  font-size: 0.86rem;
  line-height: 1.5;
  color: var(--terracota-oscuro);
}

.explicacion__error > p {
  overflow-wrap: anywhere;
}

.explicacion__respaldo {
  width: 100%;
  padding-top: 0.65rem;
  border-top: 1px dashed rgba(165, 87, 59, 0.3);
  color: #5d4637;
}

.explicacion__respaldo-titulo {
  margin-bottom: 0.3rem;
  font-size: 0.7rem;
  font-weight: 500;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #8b7157;
}

.explicacion__respaldo .explicacion__texto {
  margin-top: 0;
  color: #5d4637;
}

.sugerencias__pie {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.65rem;
  margin-top: 1.4rem;
}

@media (max-width: 640px) {
  .reglas {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }

  .reglas__boton {
    grid-column: 1 / -1;
  }

  .explicacion__boton {
    width: 100%;
  }
}

@media (max-width: 430px) {
  .reglas {
    grid-template-columns: 1fr;
  }

  .reglas__boton {
    grid-column: auto;
  }
}
</style>
