import { afterAll, afterEach } from 'vitest'
import { createRequire, syncBuiltinESMExports } from 'node:module'
import { isIP } from 'node:net'

/**
 * Las pruebas del servidor no salen a la red (candado del 6-dic-2026).
 *
 * Ese día, con la red del Mac caída, fallaron 32 pruebas de `extractor` y
 * `rssParser` con «Could not resolve host: example.com». Simulaban axios, pero
 * `assertUrlAllowed` (`utils/urlValidation.ts`) resolvía el DNS de verdad, y
 * `story-carousel.test.ts` descargaba de verdad desde biobiochile.cl. Con red
 * pasaban, así que nadie lo veía: una prueba que depende de internet falla por
 * algo ajeno al código, y además le pega a sitios de terceros en cada corrida.
 *
 * Este archivo corre antes de cada archivo de prueba (`setupFiles` en
 * `vitest.config.ts`). Bloquea la resolución de nombres que no sean `localhost`
 * ni una IP literal, y las conexiones TCP que no vayan a loopback (supertest
 * escucha y se conecta en 127.0.0.1, eso sigue pasando). La prueba que lo intente
 * FALLA, aunque el código atrape el error: si solo se bloqueara, un `catch` que
 * devuelve `null` dejaría la prueba en verde sin haber probado lo que dice.
 *
 * Para una prueba que necesita resolver un nombre, simular el DNS como ya lo
 * hacen `urlValidation.test.ts` y `extract-og-image.test.ts`:
 *   `vi.mock('node:dns/promises', () => ({ lookup: ... }))`
 * Un `vi.mock` del archivo de prueba reemplaza el módulo entero y este guardia
 * no interviene.
 */

const require = createRequire(import.meta.url)
const dns = require('node:dns')
const net = require('node:net')

const intentos: string[] = []
const LOOPBACK = new Set(['localhost', '127.0.0.1', '::1', '::ffff:127.0.0.1', '0.0.0.0', '::'])
const esLocal = (host: unknown) =>
  host === undefined || host === null || host === '' || (typeof host === 'string' && (LOOPBACK.has(host) || host.endsWith('.localhost')))

function bloqueado(que: string, code: string): NodeJS.ErrnoException {
  intentos.push(que)
  const err = new Error(`prueba sin red: ${que} bloqueado`) as NodeJS.ErrnoException
  err.code = code
  return err
}

// --- Resolución de nombres: dns.lookup (callback y promesa) y la familia resolve*/reverse.
const lookupOriginal = dns.lookup
dns.lookup = function lookup(hostname: string, ...resto: any[]) {
  if (isIP(hostname) || esLocal(hostname)) return lookupOriginal.call(this, hostname, ...resto)
  const cb = resto[resto.length - 1]
  const err = bloqueado(`dns.lookup(${hostname})`, 'ENOTFOUND')
  if (typeof cb === 'function') process.nextTick(cb, err)
}

const lookupPromesaOriginal = dns.promises.lookup
dns.promises.lookup = async function lookup(hostname: string, ...resto: any[]) {
  if (isIP(hostname) || esLocal(hostname)) return lookupPromesaOriginal.call(this, hostname, ...resto)
  throw bloqueado(`dns.lookup(${hostname})`, 'ENOTFOUND')
}

const consultas = (o: Record<string, any>) => Object.keys(o).filter((k) => /^(resolve|reverse|lookupService)/.test(k) && typeof o[k] === 'function')
for (const nombre of consultas(dns)) {
  dns[nombre] = function (destino: string, ...resto: any[]) {
    const cb = resto[resto.length - 1]
    const err = bloqueado(`dns.${nombre}(${destino})`, 'ECONNREFUSED')
    if (typeof cb === 'function') process.nextTick(cb, err)
  }
}
for (const nombre of consultas(dns.promises)) {
  dns.promises[nombre] = async (destino: string) => {
    throw bloqueado(`dns.promises.${nombre}(${destino})`, 'ECONNREFUSED')
  }
}
for (const proto of [dns.Resolver.prototype, dns.promises.Resolver.prototype]) {
  for (const nombre of ['resolve', 'resolve4', 'resolve6', 'resolveAny', 'resolveCaa', 'resolveCname', 'resolveMx', 'resolveNaptr', 'resolveNs', 'resolvePtr', 'resolveSoa', 'resolveSrv', 'resolveTxt', 'reverse']) {
    proto[nombre] = function (destino: string, ...resto: any[]) {
      const err = bloqueado(`Resolver.${nombre}(${destino})`, 'ECONNREFUSED')
      const cb = resto[resto.length - 1]
      if (proto === dns.promises.Resolver.prototype) return Promise.reject(err)
      if (typeof cb === 'function') process.nextTick(cb, err)
    }
  }
}
syncBuiltinESMExports() // que `import { lookup } from 'node:dns/promises'` vea lo mismo

// --- Conexiones TCP: todo net.Socket (http, https, tls, fetch) pasa por connect.
const connectOriginal = net.Socket.prototype.connect
net.Socket.prototype.connect = function connect(this: any, ...args: any[]) {
  // `net.connect()` llega con los argumentos ya normalizados: [[opciones, cb]].
  const primero = Array.isArray(args[0]) ? args[0][0] : args[0]
  let host: unknown
  let puerto: unknown
  let ruta: unknown
  if (primero !== null && typeof primero === 'object') {
    ;({ host, port: puerto, path: ruta } = primero)
  } else if (typeof primero === 'number' || (typeof primero === 'string' && /^\d+$/.test(primero))) {
    puerto = primero
    host = typeof args[1] === 'string' ? args[1] : undefined
  } else if (typeof primero === 'string') {
    ruta = primero
  }
  if (ruta || esLocal(host)) return connectOriginal.apply(this, args)
  const err = bloqueado(`conexión a ${String(host)}:${String(puerto)}`, 'ECONNREFUSED')
  process.nextTick(() => this.destroy(err))
  return this
}

function revisar(cuando: string) {
  if (intentos.length === 0) return
  const lista = [...new Set(intentos.splice(0))].join(', ')
  throw new Error(
    `${cuando} intentó salir a la red: ${lista}. Las pruebas no dependen de internet: ` +
      `simular el DNS (vi.mock('node:dns/promises')) o la descarga. Ver src/test/sin-red.ts.`,
  )
}

afterEach(() => revisar('Esta prueba'))
afterAll(() => revisar('Este archivo (fuera de una prueba)'))
