import { createRouter, createWebHistory } from 'vue-router'
import InventarioView from '../views/InventarioView.vue'
import ProductoFormView from '../views/ProductoFormView.vue'
import SugerenciasView from '../views/SugerenciasView.vue'
import AsistenteView from '../views/AsistenteView.vue'

const rutas = [
  {
    path: '/',
    name: 'inventario',
    component: InventarioView,
    meta: { titulo: 'Inventario de Ropa' },
  },
  {
    path: '/productos/nuevo',
    name: 'agregar-producto',
    component: ProductoFormView,
    meta: { titulo: 'Agregar producto · Inventario de Ropa' },
  },
  {
    path: '/productos/:id/editar',
    name: 'editar-producto',
    component: ProductoFormView,
    props: true,
    meta: { titulo: 'Modificar producto · Inventario de Ropa' },
  },
  {
    path: '/sugerencias',
    name: 'sugerencias',
    component: SugerenciasView,
    meta: { titulo: 'Sugerir compra · Inventario de Ropa' },
  },
  {
    path: '/asistente',
    name: 'asistente',
    component: AsistenteView,
    meta: { titulo: 'Asistente IA · Inventario de Ropa' },
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes: rutas,
  scrollBehavior: () => ({ top: 0 }),
})

router.afterEach((destino) => {
  document.title = destino.meta.titulo || 'Inventario de Ropa'
})

export default router
