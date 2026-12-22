const TALLAS_SIN_AMBIGUEDAD = new Set([
  'xs',
  'xl',
  'xxl'
])
const TALLAS_CONOCIDAS = new Set([
  'xs',
  's',
  'm',
  'l',
  'xl',
  'xxl'
])
const COLORES_COMUNES = [
  'rojo', 'azul', 'verde', 'amarillo', 'negro', 'blanco', 'gris', 'marron',
  'beige', 'rosado', 'rosa', 'morado', 'violeta', 'naranja', 'celeste',
  'turquesa', 'dorado', 'plateado', 'crema', 'caqui', 'lila', 'fucsia',
  'mostaza', 'coral', 'salmon', 'chocolate',
]

// Alias y variantes frecuentes. Los valores son la forma canónica que usa el planificador.
const ALIAS = new Map(Object.entries({
  // Nombres de productos y sinónimos
  prenda: 'prenda', prendas: 'prenda', producto: 'producto', productos: 'producto',
  articulo: 'producto', articulos: 'producto', item: 'producto', items: 'producto',
  ropa: 'prenda', mercancia: 'producto', mercancias: 'producto',
  pantalon: 'jeans', pantalones: 'jeans', pantaloncito: 'jeans',
  jean: 'jeans', jeans: 'jeans', vaquero: 'jeans', vaqueros: 'jeans',
  blusa: 'blusa', blusas: 'blusa', blusita: 'blusa', camisa: 'camisa',
  camisas: 'camisa', camiseta: 'camisa', camisetas: 'camisa',
  // Atributos
  color: 'color', colores: 'color', tonalidad: 'color', tonalidades: 'color',
  talla: 'talla', tallas: 'talla', medida: 'talla', medidas: 'talla',
  tamano: 'talla', tamanos: 'talla', size: 'talla',
  modelo: 'modelo', modelos: 'modelo', diseno: 'modelo', disenos: 'modelo',
  tipo: 'modelo', tipos: 'modelo',
  existencia: 'existencia', existencias: 'existencia', stock: 'existencia',
  disponible: 'disponible', disponibles: 'disponible', inventario: 'inventario',
  // Unidades y totales
  unidad: 'unidad', unidades: 'unidad', ejemplar: 'unidad', ejemplares: 'unidad',
  pieza: 'unidad', piezas: 'unidad', cantidad: 'cantidad', cantidades: 'cantidad',
  total: 'total', resumen: 'resumen', valor: 'valor', capital: 'valor',
  // Preguntas y verbos
  cuantas: 'cuanto', cuantos: 'cuanto', cuanta: 'cuanto', cuanto: 'cuanto',
  cual: 'cual', cuales: 'cual', que: 'que', quien: 'cual', quienes: 'cual',
  tengo: 'tener', tienes: 'tener', tiene: 'tener', tienen: 'tener',
  tenemos: 'tener', tengan: 'tener', hay: 'hay', existe: 'hay', existen: 'hay',
  venden: 'tener', vende: 'tener', manejan: 'tener', maneja: 'tener',
  buscar: 'buscar', busco: 'buscar', quiero: 'querer', quisiera: 'querer',
  necesito: 'necesitar', necesita: 'necesitar', necesitan: 'necesitar',
  debo: 'deber', debe: 'deber', deben: 'deber',
  mostrar: 'mostrar', muestra: 'mostrar', muéstrame: 'mostrar', dame: 'mostrar',
  dime: 'mostrar', indicar: 'mostrar', indica: 'mostrar', listar: 'mostrar',
  lista: 'mostrar', ver: 'mostrar', ensename: 'mostrar', enumerar: 'mostrar',
  saber: 'saber', decir: 'saber', explicar: 'saber', explica: 'saber',
  // Precios
  precio: 'precio', precios: 'precio', costo: 'precio', coste: 'precio',
  cuesta: 'precio', cuestan: 'precio',
  vale: 'precio', valen: 'precio', bale: 'precio', balen: 'precio',
  sale: 'precio', salen: 'precio', cobra: 'precio', cobran: 'precio',
  bs: 'bs', boliviano: 'bs', bolivianos: 'bs', bolsa: 'bs',
  dinero: 'dinero', plata: 'dinero', presupuesto: 'dinero', efectivo: 'dinero',
  gastar: 'dinero', gasto: 'dinero', invertir: 'dinero', inversion: 'dinero',
  caro: 'caro', cara: 'caro', caros: 'caro', caras: 'caro',
  costoso: 'caro', costosa: 'caro', costosos: 'caro', costosas: 'caro',
  barato: 'barato', barata: 'barato', baratos: 'barato', baratas: 'barato',
  economico: 'barato', economica: 'barato', economicos: 'barato',
  economicas: 'barato', accesible: 'barato', accesibles: 'barato',
  // Comparadores
  mas: 'mas', menos: 'menos', mayor: 'mayor', mayores: 'mayor',
  menor: 'menor', menores: 'menor', superior: 'mayor', superiores: 'mayor',
  inferior: 'menor', inferiores: 'menor', encima: 'encima', arriba: 'encima',
  debajo: 'debajo', bajo: 'debajo', baja: 'debajo', bajos: 'debajo',
  bajas: 'debajo', sobre: 'sobre', aproximadamente: 'aprox',
  exacto: 'exacto', exacta: 'exacto', exactos: 'exacto', exactas: 'exacto',
  exactamente: 'exacto', justo: 'exacto', justa: 'exacto', justos: 'exacto',
  alto: 'alto', alta: 'alto', altos: 'alto', altas: 'alto',
  igual: 'igual', iguales: 'igual', mismo: 'mismo', misma: 'mismo',
  mismos: 'mismo', mismas: 'mismo',
  minimo: 'minimo', maxima: 'maximo', maximo: 'maximo', maximos: 'maximo',
  minimos: 'minimo', max: 'maximo', min: 'minimo',
  // Estados y reposición
  agotado: 'agotado', agotada: 'agotado', agotados: 'agotado',
  agotadas: 'agotado', faltante: 'agotado', faltantes: 'agotado',
  reponer: 'reponer', repone: 'reponer', reponerlas: 'reponer',
  reponerlos: 'reponer', reposicion: 'reponer', reabastecer: 'reponer',
  reabastecerlas: 'reponer', resurtir: 'reponer', comprar: 'reponer',
  compra: 'reponer', comprarlas: 'reponer', comprarlos: 'reponer',
  pedido: 'reponer', pedir: 'reponer', faltan: 'faltar', falta: 'faltar',
  poco: 'poco', poca: 'poco', pocos: 'poco', pocas: 'poco',
  escaso: 'poco', escasa: 'poco', escasos: 'poco', escasas: 'poco',
  // Conectores
  de: 'de', del: 'de', en: 'en', con: 'con', sin: 'sin', para: 'para',
  por: 'por', entre: 'entre', desde: 'desde', hasta: 'hasta', a: 'a',
  al: 'a', y: 'y', e: 'y', o: 'o', u: 'o', pero: 'pero', segun: 'segun',
  // Saludos
  hola: 'hola', buenas: 'hola', buenos: 'hola', saludos: 'hola',
  hey: 'hola', tal: 'que', gracias: 'gracias', favor: 'favor',
  porfa: 'favor', amigo: 'amigo', asistente: 'asistente',
}))
for (const key of [...ALIAS.keys()]) {
  if (ALIAS.get(key) === undefined) ALIAS.delete(key)
}

