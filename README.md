# Inventario de Ropa

Sistema web completo para llevar el inventario de una tienda de ropa: registra prendas por
modelo, color y talla, controla precios en bolivianos y existencias, sugiere qué prendas
reponer cuando quedan pocas unidades y ofrece un **asistente con IA local (Ollama)** que
consulta los datos reales de SQLite y explica las sugerencias de compra sin modificar los
cálculos.

La interfaz está inspirada en un estilo elegante de papel crema, tonos tierra, flores secas y
marcos decorativos (ver carpeta `referencias/`). Toda la decoración (ramo, sombras de hojas,
esquinas, cinta y marco) está recreada con HTML, CSS y SVG propios; las imágenes de referencia
no se usan como fondo. La integración de IA conserva el diseño, los botones y la disposición
existentes.

## Tecnologías

- **Frontend:** Vue 3 (Composition API), Vue Router 4 y Vite 8.
- **Backend:** Node.js con Express 5.
- **Base de datos:** SQLite nativo de Node (`node:sqlite`, `DatabaseSync`), sin dependencias
  externas de base de datos.
- **IA local:** cliente HTTP con `fetch` nativo de Node hacia **Ollama** en
  `http://127.0.0.1:11434` (sin paquetes npm nuevos y sin llamadas desde el navegador).
- **Tipografías:** autohospedadas con Fontsource (Bodoni Moda, Cormorant Garamond, Great Vibes y
  Jost), sin peticiones a servicios externos.

## Requisitos

- **Node.js 22.5 o superior** (recomendado Node 24 o 26). El proyecto usa el módulo integrado
  `node:sqlite`, disponible desde Node 22.5. En Node 22 puede aparecer un aviso de
  experimental; es normal.
- npm 10 o superior.
- **Ollama** instalado y en ejecución para las funciones de IA (probado con Ollama 0.40.22).
  Si Ollama no está disponible, la app sigue funcionando: el chat muestra la respuesta
  calculada por el sistema y las sugerencias muestran el resumen calculado como respaldo.
- Un modelo compatible instalado en Ollama. El preferido es
  `qwen-coder-inventario:latest` (base `qwen2.5-coder:1.5b`, cuantización `Q4_K_M`).
  Alternativos admitidos: `qwen2.5-coder:1.5b` y `qwen3.5:0.8b`.

## Instalación y ejecución

```bash
# 1. Instalar dependencias del proyecto
npm install
```

### Preparar Ollama (IA local)

En otra terminal, o como servicio del sistema:

```bash
# Escuchar solo en localhost (recomendado; el backend llama a 127.0.0.1:11434)
OLLAMA_HOST=127.0.0.1:11434 ollama serve
```

Instalar el modelo preferido. `qwen-coder-inventario:latest` es un alias local del modelo base;
la personalización del comportamiento la envía el backend en cada petición:

```bash
ollama pull qwen2.5-coder:1.5b
ollama cp qwen2.5-coder:1.5b qwen-coder-inventario:latest
ollama list
```

También se puede crear con un `Modelfile` propio, por ejemplo:

```text
FROM qwen2.5-coder:1.5b
PARAMETER num_ctx 1024
```

```bash
ollama create qwen-coder-inventario:latest -f Modelfile
```

Comprobación rápida:

```bash
curl http://127.0.0.1:11434/api/tags
```

> **Rendimiento:** en equipos con 2 CPU y ~9 GB de RAM conviene tener cargado un solo modelo
> a la vez (`ollama ps`). Si otro modelo quedó cargado, libéralo con
> `ollama stop nombre-del-modelo`. La primera respuesta suele tardar ~15 s por la carga del
> modelo; en caliente, el chat tarda ~8–19 s y la explicación ~14–48 s. El backend usa un
> timeout de 210 s para chat/explicación y `keep_alive: '10m'`.

### Desarrollo (frontend 8080, backend 3001)

