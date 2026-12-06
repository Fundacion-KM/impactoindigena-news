import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mkdtempSync, rmSync, writeFileSync, mkdirSync, readdirSync, utimesSync, chmodSync, existsSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { opcionesDelArchivo, borrarRegistrosSinFecha } from './logger.js'

/**
 * El archivo de registro rotativo (pino-roll) y sus dos defectos de 2026:
 *
 * - A3: la limpieza ordenaba por numero, conservaba `server.54` a `server.67`
 *   (julio-agosto) para siempre y borraba cada dia los recientes.
 * - A4: borraba el archivo en uso; en un deploy el contenedor nuevo lo elegia y no
 *   podia abrirlo, y el `ENOENT` sin manejar tumbaba el arranque (3-nov-2026 00:57,
 *   19 y 26-oct).
 */
const require = createRequire(import.meta.url)
const { removeOldFiles } = require('pino-roll/lib/utils.js')

let dir: string
beforeEach(() => { dir = mkdtempSync(path.join(tmpdir(), 'voces-logs-')) })
afterEach(() => { rmSync(dir, { recursive: true, force: true }) })

const dia = (i: number) => new Date(Date.UTC(2026, 10, 3) - i * 864e5).toISOString().slice(0, 10)

describe('limpieza de pino-roll con nuestras opciones (pino-roll real)', () => {
  // En una rotación real la limpieza casi siempre lista el directorio ANTES de que
  // exista el archivo nuevo; a veces, después. Se prueban los dos órdenes: en
  // ninguno quedan más de 14 días, y el activo nunca se borra.
  for (const activoYaCreado of [false, true]) {
    it(`deja a lo más 14 días y no toca lo que no es suyo (activo ${activoYaCreado ? 'ya creado' : 'todavía sin crear'})`, async () => {
      for (let i = 20; i >= 1; i--) writeFileSync(path.join(dir, `server.${dia(i)}.1.log`), 'x')
      writeFileSync(path.join(dir, 'server.54.log'), 'x')
      writeFileSync(path.join(dir, 'otro.txt'), 'x')
      const o = opcionesDelArchivo(dir, 14)
      const activo = path.join(dir, `server.${dia(0)}.1.log`)
      if (activoYaCreado) writeFileSync(activo, 'x')

      await removeOldFiles({ ...o.limit, baseFile: path.join(dir, 'server'), dateFormat: o.dateFormat, extension: '.log', createdFileNames: [], newFileName: activo })
      if (!activoYaCreado) writeFileSync(activo, 'x') // el archivo nuevo aparece después de la limpieza

      const quedan = readdirSync(dir)
      const fechados = quedan.filter((f) => /\d{4}-\d{2}-\d{2}/.test(f)).sort()
      expect(fechados.length).toBeLessThanOrEqual(14)
      expect(fechados.length).toBeGreaterThanOrEqual(13)
      expect(quedan).toContain(path.basename(activo))
      expect(quedan).toContain('server.54.log')
      expect(quedan).toContain('otro.txt')
    })
  }
})