// Correcciones explícitas de errores frecuentes.
const TYPOS = new Map(Object.entries({
  blusaa: 'blusa', blusass: 'blusa', camiza: 'camisa',
  negrro: 'negro', negrros: 'negro', negra: 'negro', negras: 'negro',
  blanc: 'blanco', blancas: 'blanco', blancos: 'blanco', blanca: 'blanco',
  asul: 'azul', azules: 'azul', azull: 'azul',
  pantalnes: 'jeans', panta: 'jeans',
  cuantos: 'cuanto', cuntos: 'cuanto', cntidad: 'cantidad',
  precia: 'precio', presio: 'precio', presios: 'precio',
  exixtencia: 'existencia', existncia: 'existencia',
  agotdo: 'agotado', agotdas: 'agotado', agotads: 'agotado',
  repoer: 'reponer', repondre: 'reponer',
  taya: 'talla', tallla: 'talla', tallaa: 'talla',
  colour: 'color', colro: 'color',
  barat: 'barato', menuos: 'menos', memos: 'menos', mayr: 'mayor',
}))

const STOPWORDS = new Set([
  'de', 'del', 'en', 'con', 'sin', 'para', 'por', 'entre', 'desde', 'hasta',
  'a', 'al', 'y', 'e', 'o', 'u', 'que', 'cual', 'cuanto', 'como', 'cuando',
  'donde', 'porque', 'si', 'no', 'se', 'su', 'sus', 'mi', 'mis', 'tu', 'tus',
  'el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 'lo', 'le', 'les',
  'es', 'son', 'esta', 'estan', 'este', 'estos', 'estas', 'ese', 'esa', 'eso',
  'esos', 'esas', 'algo', 'algun', 'alguna', 'algunos', 'algunas', 'todo',
  'todos', 'toda', 'todas', 'tambien', 'solo', 'solamente', 'muy', 'actual',
  'actualmente', 'aqui', 'alli', 'ahora', 'entonces', 'favor', 'gracias',
  'hola', 'buenas', 'buenos', 'tal', 'amigo', 'asistente', 'puede', 'puedes',
  'puedo', 'podrias', 'podria', 'hacer', 'haz', 'favor', 'necesito', 'quiero',
  'saber', 'decir', 'dime', 'muestrame', 'mostrar', 'muestra', 'dame', 'ver',
  'lista', 'listar', 'tener', 'hay', 'existe', 'existen', 'tengo', 'tenemos',
  'tienes', 'tiene', 'tienen', 'tengan', 'venden', 'vende', 'manejan', 'maneja',
  'buscar', 'busco', 'necesitar', 'necesita', 'necesitan', 'deber', 'debe',
  'deben', 'hacer', 'favor', 'porfa', 'ayuda', 'ayudame', 'saber', 'explicar',
  'explica', 'me', 'te', 'nos', 'les', 'por', 'porfavor', 'porfa', 'fis',
  'puedes', 'podeis', 'podes', 'podrias', 'podriamos', 'ayudas', 'ayudar',
  'ayudaria', 'ayudarias', 'ocupo', 'necesitaria', 'quisiera', 'querria',
  'tardes', 'dias', 'noches', 'buen', 'buena', 'muchas', 'mucho', 'gusto',
  'indicame', 'indica', 'indicar', 'muestrame', 'ensename', 'enumerar',
  'distribuido', 'distribuida', 'distribuidos', 'distribuidas', 'distribucion',
  'desglose', 'desglosado', 'desglosada', 'desglosados', 'desglosadas',
  'registrados', 'registradas', 'registrado', 'registrada', 'actuales',
  'existentes', 'catalogo', 'datos', 'informacion', 'detalle', 'detalles',
  'hacer', 'favor', 'solo', 'solo', 'ver', 'saber', 'tambien', 'ademas',
])

// Vocabulario para corregir errores de escritura (distancia Damerau-Levenshtein).
const LEXICO_FUZZY = new Map()
const agregarLexico = (palabra, canonico) => {
  const p = normalizarTexto(palabra)
  if (p.length < 4 || STOPWORDS.has(p)) return
  if (!LEXICO_FUZZY.has(p)) LEXICO_FUZZY.set(p, new Set())
  LEXICO_FUZZY.get(p).add(canonico)
}
for (const [palabra, canonico] of ALIAS) {
  if (!STOPWORDS.has(palabra)) agregarLexico(palabra, canonico)
}
for (const palabra of COLORES_COMUNES) agregarLexico(palabra, palabra)
for (const palabra of TALLAS_SIN_AMBIGUEDAD) agregarLexico(palabra, palabra)
for (const palabra of ['blusa', 'lino', 'manga', 'corta', 'jeans', 'camisa', 'prenda', 'producto', 'precio', 'existencia', 'unidad', 'cantidad', 'color', 'talla', 'modelo', 'agotado', 'reponer', 'barato', 'caro', 'disponible', 'total', 'valor', 'inventario']) {
  agregarLexico(palabra, palabra)
}

