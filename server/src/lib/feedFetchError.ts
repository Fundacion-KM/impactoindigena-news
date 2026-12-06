/**
 * Marca de `feeds.last_crawl_result` para un rastreo en que no se pudo
 * descargar o leer el feed (404, 403, XML invalido, tiempo agotado, o que el
 * rastreo reviente). La escribe el rastreador y la lee el piso de salud de
 * `crawl_feeds` (6B5): por eso vive aqui y no en uno de los dos lados.
 */
export const FEED_ERROR_PREFIX = 'Feed error'

/** `last_crawl_result` de un rastreo con la descarga caida. La columna se corta a 200. */
export function feedErrorResult(message: string): string {
  return `${FEED_ERROR_PREFIX}: ${message}`.slice(0, 200)
}