describe('borrarRegistrosSinFecha (el formato anterior al 3-nov-2026)', () => {
  const ahora = Date.UTC(2026, 10, 3, 12)
  const conFecha = (nombre: string, diasAtras: number) => {
    const ruta = path.join(dir, nombre)
    writeFileSync(ruta, 'x')
    const t = (ahora - diasAtras * 864e5) / 1000
    utimesSync(ruta, t, t)
  }

  it('borra solo server.<n>.log con más días que la retención', async () => {
    conFecha('server.54.log', 100)
    conFecha('server.67.log', 90)
    conFecha('server.1.log', 3)            // el último en uso: todavía en plazo
    conFecha(`server.${dia(30)}.1.log`, 30) // formato nuevo: lo maneja pino-roll
    conFecha('otro.log', 100)
    mkdirSync(path.join(dir, 'server.9.log')) // no es un archivo

    const borrados = await borrarRegistrosSinFecha(dir, 14, ahora)

    expect(borrados.sort()).toEqual(['server.54.log', 'server.67.log'])
    expect(readdirSync(dir).sort()).toEqual(['otro.log', 'server.1.log', `server.${dia(30)}.1.log`, 'server.9.log'].sort())
  })

  it('con un directorio que no existe devuelve vacío y no lanza', async () => {
    await expect(borrarRegistrosSinFecha(path.join(dir, 'no-existe'), 14, ahora)).resolves.toEqual([])
  })

  it('con días inválidos no borra nada (con NaN borraba todo, también el archivo en uso)', async () => {
    conFecha('server.9.log', 0)
    conFecha('server.54.log', 100)
    for (const dias of [Number.NaN, 0, -1, 1.5]) {
      await expect(borrarRegistrosSinFecha(dir, dias, ahora)).resolves.toEqual([])
    }
    expect(readdirSync(dir).sort()).toEqual(['server.54.log', 'server.9.log'])
  })

  it.skipIf(process.getuid?.() === 0)('si no puede leer el directorio por otra razón, lanza para que se registre', async () => {
    conFecha('server.54.log', 100)
    chmodSync(dir, 0o000)
    try {
      await expect(borrarRegistrosSinFecha(dir, 14, ahora)).rejects.toThrow()
    } finally {
      chmodSync(dir, 0o700)
    }
  })
})

/** Fecha UTC de hoy y de mañana: el hijo corre con TZ=UTC y puede cruzar la medianoche. */
const diasUtc = () => {
  const hoy = new Date()
  return [hoy, new Date(hoy.getTime() + 864e5)].map((d) => d.toISOString().slice(0, 10))
}

function arrancarHijo(cuerpo: string, env: Record<string, string> = {}) {
  const logger = fileURLToPath(new URL('./logger.ts', import.meta.url))
  const guion = path.join(dir, 'arrancar.ts')
  writeFileSync(guion, `
    async function main() {
      const { createLogger, fallasDelArchivoDeRegistro: fallas } = await import(${JSON.stringify(logger)})
      const log = createLogger('prueba-a4')
      const esperar = async (listo: () => boolean) => {
        for (const limite = Date.now() + 30_000; !listo(); ) {
          if (Date.now() > limite) throw new Error('el hijo no vio el estado esperado del archivo en 30 s')
          await new Promise((r) => setTimeout(r, 50))
        }
      }
      ${cuerpo}
    }
    main()
  `)
  const tsx = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../node_modules/.bin/tsx')
  return spawnSync(tsx, [guion], {
    env: { ...process.env, NODE_ENV: 'production', LOG_DIR: dir, TZ: 'UTC', ...env },
    encoding: 'utf8',
    timeout: 40_000,
  })
}