const cacheFuzzy = new Map()

function distanciaDamerau(a, b) {
  const m = a.length
  const n = b.length
  if (Math.abs(m - n) > 2) return 3
  const d = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0))
  for (let i = 0; i <= m; i += 1) d[i][0] = i
  for (let j = 0; j <= n; j += 1) d[0][j] = j
  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const costo = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + costo)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
      }
    }
  }
  return d[m][n]
}

export function normalizarTexto(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

export function normalizarEspacios(texto) {
  return normalizarTexto(texto).replace(/\s+/g, ' ').trim()
}

function corregirToken(token) {
  if (ALIAS.has(token)) return ALIAS.get(token)
  if (TYPOS.has(token)) return TYPOS.get(token)
  if (cacheFuzzy.has(token)) return cacheFuzzy.get(token)
  let resultado = null
  if (token.length >= 4 && !STOPWORDS.has(token) && !/^\d/.test(token)) {
    const limite = token.length >= 8 ? 2 : 1
    let mejor = null
    let mejores = new Set()
    for (const [candidato, canonicos] of LEXICO_FUZZY) {
      if (Math.abs(candidato.length - token.length) > limite) continue
      const distancia = distanciaDamerau(token, candidato)
      if (distancia > limite) continue
      if (mejor === null || distancia < mejor) {
        mejor = distancia
        mejores = new Set(canonicos)
      } else if (distancia === mejor) {
        for (const canonico of canonicos) mejores.add(canonico)
      }
    }
    if (mejor !== null && mejores.size === 1) resultado = [...mejores][0]
  }
  cacheFuzzy.set(token, resultado)
  return resultado
}

function parsearNumero(bruto) {
  const limpio = String(bruto).replace(/\s/g, '')
  if (!limpio) return null
  if (limpio.includes('.') && limpio.includes(',')) {
    const ultimoPunto = limpio.lastIndexOf('.')
    const ultimaComa = limpio.lastIndexOf(',')
    if (ultimaComa > ultimoPunto) {
      return Number(limpio.replace(/\./g, '').replace(',', '.'))
    }
    return Number(limpio.replace(/,/g, ''))
  }
  if (limpio.includes(',')) {
    const partes = limpio.split(',')
    if (partes.length === 2 && partes[1].length <= 2) {
      return Number(limpio.replace(',', '.'))
    }
    return Number(limpio.replace(/,/g, ''))
  }
  if (limpio.includes('.')) {
    const partes = limpio.split('.')
    if (partes.length === 2 && partes[1].length <= 2) return Number(limpio)
    return Number(limpio.replace(/\./g, ''))
  }
  return Number(limpio)
}

function tokenizar(mensaje) {
  let texto = normalizarTexto(mensaje)
  texto = texto
    .replace(/\b(al menos|por lo menos|no menos de)\b/g, ' como minimo ')
    .replace(/\b(a lo sumo|como mucho|no mas de|no más de)\b/g, ' como maximo ')
  const brutos = texto.match(/\d[\d.,]*|[a-z]+|[,\/]/g) || []
  return brutos.map((bruto) => {
    if (/^\d/.test(bruto)) {
      return { tipo: 'numero', valor: parsearNumero(bruto), bruto }
    }
    if (bruto === ',' || bruto === '/') {
      return { tipo: 'simbolo', valor: bruto, bruto }
    }
    const canon = corregirToken(bruto)
    return { tipo: 'palabra', valor: canon ?? bruto, bruto }
  })
}

function construirVariantesColor(color) {
  const base = normalizarEspacios(color)
  const variantes = new Set([base])
  if (!base) return []
  const palabras = base.split(' ')
  const ultima = palabras[palabras.length - 1]
  const prefijo = palabras.slice(0, -1).join(' ')
  const agregar = (forma) => variantes.add(prefijo ? `${prefijo} ${forma}` : forma)
  if (ultima.endsWith('o')) {
    agregar(`${ultima.slice(0, -1)}a`)
    agregar(`${ultima}s`)
    agregar(`${ultima.slice(0, -1)}as`)
  } else if (ultima.endsWith('a')) {
    agregar(`${ultima.slice(0, -1)}o`)
    agregar(`${ultima}s`)
    agregar(`${ultima.slice(0, -1)}os`)
  } else {
    agregar(`${ultima}s`)
    agregar(`${ultima}es`)
  }
  return [...variantes].filter(Boolean)
}

function mapaColores(productos) {
  const mapa = new Map()
  const colores = new Set([...COLORES_COMUNES, ...productos.map((p) => normalizarEspacios(p.color))])
  for (const color of colores) {
    for (const variante of construirVariantesColor(color)) {
      const clave = variante.split(' ')[0]
      if (clave.length >= 3 && !mapa.has(clave)) mapa.set(clave, color)
    }
  }
  // Nombres compuestos de colores del inventario (por ejemplo "verde oliva").
  for (const producto of productos) {
    const completo = normalizarEspacios(producto.color)
    if (completo.includes(' ')) {
      mapa.set(completo, completo)
      for (const palabra of completo.split(' ')) {
        if (palabra.length >= 4 && !mapa.has(palabra)) mapa.set(palabra, completo)
      }
    }
  }
  return mapa
}

function extraerColores(tokens, productos) {
  const mapa = mapaColores(productos)
  const coloresBase = [...new Set([
    ...COLORES_COMUNES,
    ...productos.map((p) => normalizarEspacios(p.color)),
  ].filter(Boolean))]
  const variantesPorColor = new Map(
    coloresBase.map((color) => [color, construirVariantesColor(color)]),
  )
  const colores = []
  const agregar = (color) => {
    if (!colores.some((c) => normalizarEspacios(c) === normalizarEspacios(color))) {
      colores.push(color)
    }
  }
  for (const token of tokens) {
    if (token.tipo !== 'palabra') continue
    let color = mapa.get(token.valor)
    if (!color) {
      // Tolerancia a errores de escritura y plurales en colores del inventario.
      const candidato = token.valor
      // Evitar confundir componentes de nombres de modelo con colores
      const componentesModelo = ['blusa', 'lino', 'manga', 'corta', 'camisa', 'jeans']
      if (componentesModelo.includes(candidato.toLowerCase())) {
        color = null
      } else if (candidato.length >= 4 && !STOPWORDS.has(candidato) && !TALLAS_CONOCIDAS.has(candidato)) {
        let mejor = null
        let mejores = new Set()
        for (const base of coloresBase) {
          for (const variante of variantesPorColor.get(base)) {
            if (variante.length < 3) continue
            if (Math.abs(variante.length - candidato.length) > 1) continue
            const distancia = distanciaDamerau(candidato, variante)
            if (distancia > 1) continue
            if (mejor === null || distancia < mejor) {
              mejor = distancia
              mejores = new Set([base])
            } else if (distancia === mejor) {
              mejores.add(base)
            }
          }
        }
        if (mejor !== null && mejores.size === 1) color = [...mejores][0]
      }
    }
    if (!color) continue
    token.consumido = true
    agregar(color)
  }
  return colores
}

function extraerTallas(tokens) {
  const tallas = []
  const agregar = (valor) => {
    if (!tallas.includes(valor)) tallas.push(valor)
  }
  let contexto = false
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i]
    if (token.tipo === 'simbolo') {
      if (![',', '/'].includes(token.valor)) contexto = false
      continue
    }
    if (token.tipo !== 'palabra') {
      contexto = false
      continue
    }
    const valor = token.valor
    if (valor === 'talla') {
      contexto = true
      continue
    }
    if (contexto) {
      if (TALLAS_CONOCIDAS.has(valor)) {
        token.consumido = true
        agregar(valor)
        continue
      }
      if (['y', 'o', 'e', 'u'].includes(valor)) continue
      contexto = false
    }
    if (TALLAS_SIN_AMBIGUEDAD.has(valor)) {
      token.consumido = true
      agregar(valor)
      continue
    }
    if (valor === 'en' && i + 1 < tokens.length) {
      const siguiente = tokens[i + 1]
      if (siguiente.tipo === 'palabra' && TALLAS_CONOCIDAS.has(siguiente.valor)) {
        contexto = true
      }
    }
  }
  return tallas
}

