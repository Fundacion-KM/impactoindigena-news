// A6 · antes y después de la analítica. Lee el CSV de docs/antes-despues-analitica-consulta.sql
// y aplica el MISMO puntaje del panel (server/src/lib/puntajeLector.ts).
// Uso: npx tsx analizar.ts <csv>
import { readFileSync } from 'node:fs'
import { puntuar, type Categoria } from '/Users/venancio/Claude Repo/vocesindigenas/server/src/lib/puntajeLector.ts'

const archivo = process.argv[2]
const lineas = readFileSync(archivo, 'utf8').trim().split('\n')
const cab = lineas[0].split(',')
// Los valores no traen comas (países, familias, proveedores de nube): split simple, comprobado abajo.
const filas = lineas.slice(1).map((l) => {
  const v = l.split(',')
  if (v.length !== cab.length) throw new Error(`fila con ${v.length} columnas: ${l}`)
  return Object.fromEntries(cab.map((c, i) => [c, v[i]])) as Record<string, string>
})

// Días que NO sirven: el 23 y el 24-nov (IP colapsada tras el corte a Cloudflare, 23-nov 18:06Z
// a 24-nov 03:12Z) y el 26-nov (corte a AWS, CLIENT_IP_FROM_RIGHT=3 con 2 entradas, ~12:29Z a 13:20Z).
const EXCLUIDOS = new Set(['2026-11-23', '2026-11-24', '2026-11-26'])
const HISPANOS = new Set(['CL', 'MX', 'AR', 'ES', 'CO', 'PE', 'BO', 'EC', 'GT', 'VE'])
const PAG: Record<string, number> = { '0': 0, '1': 1, '2-200': 2, '>200': 201 }
const periodo = (f: string) =>
  f < '2026-11-21' ? 'antes (6 a 20-nov, sin señales)' :
  f < '2026-11-23' ? 'P1 · 21-22 nov (Azure, sin Cloudflare)' :
  f < '2026-11-26' ? 'P2 · 25-nov (Cloudflare + Azure)' : 'P3 · 27-nov en adelante (Cloudflare + AWS)'

type Cuenta = { bruto: number; lector: number; dudoso: number; bot: number; sinSenales: number }
const vacia = (): Cuenta => ({ bruto: 0, lector: 0, dudoso: 0, bot: 0, sinSenales: 0 })
const mapas: Record<string, Map<string, Cuenta>> = {}
const sumar = (dim: string, clave: string, n: number, cat: Categoria | null) => {
  const m = (mapas[dim] ??= new Map())
  const c = m.get(clave) ?? vacia()
  c.bruto += n
  if (cat) c[cat] += n; else c.sinSenales += n
  m.set(clave, c)
}
const dias = new Map<string, Set<string>>()
const motivosHisp = new Map<string, number>()
const puntajesDudosos = new Map<number, number>()
const vistas = new Map<string, number>()
const robots = new Map<string, number>()
let excluidas = 0

