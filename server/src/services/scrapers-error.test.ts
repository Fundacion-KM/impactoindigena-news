import { describe, it, expect, vi, beforeEach } from 'vitest'

// 6A6 (6-dic-2026): los lectores de HTML se tragaban sus fallos. Un 403 o un
// tiempo agotado devolvia `items: []` sin `error`, y el rastreador lo anotaba
// como «No items in feed» con `hadSuccess: true`: un lector roto se veia como
// una fuente tranquila, y no entraba en la cuenta de «Feed error» que mide la
// salud de las fuentes. `ParseFeedResult.error` existe justo para separar los
// dos casos (rssParser.ts); los RSS ya lo usan.

const mockGet = vi.hoisted(() => vi.fn())
vi.mock('axios', () => ({ default: { get: mockGet } }))
vi.mock('../lib/retry.js', () => ({ withRetry: (fn: () => unknown) => fn() }))
vi.mock('../lib/crawlLimiter.js', () => ({ crawlLimiter: { run: (_url: string, fn: () => unknown) => fn() } }))
vi.mock('../lib/logger.js', () => ({
  createLogger: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }),
}))

const { scrapeElMostrador, ELMOSTRADOR_FEED_URL } = await import('./elMostradorScraper.js')
const { scrapeBioBio, BIOBIO_FEED_URL } = await import('./biobioScraper.js')
const { scrapeConadi, CONADI_FEED_URL } = await import('./conadiScraper.js')
const { scrapeDISD, DISD_NEWS_URL } = await import('./disdScraper.js')
const { scrapeElDesconcierto, DESCONCIERTO_FEED_URL } = await import('./elDesconciertoScraper.js')

const http403 = () => Object.assign(new Error('Request failed with status code 403'), {
  isAxiosError: true,
  response: { status: 403 },
})

describe('lectores de HTML: un fallo se informa como error, no como cero noticias', () => {
  beforeEach(() => {
    mockGet.mockReset()
    mockGet.mockRejectedValue(http403())
  })

  const casos = [
    ['El Mostrador', () => scrapeElMostrador(ELMOSTRADOR_FEED_URL)],
    ['BioBioChile', () => scrapeBioBio(BIOBIO_FEED_URL)],
    ['CONADI', () => scrapeConadi(CONADI_FEED_URL)],
    ['DISD', () => scrapeDISD(DISD_NEWS_URL)],
    ['El Desconcierto', () => scrapeElDesconcierto(DESCONCIERTO_FEED_URL)],
  ] as const

  for (const [nombre, correr] of casos) {
    it(`${nombre}: un 403 devuelve error`, async () => {
      const r = await correr()
      expect(r.items).toEqual([])
      expect(r.error).toBe('HTTP 403')
    })
  }
})

describe('El Desconcierto: una seccion caida no tumba a las otras', () => {
  const listado = `<a class="news-article" href="/nacional/una-nota-n123456"><span class="news-article__title">Una nota</span></a>`

  beforeEach(() => {
    mockGet.mockReset()
  })

  it('si responde al menos una seccion, entrega sus noticias y sin error', async () => {
    mockGet
      .mockResolvedValueOnce({ data: listado })
      .mockRejectedValueOnce(http403())
      .mockRejectedValueOnce(http403())

    const r = await scrapeElDesconcierto(DESCONCIERTO_FEED_URL)

    expect(r.items.map(i => i.url)).toEqual(['https://www.eldesconcierto.cl/nacional/una-nota-n123456'])
    expect(r.error ?? null).toBeNull()
  })

  it('si caen las tres, es un error con el motivo de la primera', async () => {
    mockGet.mockRejectedValue(http403())

    const r = await scrapeElDesconcierto(DESCONCIERTO_FEED_URL)

    expect(r.items).toEqual([])
    expect(r.error).toBe('HTTP 403')
  })
})