```bash
# Backend interno (puerto 3001) + Vite con recarga en caliente (puerto 8080)
npm run dev:all
# Abre http://localhost:8080 o, desde otro dispositivo de la red local, http://192.168.0.15:8080
```

También puedes ejecutar cada parte por separado:

```bash
npm run server   # API interna en http://127.0.0.1:3001 (para el proxy de Vite)
npm run dev      # frontend en http://localhost:8080 (proxy /api -> 127.0.0.1:3001)
```

El frontend siempre llama a rutas relativas `/api`; en desarrollo Vite reenvía `/api` al backend
en `127.0.0.1:3001`. No hay IP fija entre frontend y backend, por lo que funciona igual entrando
por `localhost` o por la IP de la red local (por ejemplo `192.168.0.15:8080`).

### Producción (un solo servidor en 8080)

```bash
npm run build
npm start        # Express escucha en 0.0.0.0:8080 y sirve dist/ + API
# http://localhost:8080  y  http://192.168.0.15:8080
```

En producción el frontend y la API comparten el mismo origen; el navegador solo habla con el
puerto 8080 y es el backend Node quien contacta a Ollama en `127.0.0.1:11434`. La carpeta
`dist/` no contiene la URL de Ollama ni el puerto 11434.

### Scripts disponibles

| Script            | Descripción                                                        |
| ----------------- | ------------------------------------------------------------------ |
| `npm run dev`     | Inicia Vite en el puerto 8080 (accesible en la red local) con proxy de `/api` al backend. |
| `npm run server`  | Inicia el backend Express en el puerto 3001 (uso interno en desarrollo).    |
| `npm run dev:all` | Inicia backend (3001) y Vite (8080) a la vez (concurrently).                |
| `npm run build`   | Compila el frontend en `dist/`.                                             |
| `npm run preview` | Sirve `dist/` con Vite (sin API; útil solo para revisar el build).          |
| `npm start`       | Inicia Express en el puerto 8080 y sirve `dist/` + API.                     |

### Variables de entorno del backend

| Variable       | Valor por defecto                    | Descripción |
| -------------- | ------------------------------------ | ----------- |
| `PORT`         | `8080`                               | Puerto del backend. En desarrollo `npm run server` usa `3001`. |
| `HOST`         | `0.0.0.0`                            | Interfaz donde escucha el backend; `0.0.0.0` permite acceso desde la red local. |
| `DB_PATH`      | `server/data/inventario.db`          | Ruta alternativa del archivo SQLite (útil para pruebas sin tocar la BD real). |
| `OLLAMA_URL`   | `http://127.0.0.1:11434`             | URL local de Ollama, usada solo por Node. |
| `OLLAMA_MODEL` | `qwen-coder-inventario:latest`       | Modelo preferido; si no está, se elige uno de los alternativos instalados. |

![foto1](im1.jpeg)
![foto2](im2.jpeg)
![foto3](im3.jpeg)

## Estructura del proyecto