const NO_MODELO = new Set([
  'prenda', 'producto', 'color', 'talla', 'modelo', 'existencia', 'unidad',
  'cantidad', 'total', 'resumen', 'valor', 'inventario', 'disponible',
  'precio', 'bs', 'dinero', 'caro', 'barato', 'agotado', 'reponer', 'poco',
  'cuanto', 'cual', 'que', 'tener', 'hay', 'buscar', 'querer', 'necesitar',
  'deber', 'mostrar', 'saber', 'mas', 'menos', 'mayor', 'menor', 'igual',
  'exacto', 'entre', 'desde', 'hasta', 'encima', 'debajo', 'sobre', 'minimo',
  'maximo', 'aprox', 'mismo', 'de', 'en', 'con', 'sin', 'para', 'por', 'a',
  'y', 'o', 'hola', 'gracias', 'favor', 'amigo', 'asistente', 'disponible',
  'cuesta', 'vale', 'sale', 'faltar', 'medida', 'diseno', 'poder',
  'es', 'son', 'esta', 'estan', 'este', 'estos', 'estas', 'ese', 'esa', 'eso',
  'esos', 'esas', 'algun', 'alguna', 'algunos', 'algunas', 'me', 'te', 'se',
  'nos', 'les', 'fue', 'ser', 'estar', 'tambien', 'ademas', 'entonces',
  'ahora', 'pero', 'solo', 'solamente', 'muy', 'aqui', 'alli', 'cuando',
  'como', 'donde', 'porque', 'si', 'no', 'lo', 'le', 'mi', 'mis', 'tu', 'tus',
  'su', 'sus', 'nuestro', 'nuestra', 'nuestros', 'nuestras', 'algo', 'alguien',
  'nada', 'nadie', 'quien', 'quienes', 'cuyo', 'cuya', 'alta', 'alto', 'altos',
  'altas', 'baja', 'bajo', 'bajos', 'bajas', 'poder', 'podria', 'podrias',
  'puede', 'pueden', 'puedo', 'puedes', 'haz', 'favor', 'porfavor', 'ayuda',
  'ayudame', 'actual', 'actualmente', 'aprox', 'sobre', 'aproximadamente',
  'distribuido', 'distribuida', 'distribuidos', 'distribuidas', 'distribucion',
  'desglose', 'desglosado', 'desglosada', 'desglosados', 'desglosadas',
])
const MODELOS_INVENTARIO = new Set([
  'Blusa de lino manga corta',
  'Jeans',
  'Camisa de Lino',
])
'Blusa de lino manga corta', 'Jeans', 'Camisa de Lino'

const PALABRAS_SALUDO = new Set(['hola', 'buenas', 'buenos', 'saludos', 'hey'])
const PALABRAS_GRACIAS = new Set(['gracias'])
const PALABRAS_TEMA_AJENO = /\b(?:peliculas?|cine|musica|canciones?|clima|lluvia|soleado|futbol|partido|noticias|chistes?|recetas?|poemas?|cuentos?|historias?|traduccion|traducir|programacion|programar|codigo|matematica|ecuaciones?|politica|elecciones|presidente|horoscopo|chismes?|deportes?)\b/
const VOCABULARIO_INVENTARIO = new Set([
  'prenda', 'producto', 'color', 'talla', 'modelo', 'existencia', 'unidad',
  'agotado', 'reponer', 'poco', 'inventario', 'valor', 'jeans', 'blusa', 'camisa',
])

