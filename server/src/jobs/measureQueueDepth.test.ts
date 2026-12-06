import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { config } from '../config.js'

const mockGetStoryIdsByStatus = vi.hoisted(() => vi.fn())
const mockRecentQueueDepths = vi.hoisted(() => vi.fn())

vi.mock('../services/story.js', () => ({ getStoryIdsByStatus: mockGetStoryIdsByStatus }))
vi.mock('../services/jobRunEvents.js', () => ({ recentQueueDepths: mockRecentQueueDepths }))

const { runMeasureQueueDepth } = await import('./measureQueueDepth.js')
const { newRunContext, runInContext } = await import('../lib/runContext.js')

const cola = (n: number) => Array.from({ length: n }, (_, i) => `s${i}`)

// 6B3, 6-dic-2026: la cola de pre-evaluacion llego a 8.882 sin sonar. Este job
// la mide una vez al dia, la deja en job_run_events y alerta si pasa del umbral
// o si crecio tres dias seguidos ya por sobre el maximo medido en regimen.
describe('runMeasureQueueDepth', () => {
  const metrics = config.runMetrics as { queueDepthAlert: number; queueGrowthMin: number }
  const original = { ...metrics }

  beforeEach(() => {
    vi.clearAllMocks()
    mockRecentQueueDepths.mockResolvedValue([])
  })
  afterEach(() => { Object.assign(metrics, original) })

  async function medir(n: number) {
    mockGetStoryIdsByStatus.mockResolvedValue(cola(n))
    const ctx = newRunContext('measure_queue_depth')
    const err = await runInContext(ctx, () => runMeasureQueueDepth()).then(() => null, (e: Error) => e)
    return { ctx, err }
  }

  it('mide la cola de la ventana de pre-evaluacion y la anota en la corrida', async () => {
    const { ctx, err } = await medir(140)

    expect(err).toBeNull()
    expect(ctx.queueDepth).toBe(140)
    expect(mockGetStoryIdsByStatus).toHaveBeenCalledWith('fetched', { hoursAgo: config.preassess.maxAgeDays * 24 })
    expect(mockRecentQueueDepths).toHaveBeenCalledWith('measure_queue_depth', 3, expect.any(Date))
  })

  it('sobre el umbral termina con error, y la medicion igual queda anotada', async () => {
    const { ctx, err } = await medir(1001)

    expect(err?.message).toMatch(/la cola de pre-evaluación tiene 1\.001 historias y el umbral es 1\.000 \(QUEUE_DEPTH_ALERT\)/)
    expect(ctx.queueDepth).toBe(1001)
  })

  it('en el umbral justo no hay error', async () => {
    const { err } = await medir(1000)
    expect(err).toBeNull()
  })

  it('tres dias seguidos creciendo y sobre 260: termina con error que muestra la serie', async () => {
    mockRecentQueueDepths.mockResolvedValue([300, 280, 270]) // de la mas reciente a la mas antigua

    const { err } = await medir(320)

    expect(err?.message).toMatch(/la cola creció 3 días seguidos: 270 → 280 → 300 → 320, sobre el piso de 260 \(QUEUE_GROWTH_MIN\)/)
  })

  it('creciendo tres dias pero bajo 260 es volumen normal: no alerta', async () => {
    mockRecentQueueDepths.mockResolvedValue([200, 150, 100])

    const { err } = await medir(250)
    expect(err).toBeNull()
  })

  it('si un dia no crecio, no hay racha', async () => {
    mockRecentQueueDepths.mockResolvedValue([300, 300, 270])

    const { err } = await medir(320)
    expect(err).toBeNull()
  })

  it('sin tres mediciones previas no hay racha que medir', async () => {
    mockRecentQueueDepths.mockResolvedValue([300, 280])

    const { err } = await medir(320)
    expect(err).toBeNull()
  })

  it('si pasan las dos cosas, el error dice las dos', async () => {
    mockRecentQueueDepths.mockResolvedValue([1500, 1200, 900])

    const { err } = await medir(2000)
    expect(err?.message).toMatch(/umbral es 1\.000.* · .*creció 3 días seguidos/)
  })

  it('un umbral que no es entero positivo falla en vez de no avisar nunca', async () => {
    metrics.queueDepthAlert = Number.NaN

    const { err } = await medir(10)
    expect(err?.message).toMatch(/QUEUE_DEPTH_ALERT y QUEUE_GROWTH_MIN deben ser enteros positivos/)
  })
})