```text
inventario-ropa/
├── index.html                  HTML base de Vite
├── package.json                Dependencias y scripts
├── vite.config.js              Configuración de Vite y proxy /api
├── public/
│   └── favicon.svg
├── referencias/                Imágenes de inspiración visual
├── server/                     Backend Express + SQLite + IA local
│   ├── index.js                Rutas REST, rutas /api/ia/*, estáticos y manejo de errores
│   ├── db.js                   Esquema, siembra única, consultas y CRUD
│   ├── seed.js                 12 prendas de ejemplo
│   ├── validacion.js           Validaciones de productos, sugerencias y chat
│   ├── sugerencias.js          Cálculo oficial de sugerencias y textos base
│   ├── chat-plan.js            Planificación de consultas sobre SQLite y guardas de IA
│   ├── ia.js                   Cliente Ollama, prompts, chat, explicación y fallback
│   └── data/                   Base de datos (se crea al ejecutar; ignorada por Git)
│       └── inventario.db
└── src/                        Frontend Vue 3
    ├── main.js                 Arranque, fuentes y estilos globales
    ├── App.vue                 RouterView con transición + notificaciones
    ├── style.css               Tokens de diseño, botones, campos y tablas
    ├── router/index.js         Rutas de la aplicación
    ├── services/api.js         Cliente HTTP hacia /api (incluye endpoints de IA)
    ├── composables/
    │   ├── useInventario.js    Estado global de productos y totales
    │   └── useNotificacion.js  Notificaciones toast
    ├── utils/
    │   ├── formato.js          Formato de números es-BO (coma decimal)
    │   └── texto.js            Normalización para búsquedas
    ├── views/
    │   ├── InventarioView.vue  Pantalla principal
    │   ├── ProductoFormView.vue Agregar / modificar producto
    │   ├── SugerenciasView.vue  Sugerir compra + explicación con IA
    │   └── AsistenteView.vue   Chat con el asistente de IA local
    └── components/
        ├── MarcoDecorativo.vue, EncabezadoDecorativo.vue, CintaDecorativa.vue,
        ├── EsquinaMarco.vue, RamoSeco.vue, SombrasHojas.vue
        ├── TablaProductos.vue, ResumenDatos.vue, FormularioProducto.vue
        └── ModalEliminar.vue, ToastNotificacion.vue, Icono.vue
```

### Archivos nuevos y modificados por la integración de IA

- **Nuevos:** `server/ia.js`, `server/chat-plan.js`, `server/sugerencias.js`,
  `src/views/AsistenteView.vue`.
- **Modificados:** `server/index.js` (rutas `/api/ia/*`), `server/validacion.js`
  (validación de mensaje e historial de chat), `src/services/api.js` (cliente de IA),
  `src/router/index.js` (ruta `/asistente`), `src/components/Icono.vue`
  (iconos `usuario` y `enviar`), `src/views/InventarioView.vue` (botón «Asistente IA» y barra
  de acciones en 4 columnas; 2 columnas hasta 1100 px), `src/views/SugerenciasView.vue`
  (panel «Explicación del asistente» y botón «Explicar con IA»), `README.md`.
- **Sin cambios:** `package.json` / `package-lock.json` (no se añadieron dependencias npm),
  `server/db.js`, `server/seed.js` y los cálculos existentes de inventario y sugerencias.
  La base de datos real no fue borrada, reiniciada ni alterada por las pruebas.

## Funcionalidades

### Pantalla principal (`/`)

- **Buscador** por modelo, color o talla (sin distinguir mayúsculas ni acentos). Incluye un
  selector de **talla** ("Todas las tallas" o una talla concreta) que se combina con el texto;
  escribir una talla exacta (por ejemplo `S`, `M`, `XL`) en el buscador también filtra por talla.
- **Agregar producto**, **Sugerir compra** y **Asistente IA**.
- **Resumen** calculado al instante:
  - **Productos:** cantidad de filas del inventario.
  - **Prendas:** suma de todas las existencias.
  - **Valor (Bs):** suma de `precio × existencia` de cada prenda.
- **Tabla** con Modelo, Color, Talla, Precio (Bs), Existencia y Acciones (Modificar / Eliminar).
  Las prendas con 3 o menos unidades muestran la etiqueta **Bajo**; con 0 unidades, **Agotado**.
- **Eliminar** abre un modal de confirmación (se puede cerrar con `Esc` o con el botón
  Cancelar) antes de borrar.

### Agregar producto (`/productos/nuevo`)

- Campos de texto libre: Modelo, Color, Talla, Precio (Bs) y Existencia o cantidad. No hay
  listas predeterminadas.
- Validación en el navegador y en el servidor: campos obligatorios, precio numérico mayor o
  igual a 0 (hasta 2 decimales), existencia entera mayor o igual a 0 y longitudes máximas.
- Al guardar se vuelve al inventario con una notificación.

### Modificar producto (`/productos/:id/editar`)

- Carga los datos actuales de la prenda y permite editarlos con las mismas validaciones.
- Si la prenda no existe (por ejemplo, fue eliminada), muestra un mensaje con un botón para
  volver al inventario.

