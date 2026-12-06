import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { config } from '../config.js'

const mockGetStoryIdsByStatus = vi.hoisted(() => vi.fn())
const mockPreAssessStories = vi.hoisted(() => vi.fn())

vi.mock('../services/story.js', () => ({
  getStoryIdsByStatus: mockGetStoryIdsByStatus,
}))
vi.mock('../services/analysis.js', () => ({
  preAssessStories: mockPreAssessStories,
}))

const { runPreassessStories } = await import('./preassessStories.js')

describe('runPreassessStories', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('pre-assesses all fetched stories', async () => {
    mockGetStoryIdsByStatus.mockResolvedValue(['story-1', 'story-2'])
    mockPreAssessStories.mockResolvedValue([
      { storyId: 'story-1', rating: 3, emotionTag: 'calm' },
      { storyId: 'story-2', rating: 5, emotionTag: 'calm' },
    ])

    await runPreassessStories()

    expect(mockGetStoryIdsByStatus).toHaveBeenCalledWith('fetched', { hoursAgo: 14 * 24 })
    expect(mockPreAssessStories).toHaveBeenCalledWith(['story-1', 'story-2'])
  })

  it('termina con error si el primer pase deja pasar menos de la mitad', async () => {
    // La corrida persiste lo que pudo, pero el scheduler tiene que enterarse:
    // antes esto aparecia como "completado" con 888 de 889 lotes caidos.
    const ids = Array.from({ length: 10 }, (_, i) => `story-${i}`)
    mockGetStoryIdsByStatus
      .mockResolvedValueOnce(ids)          // pase 1
      .mockResolvedValueOnce(ids.slice(1)) // remaining tras el pase 1
      .mockResolvedValueOnce(ids.slice(1)) // pase 2
      .mockResolvedValue([])               // remaining tras el pase 2: nada
    mockPreAssessStories
      .mockResolvedValueOnce([{ storyId: 'story-0', rating: 3, emotionTag: 'calm', narrativeFrame: null }])
      .mockResolvedValueOnce(ids.slice(1).map(id => ({ storyId: id, rating: 3, emotionTag: 'calm', narrativeFrame: null })))

    await expect(runPreassessStories()).rejects.toThrow(/solo 1 de 10 historias pasaron en el primer pase \(10 %\)/)
    // El segundo pase igual corrio: el error no corta el trabajo, lo reporta.
    expect(mockPreAssessStories).toHaveBeenCalledTimes(2)
  })

  it('termina con error si el primer pase no avanza nada', async () => {
    mockGetStoryIdsByStatus.mockResolvedValue(['story-1', 'story-2'])
    mockPreAssessStories.mockResolvedValue([])

    await expect(runPreassessStories()).rejects.toThrow(/0 de 2 historias pasaron en el primer pase/)
    expect(mockPreAssessStories).toHaveBeenCalledTimes(1)
  })

  it('unos rezagados que no avanzan en un pase posterior no son un error', async () => {
    // 12-oct: la primera corrida sana hizo 4.135 de 4.145 y el ultimo lote de 10
    // volvio con un 400 de Azure en cada pase. Eso se registra, no se alerta.
    const ids = Array.from({ length: 20 }, (_, i) => `story-${i}`)
    mockGetStoryIdsByStatus
      .mockResolvedValueOnce(ids)              // pase 1
      .mockResolvedValueOnce(['story-19'])     // remaining
      .mockResolvedValueOnce(['story-19'])     // pase 2
    mockPreAssessStories
      .mockResolvedValueOnce(ids.slice(0, 19).map(id => ({ storyId: id, rating: 2, emotionTag: 'calm', narrativeFrame: null })))
      .mockResolvedValueOnce([])

    await expect(runPreassessStories()).resolves.toBeUndefined()
    expect(mockPreAssessStories).toHaveBeenCalledTimes(2)
  })

  it('no lanza cuando el primer pase es sano aunque queden rezagadas', async () => {
    mockGetStoryIdsByStatus
      .mockResolvedValueOnce(['story-1', 'story-2', 'story-3'])
      .mockResolvedValueOnce(['story-3'])
      .mockResolvedValueOnce(['story-3'])
      .mockResolvedValue([])
    mockPreAssessStories
      .mockResolvedValueOnce([
        { storyId: 'story-1', rating: 3, emotionTag: 'calm', narrativeFrame: 'alianza' },
        { storyId: 'story-2', rating: 5, emotionTag: 'calm', narrativeFrame: null },
      ])
      .mockResolvedValueOnce([{ storyId: 'story-3', rating: 2, emotionTag: 'calm', narrativeFrame: null }])

    await expect(runPreassessStories()).resolves.toBeUndefined()
  })

  describe('tope de historias por corrida (6B1, 6-dic-2026)', () => {
    // Con la cola en 8.882 el unico freno era que el job fallara, y no fallaba.
    // Ahora una corrida procesa a lo mas el tope y avisa del resto.
    const preassess = config.preassess as { maxStoriesPerRun: number }
    const original = preassess.maxStoriesPerRun
    afterEach(() => { preassess.maxStoriesPerRun = original })

    const ok = (ids: string[]) => ids.map(id => ({ storyId: id, rating: 2, emotionTag: 'calm', narrativeFrame: null }))

    it('con la cola sobre el tope procesa solo las mas recientes y termina con error que lo dice', async () => {
      preassess.maxStoriesPerRun = 3
      const queue = ['s0', 's1', 's2', 's3', 's4'] // dateCrawled desc: s0 es la mas reciente
      mockGetStoryIdsByStatus
        .mockResolvedValueOnce(queue)              // pase 1
        .mockResolvedValueOnce(['s3', 's4'])       // remaining: las de fuera del tope siguen en fetched
      mockPreAssessStories.mockResolvedValueOnce(ok(['s0', 's1', 's2']))

      await expect(runPreassessStories()).rejects.toThrow(
        /la cola tenía 5 historias y el tope por corrida es 3 \(PREASSESS_MAX_STORIES_PER_RUN\); se tomaron las 3 más recientes y 2 quedan para las corridas siguientes/,
      )
      expect(mockPreAssessStories).toHaveBeenCalledTimes(1)
      expect(mockPreAssessStories).toHaveBeenCalledWith(['s0', 's1', 's2'])
    })

    it('los reintentos se quedan en la seleccion de la corrida y no toman las de fuera del tope', async () => {
      preassess.maxStoriesPerRun = 3
      mockGetStoryIdsByStatus
        .mockResolvedValueOnce(['s0', 's1', 's2', 's3', 's4']) // pase 1
        .mockResolvedValueOnce(['s2', 's3', 's4'])             // remaining tras el pase 1
        .mockResolvedValueOnce(['s2', 's3', 's4'])             // pase 2
        .mockResolvedValueOnce(['s3', 's4'])                   // remaining tras el pase 2
      mockPreAssessStories
        .mockResolvedValueOnce(ok(['s0', 's1']))
        .mockResolvedValueOnce(ok(['s2']))

      await expect(runPreassessStories()).rejects.toThrow(/la cola tenía 5 historias/)
      expect(mockPreAssessStories).toHaveBeenCalledTimes(2)
      expect(mockPreAssessStories).toHaveBeenNthCalledWith(2, ['s2'])
    })

    it('con la cola en el tope exacto no hay error', async () => {
      preassess.maxStoriesPerRun = 3
      mockGetStoryIdsByStatus
        .mockResolvedValueOnce(['s0', 's1', 's2'])
        .mockResolvedValueOnce([])
      mockPreAssessStories.mockResolvedValueOnce(ok(['s0', 's1', 's2']))

      await expect(runPreassessStories()).resolves.toBeUndefined()
    })

    it('si ademas el primer pase es malo, el error dice las dos cosas', async () => {
      preassess.maxStoriesPerRun = 4
      mockGetStoryIdsByStatus
        .mockResolvedValueOnce(['s0', 's1', 's2', 's3', 's4', 's5'])
        .mockResolvedValueOnce(['s1', 's2', 's3', 's4', 's5'])
        .mockResolvedValueOnce(['s1', 's2', 's3', 's4', 's5'])
      mockPreAssessStories
        .mockResolvedValueOnce(ok(['s0']))
        .mockResolvedValueOnce([])

      const err = await runPreassessStories().then(() => null, (e: Error) => e)
      expect(err?.message).toMatch(/solo 1 de 4 historias pasaron en el primer pase \(25 %\)/)
      expect(err?.message).toMatch(/la cola tenía 6 historias y el tope por corrida es 4/)
    })

    it('anota en la corrida la cola con que arranco, no la recortada (6B3)', async () => {
      preassess.maxStoriesPerRun = 3
      mockGetStoryIdsByStatus
        .mockResolvedValueOnce(['s0', 's1', 's2', 's3', 's4'])
        .mockResolvedValueOnce(['s3', 's4'])
      mockPreAssessStories.mockResolvedValueOnce(ok(['s0', 's1', 's2']))
      const { newRunContext, runInContext } = await import('../lib/runContext.js')
      const ctx = newRunContext('preassess_stories')

      await runInContext(ctx, () => runPreassessStories()).catch(() => {})

      expect(ctx.queueDepth).toBe(5)
      // Las que fueron al modelo: el tope, no la cola. Es el divisor del costo por historia (6B4).
      expect(ctx.stories).toBe(3)
    })

    it('un tope que no es entero positivo falla antes de tocar la cola', async () => {
      preassess.maxStoriesPerRun = Number.NaN // p. ej. PREASSESS_MAX_STORIES_PER_RUN=mil

      await expect(runPreassessStories()).rejects.toThrow(/PREASSESS_MAX_STORIES_PER_RUN debe ser un entero positivo/)
      expect(mockGetStoryIdsByStatus).not.toHaveBeenCalled()
      expect(mockPreAssessStories).not.toHaveBeenCalled()
    })
  })

  it('does nothing when no fetched stories', async () => {
    mockGetStoryIdsByStatus.mockResolvedValue([])

    await runPreassessStories()

    expect(mockGetStoryIdsByStatus).toHaveBeenCalledWith('fetched', { hoursAgo: 14 * 24 })
    expect(mockPreAssessStories).not.toHaveBeenCalled()
  })
})