function esConector(token) {
  return token && (token.tipo === 'simbolo' || ['de', 'del', 'en', 'con', 'sin', 'para', 'por', 'entre', 'desde', 'hasta', 'a', 'al', 'y', 'o', 'e', 'u'].includes(token.valor))
}

function buscarComparador(tokens, indice) {
  const previos = tokens.slice(Math.max(0, indice - 4), indice).filter((t) => t.tipo === 'palabra' && !t.consumido)
  const valores = previos.map((t) => t.valor)
  const ultimos = valores.slice(-3).join(' ')
  const dos = valores.slice(-2).join(' ')
  if (/(^| )(al menos)$/.test(dos) || /(^| )(como minimo)$/.test(dos) || ultimos.endsWith('como minimo') || valores.at(-1) === 'minimo' || valores.at(-1) === 'desde') return { op: '>=', desde: Math.max(0, indice - 3) }
  if (/(^| )(como maximo)$/.test(dos) || ultimos.endsWith('como maximo') || valores.at(-1) === 'maximo' || valores.at(-1) === 'hasta') return { op: '<=', desde: Math.max(0, indice - 3) }
  if (/(mas de|mayor a|mayor que|superior a|encima de|arriba de|por encima de)$/.test(ultimos) || valores.at(-1) === 'mayor' || (valores.at(-1) === 'mas' && valores.at(-2) === 'de')) return { op: '>', desde: Math.max(0, indice - 4) }
  if (/(menos de|menor a|menor que|inferior a|debajo de|por debajo de)$/.test(ultimos) || valores.at(-1) === 'menor' || valores.at(-1) === 'debajo' || (valores.at(-1) === 'mas' && valores.at(-2) === 'de')) return { op: '<', desde: Math.max(0, indice - 4) }
  if (/(exacto|justo|igual a|igual)$/.test(ultimos) || valores.at(-1) === 'exacto' || valores.at(-1) === 'igual') return { op: '=', desde: Math.max(0, indice - 3) }
  return null
}

function marcarConsumido(tokens, desde, hasta) {
  for (let i = Math.max(0, desde); i <= Math.min(tokens.length - 1, hasta); i += 1) {
    if (tokens[i].tipo === 'palabra' || tokens[i].tipo === 'numero' || tokens[i].tipo === 'simbolo') {
      tokens[i].consumido = true
    }
  }
}

function detectarAtributoNumero(tokens, indice, cuePrecio, cueExistencia) {
  const ventana = tokens.slice(Math.max(0, indice - 3), Math.min(tokens.length, indice + 4))
  const valores = ventana.map((t) => t.valor)
  const despues = tokens.slice(indice + 1, indice + 4).map((t) => t.valor)
  const antes = tokens.slice(Math.max(0, indice - 3), indice).map((t) => t.valor)
  if (despues.includes('bs') || antes.includes('bs') || valores.includes('precio') || valores.includes('caro') || valores.includes('barato')) return 'precio'
  if (despues.includes('unidad') || antes.includes('unidad') || valores.includes('existencia') || valores.includes('stock') || valores.includes('cantidad')) return 'existencia'
  if (despues.concat(antes).includes('prenda') || valores.includes('producto')) {
    if (cuePrecio && !cueExistencia) return 'precio'
    return 'existencia'
  }
  if (cuePrecio && !cueExistencia) return 'precio'
  if (cueExistencia) return 'existencia'
  return null
}

function extraerFiltrosNumericos(tokens, cuePrecio, cueExistencia, tallas) {
  const filtros = { precio: null, existencia: null }
  const numeros = []
  tokens.forEach((token, indice) => {
    if (token.tipo === 'numero' && !token.consumido) numeros.push(indice)
  })
  // Talla numérica: "talla 40".
  for (const indice of [...numeros]) {
    const anterior = tokens[indice - 1]
    if (anterior?.valor === 'talla' && Number.isInteger(tokens[indice].valor)) {
      const valor = String(tokens[indice].valor)
      if (!tallas.includes(valor)) tallas.push(valor)
      tokens[indice].consumido = true
      tokens[indice - 1].consumido = true
      const pos = numeros.indexOf(indice)
      if (pos >= 0) numeros.splice(pos, 1)
    }
  }
  let ambiguo = false
  // Rangos: "entre 50 y 150 Bs" / "de 50 a 150 Bs" / "entre 10 y 20 unidades".
  for (let i = 0; i < numeros.length - 1; i += 1) {
    const idx1 = numeros[i]
    const idx2 = numeros[i + 1]
    if (tokens[idx1].consumido || tokens[idx2].consumido) continue
    const entreMedio = tokens.slice(idx1 + 1, idx2).filter((t) => !t.consumido)
    const antes = tokens.slice(Math.max(0, idx1 - 2), idx1).map((t) => t.valor)
    const hayEntre = antes.includes('entre') || (antes.includes('de') && entreMedio.some((t) => ['a', 'hasta'].includes(t.valor)))
    if (!hayEntre || entreMedio.some((t) => t.tipo === 'numero')) continue
    const despues = tokens.slice(idx2 + 1, idx2 + 4).map((t) => t.valor)
    const ventanaAttr = detectarAtributoNumero(tokens, idx2, cuePrecio, cueExistencia) ||
      detectarAtributoNumero(tokens, idx1, cuePrecio, cueExistencia)
    let atributo = ventanaAttr
    if (despues.includes('unidad') || despues.includes('existencia')) atributo = 'existencia'
    if (despues.includes('bs')) atributo = 'precio'
    if (!atributo) {
      ambiguo = true
      atributo = 'existencia'
    }
    const min = Math.min(tokens[idx1].valor, tokens[idx2].valor)
    const max = Math.max(tokens[idx1].valor, tokens[idx2].valor)
    const filtro = { op: 'entre', min, max }
    if (atributo === 'precio') filtros.precio = filtro
    else filtros.existencia = filtro
    marcarConsumido(tokens, Math.max(0, idx1 - 2), idx2)
    i += 1
  }
  // Comparadores y valores sueltos.
  for (const indice of numeros) {
    const token = tokens[indice]
    if (token.consumido) continue
    let comparador = buscarComparador(tokens, indice)
    const attr = detectarAtributoNumero(tokens, indice, cuePrecio, cueExistencia)
    if (!comparador) {
      const siguiente = tokens[indice + 1]
      const anterior = tokens[indice - 1]
      if (attr === 'precio' || attr === 'existencia') {
        if (siguiente && !esConector(siguiente) && siguiente.tipo === 'palabra' && !['bs', 'unidad', 'unidades', 'precio', 'existencia', 'stock', 'producto', 'productos', 'prenda', 'prendas'].includes(siguiente.valor)) {
          // Número sin comparador ni unidad clara: puede ser un dato suelto.
        }
        comparador = { op: '=', desde: indice }
      } else if (anterior?.valor === 'con' || anterior?.valor === 'de') {
        comparador = { op: '=', desde: indice - 1 }
      }
    }
    if (!comparador) continue
    let atributo = attr
    if (!atributo) {
      ambiguo = true
      atributo = 'existencia'
    }
    if (tokens[indice + 1]?.valor === 'bs') atributo = 'precio'
    if (tokens[indice + 1]?.valor === 'unidad' || tokens[indice + 1]?.valor === 'existencia') atributo = 'existencia'
    const filtro = { op: comparador.op, valor: token.valor }
    if (atributo === 'precio') filtros.precio = filtro
    else filtros.existencia = filtro
    marcarConsumido(tokens, comparador.desde, indice + 3)
  }
  return { filtros, ambiguo }
}