### Sugerir compra (`/sugerencias`)

- Lista las prendas con existencias menores o iguales a un **umbral** (por defecto `3`) y
  recomienda cuántas unidades comprar para llegar a un **objetivo** (por defecto `10`).
- Ambos valores son ajustables y se validan (enteros, umbral ≥ 0, objetivo ≥ 1 y
  objetivo > umbral). Los resultados se recalculan automáticamente al cambiarlos.
- Muestra prendas por reponer, unidades sugeridas, costo estimado (Bs) y una tabla con la
  cantidad a reponer y el costo estimado por prenda.
- Si ninguna prenda está por debajo del umbral, muestra un estado de "Todo bien abastecido".
- **Explicación del asistente:** botón «Explicar con IA» que pide a Ollama una redacción breve
  (2–3 frases) del resumen ya calculado. Ollama solo reescribe el texto base: no calcula
  cantidades ni importes nuevos. Si la IA falla o devuelve datos distintos a los cálculos, se
  muestra el resumen calculado por el sistema como respaldo.

### Asistente IA (`/asistente`)

- Se accede desde el botón «Asistente IA» del inventario. Mantiene el marco, la paleta crema y
  los estilos del resto de la aplicación.
- Indica el estado de Ollama («IA local lista · modelo» o «IA local no disponible») con botón
  para volver a comprobar.
- Preguntas de ejemplo, campo de texto (máximo 500 caracteres, envío con `Enter`, `Shift+Enter`
  para salto de línea), indicador «La IA local está pensando…», historial en memoria de la
  vista, botón «Limpiar conversación» (vuelve a la bienvenida y muestra aviso), y manejo de
  errores con botón de reintento.
- Las respuestas usan **datos reales de SQLite**: existencias, prendas con pocas unidades,
  agotadas, qué reponer, costo estimado, valor del inventario y búsquedas por modelo, color o
  talla. La vista muestra debajo de la respuesta el detalle exacto calculado por el backend
  (prendas, existencias, cantidades a reponer e importes), los totales consultados y si el
  texto fue redactado por Ollama o por el cálculo del sistema.
- Ejemplos de consultas admitidas: «¿Cuánto cuesta reponer las blusas azules?», «¿Tienen jeans
  negros?», «¿Tienen blusas de lino talla XL?», «¿Qué prendas están agotadas?», «¿Cuánto dinero
  necesito para reponer?», «¿Cuántas prendas hay en total?».

#### Cómo se garantiza que la IA no invente datos

1. `server/chat-plan.js` lee SQLite y planifica la consulta: detecta intención (agotadas, pocas
   existencias, reposición, resumen, productos por término) y arma un contexto compacto.
   La búsqueda de productos exige primero todos los términos (AND) y solo cae a OR si hay
   conjunción o coma y no hubo coincidencias. Las tallas conocidas (`S`, `M`, `L`, `XL`, etc.)
   se comparan de forma exacta.
2. El backend calcula la respuesta determinista de respaldo y el detalle exacto con
   `server/sugerencias.js`. Ollama recibe un prompt corto (máximo ~45 palabras de respuesta) y
   devuelve solo texto.
3. Antes de aceptar el texto de Ollama se aplican guardas deterministas:
   - `verificarCifras`: todo número citado debe pertenecer a los valores permitidos del cálculo.
   - `verificarCantidades`: los números asociados a prendas/productos/unidades deben coincidir.
   - `verificarEstados`: no puede afirmar cantidades falsas de agotadas, pocas existencias ni
     umbrales distintos.
   - `verificarEntidades`: no puede inventar tallas, colores ni modelos que no estén en el foco.
4. Si Ollama no está instalado/disponible, tarda, devuelve texto vacío, queda incompleto
   (`done_reason: 'length'`) o no pasa las guardas, el chat responde **HTTP 200** con
   `generadoPor: 'calculo'`, la respuesta determinista y un campo `aviso`. La explicación de
   sugerencias hace lo mismo con HTTP 200; si falla la conexión o el tiempo de espera antes de
   obtener texto, responde con error (`503`/`504`), `codigo` y `resumen` calculado, que la vista
   muestra como respaldo.
