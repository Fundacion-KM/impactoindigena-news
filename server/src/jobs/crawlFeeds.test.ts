import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { config } from '../config.js'

const mockCrawlAllDueFeeds = vi.hoisted(() => vi.fn())
const mockGetFeedFetchHealth = vi.hoisted(() => vi.fn())

vi.mock('../services/crawler.js', () => ({ crawlAllDueFeeds: mockCrawlAllDueFeeds }))
vi.mock('../services/feed.js', () => ({ getFeedFetchHealth: mockGetFeedFetchHealth }))

const { runCrawlFeeds } = await import('./crawlFeeds.js')

// 6B5, 6-dic-2026: hasta hoy el job solo registraba totales y nunca fallaba.
// El piso mide la foto de `last_crawl_result` sobre las fuentes activas, la
// misma que midio el Anexo C.3 del plan (30 de 146, 20,5 %), y no los fallos
// de la corrida: un feed caido se reintenta en las tres corridas siguientes y
// en cada corrida los rotos pesan de mas.
describe('runCrawlFeeds · piso de salud de las fuentes', () => {
  const crawl = config.crawl as { maxFeedErrorRatio: number }
  const original = crawl.maxFeedErrorRatio
  const titles = (n: number) => Array.from({ length: n }, (_, i) => `Fuente ${i + 1}`)

  beforeEach(() => {
    vi.clearAllMocks()
    mockCrawlAllDueFeeds.mockResolvedValue([])
  })
  afterEach(() => { crawl.maxFeedErrorRatio = original })

  it('con la foto del 6-dic (30 de 146 caidas, 20,5 %) termina bien', async () => {
    mockGetFeedFetchHealth.mockResolvedValue({ active: 146, failing: titles(30) })

    await expect(runCrawlFeeds()).resolves.toBeUndefined()
  })

  it('con mas de la mitad de las activas sin poder descargar, termina con error que las nombra', async () => {
    mockGetFeedFetchHealth.mockResolvedValue({ active: 110, failing: titles(56) })

    const err = await runCrawlFeeds().then(() => null, (e: Error) => e)
    expect(err?.message).toMatch(/56 de 110 fuentes activas \(50,9 %\) terminaron su último rastreo sin poder descargar el feed/)
    expect(err?.message).toMatch(/el piso es 50 % \(CRAWL_MAX_FEED_ERROR_RATIO\)/)
    expect(err?.message).toMatch(/Fuente 1, Fuente 2, Fuente 3, Fuente 4, Fuente 5 y 51 más$/)
  })

  it('el error sale despues de rastrear: lo hecho queda hecho', async () => {
    mockGetFeedFetchHealth.mockResolvedValue({ active: 4, failing: titles(4) })

    await expect(runCrawlFeeds()).rejects.toThrow(/4 de 4 fuentes activas \(100 %\).*Fuente 1, Fuente 2, Fuente 3, Fuente 4$/)
    expect(mockCrawlAllDueFeeds).toHaveBeenCalledTimes(1)
  })

  it('justo la mitad no es error: el piso se cruza, no se toca', async () => {
    mockGetFeedFetchHealth.mockResolvedValue({ active: 110, failing: titles(55) })

    await expect(runCrawlFeeds()).resolves.toBeUndefined()
  })

  it('sin fuentes activas no hay nada que medir', async () => {
    mockGetFeedFetchHealth.mockResolvedValue({ active: 0, failing: [] })

    await expect(runCrawlFeeds()).resolves.toBeUndefined()
  })

  it('respeta un piso configurado', async () => {
    crawl.maxFeedErrorRatio = 0.35
    mockGetFeedFetchHealth.mockResolvedValue({ active: 100, failing: titles(36) })

    await expect(runCrawlFeeds()).rejects.toThrow(/36 de 100 fuentes activas \(36 %\).*el piso es 35 %/)
  })

  it('un piso fuera de (0, 1] falla en vez de no avisar nunca, y el rastreo igual corre', async () => {
    crawl.maxFeedErrorRatio = Number.NaN // p. ej. CRAWL_MAX_FEED_ERROR_RATIO=mitad
    mockGetFeedFetchHealth.mockResolvedValue({ active: 110, failing: titles(1) })

    await expect(runCrawlFeeds()).rejects.toThrow(/CRAWL_MAX_FEED_ERROR_RATIO debe ser un número mayor que 0 y hasta 1/)
    expect(mockCrawlAllDueFeeds).toHaveBeenCalledTimes(1)
  })
})