for (const f of filas) {
  if (EXCLUIDOS.has(f.fecha)) { excluidas += Number(f.n); continue }
  const per = periodo(f.fecha)
  const n = Number(f.n)
  ;(dias.get(per) ?? dias.set(per, new Set()).get(per)!).add(f.fecha)
  if (f.tabla === 'vistas') { vistas.set(per, (vistas.get(per) ?? 0) + n); continue }
  if (f.tabla === 'robots') { if (f.fecha >= '2026-11-21') robots.set(`${f.country} · ${f.device}`, (robots.get(`${f.country} · ${f.device}`) ?? 0) + n); continue }

  let cat: Categoria | null = null
  if (f.con_senales === 't') {
    const r = puntuar({
      interactuo: f.interacted === 't', nube: f.net, origen: f.source_first,
      idioma: f.lang === 'coherente' || f.lang === 'incoherente' ? f.lang : 'sin_dato',
      dispositivo: f.device, paginas: PAG[f.paginas] ?? 0,
      vioFicha: f.saw_story === 't', vioBusqueda: f.saw_search === 't', vioOtra: f.saw_other === 't',
    })
    cat = r.categoria
    if (cat === 'dudoso') puntajesDudosos.set(r.puntaje, (puntajesDudosos.get(r.puntaje) ?? 0) + n)
    if (HISPANOS.has(f.country) && cat !== 'lector')
      for (const m of r.motivos) if (m.startsWith('−')) { const k = m.replace(/ \(.*\)$/, ''); motivosHisp.set(k, (motivosHisp.get(k) ?? 0) + n) }
  }
  sumar('periodo', per, n, cat)
  if (f.fecha < '2026-11-21') { sumar('pais_antes', f.country, n, null); continue }
  sumar('pais', f.country, n, cat)
  sumar('dispositivo', f.device, n, cat)
  sumar('grupo', HISPANOS.has(f.country) ? 'hispanohablantes' : 'resto', n, cat)
  if (HISPANOS.has(f.country)) sumar('hisp_disp', f.device, n, cat)
  if (cat) {
    sumar('origen', f.source_first || 'direct', n, cat)
    sumar('red', f.net || 'no es de nube', n, cat)
    sumar('interaccion', f.interacted === 't' ? 'interactuó' : 'sin interacción', n, cat)
    sumar('lang', f.lang, n, cat)
  }
}

const pct = (a: number, b: number) => (b ? ((100 * a) / b).toFixed(1).replace('.', ',') : '—')
const tabla = (dim: string, top = 12) => {
  const m = mapas[dim]; if (!m) return `(sin datos de ${dim})\n`
  const filas = [...m.entries()].sort((a, b) => b[1].bruto - a[1].bruto).slice(0, top)
  let s = `| ${dim} | bruto | lector | % lector | dudoso | bot | sin señales |\n|---|---:|---:|---:|---:|---:|---:|\n`
  for (const [k, c] of filas) s += `| ${k || '(vacío)'} | ${c.bruto} | ${c.lector} | ${pct(c.lector, c.bruto)} | ${c.dudoso} | ${c.bot} | ${c.sinSenales} |\n`
  return s
}

console.log(`Filas: ${filas.length} · excluidas por los días 23, 24 y 26-nov: ${excluidas}\n`)
console.log('## Por período (visitantes-día)\n')
let s = '| período | días | bruto | por día | lector | lectores por día | % lector | dudoso | bot | sin señales | vistas por día |\n|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|\n'
for (const [k, c] of [...mapas.periodo.entries()].sort()) {
  const d = dias.get(k)!.size
  s += `| ${k} | ${d} | ${c.bruto} | ${(c.bruto / d).toFixed(0)} | ${c.lector} | ${(c.lector / d).toFixed(1)} | ${pct(c.lector, c.bruto)} | ${c.dudoso} | ${c.bot} | ${c.sinSenales} | ${((vistas.get(k) ?? 0) / d).toFixed(0)} |\n`
}
console.log(s)
for (const dim of ['grupo', 'pais', 'dispositivo', 'hisp_disp', 'origen', 'red', 'interaccion', 'lang']) { console.log(`## ${dim}\n`); console.log(tabla(dim)) }
console.log('## pais_antes (6 a 20-nov)\n'); console.log(tabla('pais_antes'))
console.log('## Dudosos por puntaje\n'); console.log([...puntajesDudosos.entries()].sort((a, b) => a[0] - b[0]).map(([p, n]) => `${p}: ${n}`).join(' · '))
console.log('\n## Lo que restó a hispanohablantes que no quedaron como lector\n'); console.log([...motivosHisp.entries()].sort((a, b) => b[1] - a[1]).map(([m, n]) => `${m}: ${n}`).join('\n'))
console.log('\n## Robots declarados desde el 21-nov (superficie · familia)\n'); console.log([...robots.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([m, n]) => `${m}: ${n}`).join('\n'))