describe('un archivo de registro que no se puede abrir no tumba el servidor (A4)', () => {
  it('el proceso sigue, avisa una vez y sigue registrando por la salida estándar', () => {
    // El archivo del día es una carpeta: pino-roll lo elige y no puede abrirlo,
    // el mismo mecanismo del ENOENT del 3-nov-2026 (aquí EISDIR).
    for (const d of diasUtc()) mkdirSync(path.join(dir, `server.${d}.1.log`))
    const r = arrancarHijo(`
      for (let i = 0; i < 4; i++) { log.info({ i }, 'linea de prueba'); await new Promise((r) => setTimeout(r, 200)) }
      await esperar(() => fallas() > 0)
      log.info('fin sin caida')
      await new Promise((r) => setTimeout(r, 300))
    `)

    expect(r.status, r.stderr).toBe(0)
    expect(r.stdout).toContain('fin sin caida')
    expect(r.stdout.match(/linea de prueba/g)).toHaveLength(4)
    expect(r.stdout.match(/el archivo de registro fallo/g)).toHaveLength(1)
  }, 50_000)

  it('cuando el archivo vuelve a poder abrirse, se reconecta, lo avisa y escribe en él', () => {
    const carpetas = diasUtc().map((d) => path.join(dir, `server.${d}.1.log`))
    for (const c of carpetas) mkdirSync(c)
    const r = arrancarHijo(`
      const { rmdirSync } = await import('node:fs')
      log.info('antes de arreglar')
      // Se espera el hecho, no un tiempo: con 400 ms fijos, en una CI cargada
      // las carpetas se quitaban antes de que pino-roll intentara abrirlas.
      await esperar(() => fallas() > 0)
      for (const c of ${JSON.stringify(carpetas)}) rmdirSync(c)
      await esperar(() => fallas() === 0)
      log.info('despues de reconectar')
      await new Promise((r) => setTimeout(r, 500))
    `, { LOG_FILE_RETRY_MS: '300' })

    expect(r.status, r.stderr).toBe(0)
    expect(r.stdout.match(/el archivo de registro fallo/g)).toHaveLength(1)
    expect(r.stdout).toContain('el archivo de registro se recupero')
    const escrito = carpetas.filter((c) => existsSync(c)).map((c) => readFileSync(c, 'utf8')).join('')
    expect(escrito).toContain('despues de reconectar')
  }, 50_000)

  // Candado del 6-dic-2026. La primera prueba de este bloque caía cerca de 1 de
  // cada 30 veces con `RangeError ... offset ... Received -2` en
  // `thread-stream/index.js`, y el hijo moría con código 1: justo la caída que
  // este bloque vigila. En thread-stream 4.0.0, cuando el destino falla, el hilo
  // del archivo guarda -2 en la memoria compartida y DESPUÉS avisa con un mensaje.
  // Si una línea dejó programado su `nextFlush` y ese flush corre en el hueco, el
  // hilo principal escribe en la posición -2 y la excepción no la ataja nadie. Al
  // arrancar el servidor, cuando pino-roll intenta abrir el archivo, se escriben
  // muchas líneas seguidas. Lo arregló thread-stream 4.2.1 (pinojs/thread-stream#253).
  //
  // Aquí el orden se fuerza en vez de esperar la suerte: se escribe una línea, el
  // hilo principal se bloquea hasta que el destino ya falló y recién entonces
  // corre el flush pendiente. Con 4.0.0 cae siempre; con 4.2.1, nunca.
  it('si el hilo del archivo falla con una línea pendiente, el proceso no se cae (carrera de thread-stream)', () => {
    const destino = path.join(dir, 'destino-que-falla.mjs')
    writeFileSync(destino, `
      import { Writable } from 'node:stream'
      export default function ({ senal }) {
        const s = new Writable({ write (_c, _e, cb) { cb() } })
        setTimeout(() => {
          s.emit('error', new Error('no se pudo abrir el archivo (simulado)'))
          const a = new Int32Array(senal)
          Atomics.store(a, 0, 1)
          Atomics.notify(a, 0)
        }, 100)
        return s
      }
    `)
    const principal = path.join(dir, 'principal.cjs')
    const servidor = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
    writeFileSync(principal, `
      const pino = require('node:module').createRequire(${JSON.stringify(path.join(servidor, 'package.json'))})('pino')
      const senal = new SharedArrayBuffer(4)
      const t = pino.transport({ target: ${JSON.stringify(destino)}, options: { senal } })
      t.on('error', (err) => console.log('error manejado: ' + err.message))
      const log = pino(t)
      log.info('linea pendiente')
      console.log('espera: ' + Atomics.wait(new Int32Array(senal), 0, 0, 20_000))
      setTimeout(() => { console.log('sigue vivo'); process.exit(0) }, 300)
    `)

    const r = spawnSync(process.execPath, [principal], { encoding: 'utf8', timeout: 40_000 })

    // Si el destino no alcanzó a fallar durante la espera, la carrera no se forzó y la prueba no probaría nada.
    expect(r.stdout, r.stderr).toContain('espera: ok')
    expect(r.status, r.stderr).toBe(0)
    expect(r.stdout).toContain('error manejado: no se pudo abrir el archivo (simulado)')
    expect(r.stdout).toContain('sigue vivo')
  }, 50_000)
})
