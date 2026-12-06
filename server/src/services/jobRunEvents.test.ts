import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockPrisma = vi.hoisted(() => ({
  jobRunEvent: { create: vi.fn(), findMany: vi.fn() },
}))
vi.mock('../lib/prisma.js', () => ({ default: mockPrisma }))

const { recordJobRunEvent, tokenAnomaly, recentQueueDepths } = await import('./jobRunEvents.js')
const { newRunContext } = await import('../lib/runContext.js')

const STARTED = new Date('2026-12-06T13:00:00Z')

function ctxCon(tokens: { input: number; output: number; calls?: number }) {
  const ctx = newRunContext('preassess_stories')
  ctx.usage = { calls: tokens.calls ?? 1, inputTokens: tokens.input, cacheReadTokens: 0, cacheCreationTokens: 0, outputTokens: tokens.output }
  ctx.byModel = { 'claude-haiku-5-5': { ...ctx.usage } }
  return ctx
}

describe('recordJobRunEvent (6B2 y 6B3)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('guarda la corrida con sus tokens, el costo y la cola, sin el texto del error', async () => {
    mockPrisma.jobRunEvent.create.mockResolvedValue({})
    const ctx = ctxCon({ input: 2_000_000, output: 1_000_000, calls: 30 })
    ctx.queueDepth = 412
    ctx.stories = 300

    await recordJobRunEvent(ctx, STARTED, false)

    const data = mockPrisma.jobRunEvent.create.mock.calls[0][0].data
    expect(data).toMatchObject({
      jobName: 'preassess_stories',
      startedAt: STARTED,
      ok: false,
      llmCalls: 30,
      inputTokens: 2_000_000,
      outputTokens: 1_000_000,
      cacheReadTokens: 0,
      cacheCreationTokens: 0,
      queueDepth: 412,
      stories: 300,
    })
    expect(data.costUsd).toBeCloseTo(0.7, 10)
    expect(data.usageByModel['claude-haiku-5-5'].calls).toBe(30)
    expect(data.finishedAt).toBeInstanceOf(Date)
    // Un historial de mensajes de error podria juntar correos u otros datos de
    // personas sin plazo: el texto se queda en el log y en job_runs.last_error.
    expect(data).not.toHaveProperty('error')
  })

  it('si la tabla todavia no existe, la corrida no se cae', async () => {
    // El codigo puede desplegarse antes de que el director aplique el SQL.
    mockPrisma.jobRunEvent.create.mockRejectedValue(Object.assign(new Error('The table `job_run_events` does not exist'), { code: 'P2021' }))

    await expect(recordJobRunEvent(ctxCon({ input: 1, output: 1 }), STARTED, true)).resolves.toBeUndefined()
  })
})

describe('tokenAnomaly (6B2): 2 veces la mediana de 7 dias', () => {
  beforeEach(() => vi.clearAllMocks())
  const historia = (totales: number[]) => totales.map(t => ({ inputTokens: t - 100, outputTokens: 100 }))

  it('compara contra la mediana de las corridas sanas del mismo job, sin contar la actual', async () => {
    mockPrisma.jobRunEvent.findMany.mockResolvedValue(historia([1000, 1100, 900, 1000, 1050]))

    const msg = await tokenAnomaly(ctxCon({ input: 2000, output: 200 }), STARTED)

    expect(msg).toMatch(/preassess_stories: esta corrida gastó 2\.200 tokens, 2,2 veces la mediana de los últimos 7 días \(1\.000, 5 corridas\); el tope es 2 veces \(LLM_TOKENS_ANOMALY_FACTOR\)/)
    const where = mockPrisma.jobRunEvent.findMany.mock.calls[0][0].where
    expect(where).toMatchObject({ jobName: 'preassess_stories', ok: true, llmCalls: { gt: 0 } })
    expect(where.startedAt.lt).toEqual(STARTED)
    expect(where.startedAt.gte).toEqual(new Date('2026-11-29T13:00:00Z'))
  })

  it('justo el doble no alerta: el tope se cruza, no se toca', async () => {
    mockPrisma.jobRunEvent.findMany.mockResolvedValue(historia([1000, 1000, 1000, 1000, 1000]))

    await expect(tokenAnomaly(ctxCon({ input: 1900, output: 100 }), STARTED)).resolves.toBeNull()
  })

  it('con menos de 5 corridas en la ventana no compara', async () => {
    mockPrisma.jobRunEvent.findMany.mockResolvedValue(historia([10, 10, 10, 10]))

    await expect(tokenAnomaly(ctxCon({ input: 99_999, output: 1 }), STARTED)).resolves.toBeNull()
  })

  it('una corrida sin llamadas al modelo no se compara', async () => {
    await expect(tokenAnomaly(ctxCon({ input: 0, output: 0, calls: 0 }), STARTED)).resolves.toBeNull()
    expect(mockPrisma.jobRunEvent.findMany).not.toHaveBeenCalled()
  })

  it('con un numero par de corridas la mediana es el promedio de las dos del medio', async () => {
    // 1000, 1000, 2000, 3000, 3000, 3000 → mediana 2500; 5100 > 2 × 2500
    mockPrisma.jobRunEvent.findMany.mockResolvedValue(historia([3000, 1000, 3000, 2000, 1000, 3000]))

    await expect(tokenAnomaly(ctxCon({ input: 5000, output: 100 }), STARTED)).resolves.toMatch(/\(2\.500, 6 corridas\)/)
    await expect(tokenAnomaly(ctxCon({ input: 4900, output: 100 }), STARTED)).resolves.toBeNull()
  })

  it('si la tabla no existe, no hay alerta ni caida', async () => {
    mockPrisma.jobRunEvent.findMany.mockRejectedValue(new Error('P2021'))

    await expect(tokenAnomaly(ctxCon({ input: 1, output: 1 }), STARTED)).resolves.toBeNull()
  })
})

describe('recentQueueDepths (6B3)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('devuelve las ultimas mediciones del job, de la mas reciente a la mas antigua', async () => {
    mockPrisma.jobRunEvent.findMany.mockResolvedValue([{ queueDepth: 300 }, { queueDepth: 280 }, { queueDepth: 250 }])

    await expect(recentQueueDepths('measure_queue_depth', 3, STARTED)).resolves.toEqual([300, 280, 250])
    const args = mockPrisma.jobRunEvent.findMany.mock.calls[0][0]
    expect(args.where).toMatchObject({ jobName: 'measure_queue_depth', queueDepth: { not: null } })
    expect(args.where.startedAt.lt).toEqual(STARTED)
    expect(args.orderBy).toEqual({ startedAt: 'desc' })
    expect(args.take).toBe(3)
  })

  it('si la tabla no existe, no hay historia', async () => {
    mockPrisma.jobRunEvent.findMany.mockRejectedValue(new Error('P2021'))

    await expect(recentQueueDepths('measure_queue_depth', 3, STARTED)).resolves.toEqual([])
  })
})
