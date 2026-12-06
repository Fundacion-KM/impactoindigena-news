import { describe, it, expect } from 'vitest'
import http from 'node:http'
import request from 'supertest'

// Candado del 6-dic-2026: la causa de las pruebas de rutas que fallaban al azar
// con 404, «socket hang up» o timeout.
//
// supertest hasta la 7.2.x levantaba el servidor de cada prueba con `listen(0)`,
// sin host (escucha en `::`, las dos familias), y despues se conectaba a
// 127.0.0.1. En macOS, al elegir el puerto para `::` el kernel no mira los
// sockets IPv4 atados a una direccion concreta: puede entregar un puerto que OTRO
// proceso de la maquina escucha en 127.0.0.1, y la peticion de la prueba le llega
// a ese proceso. Los servidores locales de la app de Claude escuchan asi y
// responden 404 a cualquier ruta desconocida. Que una corrida cayera en uno
// dependia de por donde iba el contador de puertos (en este Mac avanza en orden,
// `net.inet.tcp.randomize_ports: 0`), no del codigo ni de la cantidad de archivos.
//
// La 7.3.1 escucha en 127.0.0.1, la misma direccion a la que se conecta, y ahi el
// kernel si ve el puerto ocupado. Si esta prueba falla, se volvio a una version
// (o a un envoltorio propio) que escucha en `::`, y el fallo al azar vuelve.
describe('supertest escucha donde se conecta', () => {
  it('el servidor efimero de cada prueba escucha en 127.0.0.1, no en ::', async () => {
    let direccionDelServidor: string | undefined
    const app = (req: http.IncomingMessage, res: http.ServerResponse) => {
      // Con `listen(0)` sin host seria '::ffff:127.0.0.1' (socket de doble pila).
      direccionDelServidor = req.socket.localAddress
      res.end('ok')
    }

    const res = await request(app).get('/')

    expect(res.status).toBe(200)
    expect(direccionDelServidor).toBe('127.0.0.1')
  })
})