5. Validaciones de entrada: mensaje obligatorio (máx. 500 caracteres), historial máximo 6
   entradas de hasta 800 caracteres con roles `user`/`assistant`; hacia Ollama solo se envían
   los últimos 2 mensajes recortados a 220 caracteres.

## Persistencia

- Los datos se guardan en **SQLite** en `server/data/inventario.db` (modo WAL). El frontend
  nunca usa `localStorage`; al recargar la página todo se vuelve a consultar al backend.
- Al iniciar por primera vez, el backend crea las tablas `productos` y `meta` y siembra
  **12 prendas de ejemplo** (Blusa de lino manga corta en Azul, Blanco y Negro, tallas S/M/L/XL,
  precio Bs 18; 43 prendas en total y un valor de Bs 774,00).
- La siembra se registra con la clave `seed_aplicado` en la tabla `meta`: si luego eliminas
  todas las prendas, la base **no** se vuelve a llenar sola.
- La carpeta `server/data/` está en `.gitignore`.
- **No borres `server/data/` si tienes datos reales.** Las pruebas de CRUD deben hacerse con
  `DB_PATH` apuntando a un archivo temporal.
- Variables de entorno opcionales: ver la tabla de la sección de ejecución.

## API REST

Base: `/api`. Los errores responden JSON con `{ "error": "..." }` y, en validaciones,
también `errores` por campo.

| Método   | Ruta                                  | Descripción                                                                 |
| -------- | ------------------------------------- | --------------------------------------------------------------------------- |
| `GET`    | `/api/salud`                          | Comprobación de vida del servicio.                                          |
| `GET`    | `/api/productos`                      | Lista todas las prendas (`{ productos: [...] }`).                           |
| `GET`    | `/api/productos/:id`                  | Obtiene una prenda (404 si no existe, 400 si el id no es válido).           |
| `POST`   | `/api/productos`                      | Crea una prenda. Cuerpo: `modelo`, `color`, `talla`, `precio`, `existencia`. |
| `PUT`    | `/api/productos/:id`                  | Actualiza una prenda.                                                       |
| `DELETE` | `/api/productos/:id`                  | Elimina una prenda (204 sin contenido).                                     |
| `GET`    | `/api/sugerencias-compra?umbral=&objetivo=` | Calcula sugerencias de compra (por defecto `umbral=3`, `objetivo=10`). |
| `GET`    | `/api/ia/estado`                      | Comprueba Ollama y devuelve modelo disponible, modelos instalados y URL local. |
| `POST`   | `/api/ia/chat`                        | Chat con datos reales. Cuerpo: `{ mensaje, historial }`.                    |
| `POST`   | `/api/ia/explicar-sugerencias`        | Explica las sugerencias. Cuerpo: `{ umbral, objetivo }`.                    |

Ejemplo de respuesta de sugerencias:

```json
{
  "umbral": 3,
  "objetivo": 10,
  "totalProductos": 5,
  "totalUnidades": 39,
  "costoEstimado": 702,
  "sugerencias": [
    {
      "id": 8,
      "modelo": "Blusa de lino manga corta",
      "color": "Blanco",
      "talla": "XL",
      "precio": 18,
      "existencia": 1,
      "cantidadSugerida": 9,
      "costoEstimado": 162
    }
  ]
}
```

Ejemplo de respuesta de `POST /api/ia/chat`:

