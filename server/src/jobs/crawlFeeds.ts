import { crawlAllDueFeeds } from '../services/crawler.js'
import { getFeedFetchHealth } from '../services/feed.js'
import { config } from '../config.js'
import { createLogger } from '../lib/logger.js'

const log = createLogger('crawl_feeds')

/** Cuantas fuentes caidas se nombran en el error; el resto va como «y N más». */
const SAMPLE_SIZE = 5

export async function runCrawlFeeds(): Promise<void> {
  log.info('starting crawl')
  const results = await crawlAllDueFeeds()
  const totalNew = results.reduce((sum, r) => sum + r.newStories, 0)
  const totalErrors = results.reduce((sum, r) => sum + r.errors, 0)

  // Piso de salud (6B5, 6-dic-2026). Hasta hoy este job solo registraba
  // totales y nunca fallaba: un rastreador que no baja nada se veia igual que
  // uno sano. Se mide DESPUES de rastrear, asi lo hecho queda hecho, y sobre la
  // foto de las fuentes activas: ver `config.crawl.maxFeedErrorRatio`.
  const health = await getFeedFetchHealth()
  log.info(
    { feedCount: results.length, newStories: totalNew, errors: totalErrors, activeFeeds: health.active, feedErrors: health.failing.length },
    'crawl finished',
  )

  const max = config.crawl.maxFeedErrorRatio
  if (!(max > 0 && max <= 1)) {
    // Con NaN la comparacion de abajo nunca da verdadero: un piso ilegible
    // seria un piso que no avisa nunca, que es el hueco que esto cierra.
    throw new Error(`CRAWL_MAX_FEED_ERROR_RATIO debe ser un número mayor que 0 y hasta 1; vale ${max}`)
  }
  if (health.active === 0) return

  const ratio = health.failing.length / health.active
  if (ratio <= max) return

  const named = health.failing.slice(0, SAMPLE_SIZE).join(', ')
  const rest = health.failing.length - SAMPLE_SIZE
  throw new Error(
    `crawl_feeds: ${health.failing.length} de ${health.active} fuentes activas (${percent(ratio)} %) ` +
      `terminaron su último rastreo sin poder descargar el feed; el piso es ${percent(max)} % (CRAWL_MAX_FEED_ERROR_RATIO). ` +
      (rest > 0 ? `${named} y ${rest} más` : named),
  )
}

/** 0,50909 → «50,9»: un decimal, coma decimal. */
function percent(ratio: number): string {
  return String(Math.round(ratio * 1000) / 10).replace('.', ',')
}