export function interpretarMensaje(mensaje, productos) {
  const tokens = tokenizar(mensaje)
  const texto = normalizarTexto(mensaje)
  const colores = extraerColores(tokens, productos)
  const tallas = extraerTallas(tokens)
  const cuePrecio = tokens.some((t) => ['precio', 'bs', 'caro', 'barato'].includes(t.valor)) ||
    /\b(cuesta|cuestan|vale|valen|sale|salen|precio|precios|costo|coste|bs|bolivianos?)\b/.test(texto)
  const cueExistencia = tokens.some((t) => ['existencia', 'unidad', 'stock', 'cantidad'].includes(t.valor)) ||
    /\b(existencia|existencias|stock|unidades?|cantidad)\b/.test(texto)
  const { filtros: numericos, ambiguo: ambiguoNumero } = extraerFiltrosNumericos(tokens, cuePrecio, cueExistencia, tallas)

  const saludo = tokens.some((t) => PALABRAS_SALUDO.has(t.valor))
  const gracias = tokens.some((t) => PALABRAS_GRACIAS.has(t.valor))
  const flagAgotado = tokens.some((t) => t.valor === 'agotado') ||
    tokens.some((t, i) => t.valor === 'sin' && ['existencia', 'stock'].includes(tokens[i + 1]?.valor)) ||
    /\b(cero existencias|sin stock|no hay stock|no queda|no quedan)\b/.test(texto)
  const flagReponer = tokens.some((t) => t.valor === 'reponer')
  const flagPocas = tokens.some((t) => t.valor === 'poco') &&
    !numericos.existencia &&
    (tokens.some((t) => ['existencia', 'unidad', 'prenda', 'producto'].includes(t.valor)) || /poc[oa]s/.test(texto))
  const flagDinero = tokens.some((t) => t.valor === 'dinero')
  const flagValor = tokens.some((t) => t.valor === 'valor') || /\bvalor (del |de el )?inventario\b/.test(texto)
  const flagMostrar = tokens.some((t) => t.valor === 'mostrar')
  const flagTener = tokens.some((t) => ['tener', 'hay'].includes(t.valor))
  const hayCaro = tokens.some((t) => t.valor === 'caro')
  const hayBarato = tokens.some((t) => t.valor === 'barato')
  const hayPrecioToken = tokens.some((t) => t.valor === 'precio')
  const hayMas = tokens.some((t) => ['mas', 'mayor', 'maximo'].includes(t.valor))
  const hayMenos = tokens.some((t) => ['menos', 'menor', 'minimo'].includes(t.valor))
  const textoPregunta = texto.replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim()
  const preguntaCatalogoColor = /^(?:y\s+)?(?:cuales|que|cual)\s+(?:son\s+)?(?:los\s+|las\s+)?colores\s*(?:tengo|tienes|tiene|hay|manejan|maneja|venden|vende|existen|disponibles|en total)?$/.test(textoPregunta)
  const preguntaCatalogoTalla = /^(?:y\s+)?(?:cuales|que|cual)\s+(?:son\s+)?(?:los\s+|las\s+)?tallas\s*(?:tengo|tienes|tiene|hay|manejan|maneja|venden|vende|existen|disponibles|en total)?$/.test(textoPregunta)
  const regexDistribucion = /\b(?:por|segun)\s+(?:el\s+|la\s+)?(color|talla|modelo)\b|\b(?:de|en|para)\s+cada\s+(color|talla|modelo)\b|\bcada\s+(color|talla|modelo)\b|\bdistribu\w*\s+(?:por|en|segun)\s+(?:el\s+|la\s+)?(color|talla|modelo)\b/
  const coincidenciaDistribucion = texto.match(regexDistribucion)
  const grupoDistribucion = coincidenciaDistribucion
    ? (coincidenciaDistribucion[1] || coincidenciaDistribucion[2] || coincidenciaDistribucion[3] || coincidenciaDistribucion[4])
    : null
  const grupoConRanking = grupoDistribucion ? null : (hayMas || hayMenos) && !hayCaro && !hayBarato
  const hayGrupoColor = (tokens.some((t) => t.valor === 'color') && grupoConRanking) || grupoDistribucion === 'color' || preguntaCatalogoColor
  const hayGrupoTalla = (tokens.some((t) => t.valor === 'talla') && grupoConRanking) || grupoDistribucion === 'talla' || preguntaCatalogoTalla
  const hayGrupoModelo = (tokens.some((t) => t.valor === 'modelo') && grupoConRanking && !tokens.some((t) => t.valor === 'talla')) || grupoDistribucion === 'modelo'

  const esPreguntaCuantos = tokens.some((t) => t.valor === 'cuanto')
  const comparacionPrecio = Boolean(numericos.precio)
  const comparacionExistencia = Boolean(numericos.existencia)
  const superlativePrecio =
    (hayCaro || hayBarato) && !comparacionPrecio && !comparacionExistencia
      ? (hayCaro ? (hayMenos ? 'min' : 'max') : (hayMenos ? 'max' : 'min'))
      : null
  const superlativePrecio2 =
    !superlativePrecio && !comparacionPrecio && hayPrecioToken &&
    tokens.some((t) => ['alto', 'debajo', 'mas', 'menos', 'mayor', 'menor', 'maximo', 'minimo'].includes(t.valor))
      ? (tokens.some((t) => ['menos', 'menor', 'minimo', 'debajo'].includes(t.valor)) ? 'min' : 'max')
      : null
  const superlativo = superlativePrecio || superlativePrecio2

  const groupBy = hayGrupoColor ? 'color' : hayGrupoTalla ? 'talla' : hayGrupoModelo ? 'modelo' : null
  const ordenAgregado = groupBy
    ? (hayMenos && !hayMas ? 'min' : hayMas ? 'max' : null)
    : null
  const existeSuperlativoExistencia = !groupBy && !superlativo && !comparacionExistencia &&
    !comparacionPrecio && !flagReponer && (hayMas || hayMenos) &&
    tokens.some((t) => ['unidad', 'existencia', 'cantidad', 'prenda', 'poco', 'disponible'].includes(t.valor))

  const consumePalabrasClave = () => {
    for (const token of tokens) {
      if (token.tipo !== 'palabra') continue
      if (token.consumido) continue
      if (NO_MODELO.has(token.valor) || STOPWORDS.has(token.bruto) || STOPWORDS.has(token.valor)) {
        token.consumido = true
      }
    }
  }
  if (saludo) for (const t of tokens) if (PALABRAS_SALUDO.has(t.valor)) t.consumido = true
  if (gracias) for (const t of tokens) if (PALABRAS_GRACIAS.has(t.valor)) t.consumido = true
  consumePalabrasClave()
  for (const token of tokens) {
    if (token.tipo === 'palabra' && ['de', 'del', 'en', 'con', 'sin', 'para', 'por', 'a', 'al', 'y', 'o', 'e', 'u'].includes(token.valor)) {
      token.consumido = true
    }
  }
  const modelTerms = []
  for (const token of tokens) {
    if (token.tipo !== 'palabra' || token.consumido) continue
    const valor = token.valor
    if (valor.length < 2) continue
    if (!modelTerms.includes(valor)) modelTerms.push(valor)
    token.consumido = true
  }
  const permitirORModelos = /\s(y|o|e|u)\s|,/.test(normalizarTexto(mensaje))
  const filtros = {
    modelTerms,
    permitirORModelos,
    colores,
    tallas,
    precio: numericos.precio,
    existencia: numericos.existencia,
    agotado: flagAgotado,
  }

  // Tipo de pregunta y medida solicitada.
  let medida = null
  let kind = 'indefinido'
  const preguntaPrecio = hayPrecioToken && !comparacionPrecio && !flagReponer && !flagValor && !superlativo && !groupBy
  const preguntaColorSuelta = tokens.some((t) => t.valor === 'color') && colores.length === 0 && !groupBy
  const preguntaTallaSuelta = tokens.some((t) => t.valor === 'talla') && tallas.length === 0 && !groupBy
  const preguntaUnidadesSuelta = tokens.some((t) => ['unidad', 'existencia'].includes(t.valor)) &&
    !comparacionExistencia && !flagReponer && !groupBy && !esPreguntaCuantos && !flagAgotado
  const pideSoloInventario = tokens.some((t) => t.valor === 'inventario') &&
    modelTerms.length === 0 && colores.length === 0 && tallas.length === 0 &&
    !comparacionPrecio && !comparacionExistencia

  if (superlativo) {
    kind = 'superlativo'
    medida = esPreguntaCuantos && tokens.some((t) => ['unidad', 'existencia'].includes(t.valor))
      ? 'unidades'
      : 'precio'
  } else if (existeSuperlativoExistencia) {
    kind = 'superlativo'
    medida = 'existencia'
  } else if (groupBy) {
    kind = 'agregado'
    medida = tokens.some((t) => t.valor === 'producto') && !tokens.some((t) => ['unidad', 'prenda'].includes(t.valor))
      ? 'productos'
      : 'unidades'
  } else if (flagAgotado && flagReponer) {
    kind = 'agotadas_reposicion'
  } else if (flagAgotado) {
    kind = esPreguntaCuantos ? 'conteo' : 'agotadas'
    if (esPreguntaCuantos) {
      medida = tokens.some((t) => ['producto', 'prenda'].includes(t.valor)) ? 'productos' : 'unidades'
    }
  } else if (flagReponer) {
    kind = 'reposicion'
  } else if (flagPocas) {
    kind = 'pocas'
  } else if (pideSoloInventario && (esPreguntaCuantos || hayPrecioToken || flagMostrar || flagTener || flagValor || tokens.some((t) => ['total', 'resumen'].includes(t.valor)))) {
    kind = 'resumen'
  } else if (preguntaPrecio) {
    kind = 'aclaracion'
    medida = 'precio'
  } else if (preguntaUnidadesSuelta) {
    kind = 'aclaracion'
    medida = 'unidades'
  } else if (preguntaColorSuelta) {
    kind = 'aclaracion'
    medida = 'color'
  } else if (preguntaTallaSuelta) {
    kind = 'aclaracion'
    medida = 'talla'
  } else if (pideSoloInventario && !flagAgotado && !flagReponer && !flagPocas && !comparacionPrecio && !comparacionExistencia) {
    kind = 'resumen'
  } else if (ambiguoNumero) {
    kind = 'aclaracion'
    medida = 'comparacion'
  } else if (comparacionPrecio || comparacionExistencia) {
    if (esPreguntaCuantos && tokens.some((t) => ['producto', 'prenda', 'unidad', 'modelo'].includes(t.valor))) {
      kind = 'conteo'
      if (tokens.some((t) => ['producto', 'prenda'].includes(t.valor))) medida = 'productos'
      else if (tokens.some((t) => t.valor === 'modelo')) medida = 'modelos'
      else medida = 'unidades'
    } else {
      kind = 'filtro'
    }
  } else if (esPreguntaCuantos && !flagValor && (
      tokens.some((t) => ['prenda', 'producto', 'unidad', 'modelo'].includes(t.valor)) ||
      modelTerms.length > 0 || colores.length > 0 || tallas.length > 0
    )) {
    kind = 'conteo'
    if (tokens.some((t) => t.valor === 'producto')) medida = 'productos'
    else if (tokens.some((t) => t.valor === 'modelo')) medida = 'modelos'
    else medida = 'unidades'
  } else if (flagValor || (pideSoloInventario && (esPreguntaCuantos || hayPrecioToken || flagMostrar || flagTener || tokens.some((t) => ['total', 'resumen'].includes(t.valor))))) {
    kind = 'resumen'
  } else if (tokens.some((t) => t.valor === 'modelo')) {
    kind = 'modelos'
  } else if (flagTener || flagMostrar || modelTerms.length > 0 || colores.length > 0 || tallas.length > 0) {
    kind = 'filtro'
  } else if (saludo) {
    kind = 'saludo'
  } else if (gracias) {
    kind = 'agradecimiento'
  } else if (comparacionPrecio || comparacionExistencia) {
    kind = 'filtro'
  } else if (esPreguntaCuantos) {
    kind = 'aclaracion'
    medida = 'general'
  } else {
    kind = 'fuera_tema'
  }

  const tieneVocabularioInventario =
    tokens.some((t) => VOCABULARIO_INVENTARIO.has(t.valor)) ||
    colores.length > 0 ||
    tallas.length > 0
  if (PALABRAS_TEMA_AJENO.test(texto) && !tieneVocabularioInventario) {
    kind = 'fuera_tema'
    medida = null
  }

  const textoOriginal = normalizarTexto(mensaje)
  const tieneFiltro = modelTerms.length > 0 || colores.length > 0 || tallas.length > 0 ||
    Boolean(filtros.precio) || Boolean(filtros.existencia) || filtros.agotado
  let consultaAtributo = null
  const campoSuperlativo = superlativo ? 'precio' : existeSuperlativoExistencia ? 'existencia' : null
  const ordenSuperlativo = superlativo || (existeSuperlativoExistencia
    ? (hayMenos && !hayMas ? 'min' : 'max')
    : null)
  const terceraPersona = /\b(tiene|tienen)\b/.test(textoOriginal) && !/\b(tengo|tenemos|hay)\b/.test(textoOriginal)
  if (kind === 'conteo' && terceraPersona && !tieneFiltro && modelTerms.length === 0 &&
      !textoOriginal.includes('inventario') && !/\btotal\b/.test(textoOriginal)) {
    kind = 'aclaracion'
    consultaAtributo = 'unidades'
  }

  // Preguntas que piden un atributo de la conversación anterior.
  if (kind === 'aclaracion' || kind === 'indefinido') {
    if (tokens.some((t) => t.valor === 'color') && colores.length === 0) consultaAtributo = 'color'
    else if (hayPrecioToken && !comparacionPrecio) consultaAtributo = 'precio'
    else if (tokens.some((t) => ['unidad', 'existencia'].includes(t.valor)) && !esPreguntaCuantos) consultaAtributo = 'unidades'
    else if (tokens.some((t) => t.valor === 'talla') && tallas.length === 0) consultaAtributo = 'talla'
    else if (tokens.some((t) => t.valor === 'modelo') && modelTerms.length === 0) consultaAtributo = 'modelo'
  } else if (flagAgotado && flagReponer) {
    consultaAtributo = null
  }

  const inicioTexto = textoOriginal.replace(/^[^a-z0-9]+/, '')
  const empiezaSeguimiento = /^(y|e|entonces|ahora|pero|tambien|ademas)\b/i.test(inicioTexto)
  const referenciaSuEse = /\b(su|sus|ese|esa|eso|esos|esas)\b/.test(textoOriginal)
  const pideAtributoSinFiltro = consultaAtributo !== null && !tieneFiltro
  const tienePredicadoIndependiente = modelTerms.length > 0 ||
    comparacionPrecio || comparacionExistencia || Boolean(filtros.precio) || Boolean(filtros.existencia) ||
    Boolean(filtros.agotado)
  if (kind === 'fuera_tema' && tokens.some((t) => t.valor === 'modelo') &&
      (empiezaSeguimiento || referenciaSuEse)) {
    kind = 'modelos'
  }
  const sigueConversacion = pideAtributoSinFiltro || referenciaSuEse ||
    (empiezaSeguimiento && !tienePredicadoIndependiente)
  const esConsultaNuevaCompleta =
    ['agregado', 'agotadas', 'agotadas_reposicion', 'reposicion', 'pocas', 'resumen', 'saludo', 'agradecimiento', 'fuera_tema'].includes(kind) ||
    (kind === 'superlativo' && (tieneFiltro || !sigueConversacion)) ||
    (['filtro', 'conteo', 'aclaracion', 'modelos'].includes(kind) && !sigueConversacion)

  return {
    kind,
    medida,
    filtros,
    tokens,
    consultaAtributo,
    sigueConversacion,
    esConsultaNuevaCompleta,
    esPreguntaCuantos,
    tieneFiltro,
    campoSuperlativo,
    ordenSuperlativo,
    groupBy,
    ordenAgregado,
    hayCaro,
    hayBarato,
    hayPrecioToken,
    hayMas,
    hayMenos,
    flagReponer,
    flagDinero,
    flagValor,
    flagMostrar,
    flagTener,
    flagAgotado,
    flagPocas,
    saludo,
    gracias,
    textoOriginal,
  }
}

// --- SENTINEL ---