```json
{
  "respuesta": "Hay 4 prendas con pocas existencias, reponiendo 9, 8, 8 y 7 unidades respectivamente, costando Bs 162, 144, 144 y 126 respectivamente.",
  "contexto": {
    "totalProductos": 13,
    "totalPrendas": 110,
    "valorInventario": 10110,
    "umbral": 3,
    "objetivo": 10,
    "totalSugerencias": 4,
    "totalUnidadesSugeridas": 32,
    "costoEstimado": 576,
    "prendasAgotadas": 0
  },
  "detalle": {
    "tipo": "reposicion",
    "umbral": 3,
    "objetivo": 10,
    "totalUnidades": 32,
    "costoEstimado": 576,
    "items": [
      {
        "id": 8,
        "modelo": "Blusa de lino manga corta",
        "color": "Blanco",
        "talla": "XL",
        "precio": 18,
        "existencia": 1,
        "cantidadSugerida": 9,
        "costoEstimado": 162
      },
      {
        "id": 4,
        "modelo": "Blusa de lino manga corta",
        "color": "Azul",
        "talla": "XL",
        "precio": 18,
        "existencia": 2,
        "cantidadSugerida": 8,
        "costoEstimado": 144
      },
      {
        "id": 5,
        "modelo": "Blusa de lino manga corta",
        "color": "Blanco",
        "talla": "S",
        "precio": 18,
        "existencia": 2,
        "cantidadSugerida": 8,
        "costoEstimado": 144
      },
      {
        "id": 1,
        "modelo": "Blusa de lino manga corta",
        "color": "Azul",
        "talla": "S",
        "precio": 18,
        "existencia": 3,
        "cantidadSugerida": 7,
        "costoEstimado": 126
      }
    ]
  },
  "generadoPor": "ollama",
  "modelo": "qwen-coder-inventario:latest",
  "aviso": ""
}
```

Ejemplo de respuesta de `POST /api/ia/explicar-sugerencias`:

```json
{
  "explicacion": "El inventario tiene 13 productos, con 110 prendas y un valor de Bs 10.110,00. Se requieren 4 prendas por reponer, necesitando comprar 32 unidades en total, con un costo estimado de Bs 576,00.",
  "generadoPor": "ollama",
  "modelo": "qwen-coder-inventario:latest",
  "aviso": "",
  "datos": {
    "umbral": 3,
    "objetivo": 10,
    "totalProductos": 4,
    "totalUnidades": 32,
    "costoEstimado": 576,
    "sugerencias": []
  }
}
```

(Los arreglos `items` y `sugerencias` se muestran abreviados; la API devuelve el detalle
completo de cada prenda.)

Si Ollama falla en la explicación por conexión o tiempo, la respuesta de error incluye
`codigo` (`SIN_CONEXION`, `TIEMPO_AGOTADO`, `MODELO_NO_DISPONIBLE`, `ERROR_OLLAMA`, etc.) y
`resumen` con el texto calculado.

## Pruebas realizadas (resultados reales)

Entorno de prueba: Linux, Node v26.15.0, npm 11.21.3, Ollama 0.40.22, 2 vCPU
(Intel Core i5-7200U) y ~9,2 GB de RAM.

### Modelos y estado de Ollama

- `GET /api/ia/estado` en `localhost:8080` y en la IP de red local `192.168.0.15:8080`
  devolvió `disponible: true`, modelo `qwen-coder-inventario:latest`, modelos
  `["qwen-coder-inventario:latest","qwen2.5-coder:1.5b","qwen3.5:0.8b"]` y URL
  `http://127.0.0.1:11434`.
- `qwen3.5:0.8b` devolvió una respuesta vacía en una prueba y consumió ~1,5 GB de RAM; no se
  usa como modelo principal. Con dos modelos cargados a la vez el equipo agotó RAM/swap y las
  respuestas se volvieron muy lentas; con solo `qwen-coder-inventario:latest` cargado, el chat
  respondió en ~8–19 s en caliente y la explicación en ~14–48 s (la carga inicial del modelo
  ronda los 15 s).

### Chat con Ollama real (datos de la BD real: 13 productos, 110 prendas, Bs 10.110,00)

- «¿Qué prendas tienen pocas existencias?» → HTTP 200, `generadoPor: 'ollama'`, 12–19 s;
  indicó 4 prendas con pocas existencias (reponer 9, 8, 8 y 7 unidades; costos Bs 162, 144,
  144 y 126) y `detalle.tipo = 'reposicion'` con 4 ítems exactos.
