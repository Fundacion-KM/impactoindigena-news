import { AsyncLocalStorage } from 'node:async_hooks'

/**
 * Contexto de una corrida de job (6B2 y 6B3, 6-dic-2026). `runJob` abre uno por
 * corrida; las llamadas al modelo suman sus tokens aquí a través de
 * `LlmUsageHandler`, y un job puede anotar la profundidad de la cola. Al
 * terminar, `runJob` lo guarda en `job_run_events`.
 *
 * AsyncLocalStorage y no una variable global: dos jobs pueden correr a la vez
 * (el panel dispara uno a mano mientras corre otro programado) y cada uno debe
 * sumar solo lo suyo. Las llamadas fuera de un job (panel, scripts) no tienen
 * contexto y no se cuentan.
 */

// `type` y no `interface`: `byModel` se guarda en una columna JSON y Prisma
// solo acepta objetos con firma de índice implícita, que una interfaz no tiene.
// Con `interface`, `tsc` falla al compilar `jobRunEvents.ts` (CI de a769b60).
export type LlmUsage = {
  calls: number
  /** Toda la entrada, incluida la que vino de caché (así la cuenta LangChain). */
  inputTokens: number
  cacheReadTokens: number
  cacheCreationTokens: number
  outputTokens: number
}

export interface RunContext {
  jobName: string
  usage: LlmUsage
  byModel: Record<string, LlmUsage>
  /** Historias en `fetched` dentro de la ventana de la pre-evaluación, si el job la midió. */
  queueDepth: number | null
  /**
   * Historias distintas que la corrida mandó al modelo (los reintentos no
   * suman). Es el divisor del costo por historia de la línea de costo (6B4).
   */
  stories: number | null
}

export type LlmCallTokens = Omit<LlmUsage, 'calls'>

const storage = new AsyncLocalStorage<RunContext>()

function emptyUsage(): LlmUsage {
  return { calls: 0, inputTokens: 0, cacheReadTokens: 0, cacheCreationTokens: 0, outputTokens: 0 }
}

export function newRunContext(jobName: string): RunContext {
  return { jobName, usage: emptyUsage(), byModel: {}, queueDepth: null, stories: null }
}

export function runInContext<T>(ctx: RunContext, fn: () => Promise<T>): Promise<T> {
  return storage.run(ctx, fn)
}

export function currentRun(): RunContext | undefined {
  return storage.getStore()
}

/** Suma una llamada al modelo a la corrida en curso. Fuera de una corrida no hace nada. */
export function addLlmUsage(model: string, call: LlmCallTokens): void {
  const ctx = storage.getStore()
  if (!ctx) return
  for (const u of [ctx.usage, (ctx.byModel[model] ??= emptyUsage())]) {
    u.calls += 1
    u.inputTokens += call.inputTokens
    u.cacheReadTokens += call.cacheReadTokens
    u.cacheCreationTokens += call.cacheCreationTokens
    u.outputTokens += call.outputTokens
  }
}

/**
 * Costo en USD con los precios por millón verificados (`config.llm.pricesPerMillionUsd`).
 * Devuelve null, y no una cifra a medias, si algún modelo no tiene precio
 * verificado o si hubo tokens de caché, cuyo precio tampoco lo está: la caché se
 * cobra distinto de la entrada simple y tasarla a precio simple daría un número
 * que parece exacto y no lo es.
 */
export function runCostUsd(
  byModel: Record<string, LlmUsage>,
  prices: Record<string, { input: number; output: number }>,
): number | null {
  let total = 0
  for (const [model, u] of Object.entries(byModel)) {
    const p = prices[model]
    if (!p) return null
    if (u.cacheReadTokens > 0 || u.cacheCreationTokens > 0) return null
    total += (u.inputTokens * p.input + u.outputTokens * p.output) / 1_000_000
  }
  return total
}
