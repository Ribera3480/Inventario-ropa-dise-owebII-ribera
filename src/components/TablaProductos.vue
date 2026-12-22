<script setup>
import Icono from './Icono.vue'
import { formatearNumero } from '../utils/formato.js'

defineProps({
  productos: {
    type: Array,
    required: true,
  },
  totalProductos: {
    type: Number,
    default: 0,
  },
  hayBusqueda: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['editar', 'eliminar', 'agregar', 'limpiar'])

function estadoExistencia(producto) {
  if (producto.existencia <= 0) {
    return { texto: 'Agotado', clase: 'etiqueta--agotado' }
  }
  if (producto.existencia <= 3) {
    return { texto: 'Bajo', clase: 'etiqueta--bajo' }
  }
  return null
}

function descripcion(producto) {
  return `${producto.modelo} color ${producto.color}, talla ${producto.talla}`
}
</script>

<template>
  <div v-if="totalProductos === 0" class="estado">
    <Icono nombre="bolsa" :tamano="42" :trazo="1.25" />
    <h2 class="estado__titulo">Tu inventario está vacío</h2>
    <p class="estado__texto">
      Agrega tu primera prenda para empezar a llevar el control de modelos, colores, tallas,
      precios y existencias.
    </p>
    <button type="button" class="boton boton--principal boton--pequeno" @click="emit('agregar')">
      <Icono nombre="mas" :tamano="18" />
      Agregar primera prenda
    </button>
  </div>

  <div v-else-if="productos.length === 0" class="estado">
    <Icono nombre="buscar" :tamano="40" :trazo="1.25" />
    <h2 class="estado__titulo">Sin resultados</h2>
    <p class="estado__texto">
      No encontramos prendas que coincidan con tu búsqueda. Prueba con otro modelo, color o
      talla.
    </p>
    <button type="button" class="boton boton--contorno boton--pequeno" @click="emit('limpiar')">
      Limpiar búsqueda
    </button>
  </div>

  <div v-else class="tabla-envoltura">
    <table class="tabla tabla--inventario">
      <caption class="sr-only">
        Listado de prendas del inventario
      </caption>
      <thead>
        <tr>
          <th scope="col">Modelo</th>
          <th scope="col">Color</th>
          <th scope="col">Talla</th>
          <th scope="col">Precio (Bs)</th>
          <th scope="col">Existencia</th>
          <th scope="col">Acciones</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="producto in productos" :key="producto.id">
          <td class="celda-modelo" data-label="Modelo">{{ producto.modelo }}</td>
          <td class="centro" data-label="Color">{{ producto.color }}</td>
          <td class="centro" data-label="Talla">{{ producto.talla }}</td>
          <td class="centro" data-label="Precio (Bs)">{{ formatearNumero(producto.precio) }}</td>
          <td class="centro" data-label="Existencia">
            <span class="existencia">
              <span
                class="existencia__numero"
                :class="{ 'existencia__numero--baja': producto.existencia <= 3 }"
              >
                {{ producto.existencia }}
              </span>
              <span
                v-if="estadoExistencia(producto)"
                class="etiqueta"
                :class="estadoExistencia(producto).clase"
              >
                {{ estadoExistencia(producto).texto }}
              </span>
            </span>
          </td>
          <td class="celda-acciones" data-label="Acciones">
            <div class="acciones">
              <button
                type="button"
                class="accion"
                title="Modificar"
                :aria-label="`Modificar ${descripcion(producto)}`"
                @click="emit('editar', producto)"
              >
                <Icono nombre="lapiz" :tamano="20" />
              </button>
              <button
                type="button"
                class="accion accion--eliminar"
                title="Eliminar"
                :aria-label="`Eliminar ${descripcion(producto)}`"
                @click="emit('eliminar', producto)"
              >
                <Icono nombre="papelera" :tamano="20" />
              </button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.existencia {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
}

.existencia__numero {
  min-width: 1.2rem;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.existencia__numero--baja {
  color: #8b4f2f;
}

.acciones {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
}

.accion {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: #6c543e;
  cursor: pointer;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease,
    color 0.18s ease,
    transform 0.18s ease;
}

.accion:hover {
  border-color: #d6c3a9;
  background: #f1e6d7;
  color: var(--marron-oscuro);
  transform: translateY(-1px);
}

.accion:active {
  transform: translateY(0);
}

.accion--eliminar:hover {
  border-color: rgba(165, 87, 59, 0.3);
  background: rgba(165, 87, 59, 0.1);
  color: var(--terracota-oscuro);
}

.accion:focus-visible {
  outline: 2px solid var(--marron-medio);
  outline-offset: 2px;
}

@media (max-width: 920px) {
  .existencia {
    justify-content: flex-end;
  }
}
</style>