- «¿Cuánto dinero necesito para reponer?» → HTTP 200, `ollama`, ~9 s; «Para reponer las prendas
  mencionadas, necesitas Bs 576.00.».
- «¿Cuántas prendas hay en total?» → HTTP 200, `ollama`, ~8 s; «Hay 110 prendas en total en la
  tienda.».
- «¿Qué prendas están agotadas?» → la primera respuesta de Ollama afirmó «4 están agotadas»;
  la guarda `verificarEstados` la descartó y la API respondió HTTP 200 con
  `generadoPor: 'calculo'`, «No hay prendas agotadas en este momento.» y `aviso`.
- «¿Cuánto cuesta reponer las blusas azules?» (probado desde la interfaz en producción) →
  HTTP 200, `generadoPor: 'ollama'`, detalle con 2 prendas: Azul XL (existencia 2, reponer 8,
  Bs 144,00) y Azul S (existencia 3, reponer 7, Bs 126,00), total 15 unidades y Bs 270,00.
- «¿Tienen blusas de lino talla XL?» → la planificación devolvió 2 prendas; «¿Tienen jeans
  negros?» → 1 prenda; «¿Tienen blusas y camisas?» → respaldo OR con 12 prendas en la BD
  inicial de prueba.

### Explicación de sugerencias con Ollama real

- `umbral=3`, `objetivo=10` → HTTP 200, `generadoPor: 'ollama'`, ~14 s: «El inventario tiene 13
  productos, con 110 prendas y un valor de Bs 10.110,00. Se requieren 4 prendas por reponer,
  necesitando comprar 32 unidades en total, con un costo estimado de Bs 576,00.».
- `umbral=0`, `objetivo=10` → HTTP 200, `generadoPor: 'ollama'`, ~48 s: «El inventario tiene 13
  productos, con 110 prendas y un valor de Bs 10.110,00. No hay reponer necesarios. El costo
  estimado de reposición es Bs 0,00.».
- En la interfaz de producción, el panel «Explicación del asistente» mostró la redacción de
  Ollama y el texto de fuente correspondiente; en una prueba previa una explicación con cifras
  inventadas (por ejemplo «10 prendas», «17 productos») fue rechazada por las guardas. El
  primer fallo por `done_reason: 'length'` se corrigió ampliando `num_predict` de la
  explicación a 140.

### Guardas y fallback sin Ollama

- Pruebas directas de guardas (`server/chat-plan.js`): se rechazaron talla `M` inventada,
  colores `rojo`/`negro` no presentes en el foco, «5 prendas», «3 prendas», «4 agotadas» y
  «10 o menos unidades»; se aceptaron totales reales como 4 prendas, 32 unidades, Bs 576,00,
  13 productos y 110 prendas.
- Con `OLLAMA_URL=http://127.0.0.1:59999` (puerto sin servicio) en servidor temporal 3002:
  - `POST /api/ia/chat` → HTTP 200, `generadoPor: 'calculo'`, resumen correcto y `aviso` de
    `SIN_CONEXION`.
  - `POST /api/ia/explicar-sugerencias` → HTTP 503 con `error`, `codigo: 'SIN_CONEXION'` y
    `resumen` calculado.
- Validaciones comprobadas: mensaje vacío → HTTP 400 «Escribe una pregunta para el
  asistente.»; `umbral=10, objetivo=5` → HTTP 400 «El objetivo debe ser mayor que el umbral de
  pocas existencias.».

### CRUD y sugerencias en base temporal (sin tocar la BD real)

Con `PORT=3003 DB_PATH=/tmp/opencode/inventario-prueba.db`:

- BD recién sembrada: 12 productos, 43 prendas, valor Bs 774; sugerencias iniciales: 5 prendas,
  39 unidades, costo Bs 702 (Blanco-XL: 9, Azul-XL: 8, Blanco-S: 8, Azul-S: 7, Negro-XL: 7).
- Crear producto → HTTP 201 (id 13); actualizar → HTTP 200; precio negativo → HTTP 400;
  eliminar → HTTP 204.
- Estado final: 12 productos, 43 prendas, valor Bs 774 (base restaurada en la prueba).
- `umbral=10, objetivo=5` → HTTP 400.

### Interfaz y despliegue

- `npm run build` finalizó correctamente (`dist/` generado con los últimos cambios).
- `npm start` en `0.0.0.0:8080` sirvió `/`, `/asistente`, `/sugerencias` y `/productos/nuevo`
  con HTTP 200 tanto en `localhost` como en `192.168.0.15:8080`; `/api/salud`,
  `/api/productos`, `/api/sugerencias-compra` y `/api/ia/estado` respondieron correctamente.
- En navegador sobre `http://localhost:8080/asistente`: estado «IA local lista», envío con
  `Enter`, indicador de carga, respuesta con detalle y fuente, botón «Limpiar conversación»
  (toast «Conversación borrada.» y vuelta a la bienvenida) y navegación a sugerencias. En
  `/sugerencias`, «Explicar con IA» mostró el indicador de carga y la explicación generada.
  Sin errores en consola.
- `dist/` no contiene referencias a `11434` ni a `127.0.0.1:11434`: el navegador nunca llama a
  Ollama directamente.
- `node --check` pasó en todos los archivos de `server/` y `vite.config.js`.

### Integridad de la base de datos real

- Antes y después de las pruebas, `GET /api/productos` devolvió exactamente los mismos 13
  productos (110 prendas, valor Bs 10.110,00), idénticos al snapshot previo
  (`/tmp/opencode/productos-antes.json`).
- El SHA-256 de `server/data/inventario.db` coincidió con el snapshot previo:
  `ca453bf6fa2ae3da8359df72bac563184d146584bce4724bab03bb17ea22477f`.
- La BD real no fue borrada, reiniciada ni sembrada de nuevo; las pruebas de escritura se
  hicieron en archivos temporales con `DB_PATH`.

## Reglas y detalles

- **Valor del inventario:** `precio × existencia` por prenda; los totales se recalculan en el
  frontend a partir de los datos del servidor.
- **Formato de números:** locale `es-BO` (coma decimal y punto de miles; por ejemplo
  `10.110,00`). En los campos de formulario se usan números estándar con punto decimal.
- **Sugerencias:** `cantidadSugerida = objetivo − existencia` para cada prenda con
  `existencia ≤ umbral`.
- **Diseño adaptable:** en pantallas angostas la tabla se transforma en tarjetas y el menú de
  acciones se reorganiza; el botón «Asistente IA» ocupa toda la fila por debajo de 1100 px; el
  ramo decorativo se oculta en móviles.
- **Accesibilidad:** etiquetas `aria-label`, regiones con roles, foco visible, cierre del modal
  con `Esc`, tabla con `caption` oculto y mensajes de error anunciados.

## Seguridad y notas

- El proyecto no incluye autenticación ni roles; está pensado para uso local o de una sola
  tienda.
- **Ollama debe quedar accesible solo en localhost.** La app siempre llama a
  `http://127.0.0.1:11434` desde Node y el navegador no conoce esa URL. Si el servicio de
  Ollama está escuchando en `0.0.0.0:11434`, se recomienda configurarlo con
  `OLLAMA_HOST=127.0.0.1:11434` (variable del servicio o comando de arranque) para que otros
  equipos de la red no accedan directamente a la IA. Esta configuración del servicio del
  sistema no se modificó durante la integración.
- La red local debe poder acceder al puerto 8080 para usar la interfaz desde otros dispositivos;
  en desarrollo el backend 3001 y Ollama quedan solo en loopback.
- Las imágenes de `referencias/` son solo guía visual; la interfaz no depende de ellas.
- El fallback determinista es intencional: si Ollama alucina cifras, cantidades, estados o
  entidades, la app muestra el cálculo oficial en lugar del texto dudoso.
