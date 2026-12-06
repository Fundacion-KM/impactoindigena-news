import prisma from '../lib/prisma.js'
import { config } from '../config.js'
import { createLogger } from '../lib/logger.js'
import { runCostUsd, type RunContext } from '../lib/runContext.js'

const log = createLogger('job_run_events')

/**
 * Historial por corrida de job (6B2 y 6B3, plan del 6-dic-2026). `job_runs`
 * tiene una fila por job y sin historia; esta tabla tiene una por corrida.
 *
 * Todo aquí tolera que la tabla no exista: el despliegue no aplica migraciones
 * y el código puede llegar antes que el SQL del director
 * (`.context/database-migrations.md`). Sin tabla, las corridas siguen igual y
 * solo se pierde la métrica.
 */

/**
 * Guarda la corrida. No guarda el texto del error a propósito: un historial
 * de mensajes de error podría juntar, sin plazo, correos u otros datos de
 * personas que algún job meta en su mensaje. El texto queda en el log y en
 * `job_runs.last_error`, que se pisa en cada corrida.
 */
export async function recordJobRunEvent(ctx: RunContext, startedAt: Date, ok: boolean): Promise<void> {
  const u = ctx.usage
  try {
    await prisma.jobRunEvent.create({
      data: {
        jobName: ctx.jobName,
        startedAt,
        finishedAt: new Date(),
        ok,
        llmCalls: u.calls,
        inputTokens: u.inputTokens,
        cacheReadTokens: u.cacheReadTokens,
        cacheCreationTokens: u.cacheCreationTokens,
        outputTokens: u.outputTokens,
        usageByModel: ctx.byModel,
        costUsd: runCostUsd(ctx.byModel, config.llm.pricesPerMillionUsd),
        queueDepth: ctx.queueDepth,
        stories: ctx.stories,
      },
    })
  } catch (err) {
    log.warn({ err, jobName: ctx.jobName }, 'job_run_events not written (is the table there yet?)')
  }
}

/**
 * 6B2: si la corrida gastó más tokens (entrada + salida) que
 * `tokensAnomalyFactor` veces la mediana de las corridas sanas del mismo job en
 * los últimos `tokensWindowDays`, devuelve el mensaje de alerta. Si no, o si no
 * hay historia suficiente, null.
 */
export async function tokenAnomaly(ctx: RunContext, startedAt: Date): Promise<string | null> {
  if (ctx.usage.calls === 0) return null
  const { tokensAnomalyFactor: factor, tokensWindowDays: days, tokensMinSample: minSample } = config.runMetrics
  let rows: { inputTokens: number; outputTokens: number }[]
  try {
    rows = await prisma.jobRunEvent.findMany({
      where: {
        jobName: ctx.jobName,
        ok: true,
        llmCalls: { gt: 0 },
        startedAt: { gte: new Date(startedAt.getTime() - days * 24 * 60 * 60 * 1000), lt: startedAt },
      },
      select: { inputTokens: true, outputTokens: true },
    })
  } catch (err) {
    log.warn({ err, jobName: ctx.jobName }, 'job_run_events not readable: token check skipped')
    return null
  }
  if (rows.length < minSample) return null

  const med = median(rows.map(r => r.inputTokens + r.outputTokens))
  const total = ctx.usage.inputTokens + ctx.usage.outputTokens
  if (med <= 0 || total <= factor * med) return null

  return (
    `${ctx.jobName}: esta corrida gastó ${miles(total)} tokens, ${decimal(total / med)} veces la mediana ` +
    `de los últimos ${days} días (${miles(med)}, ${rows.length} corridas); ` +
    `el tope es ${decimal(factor)} veces (LLM_TOKENS_ANOMALY_FACTOR)`
  )
}

/** 6B3: las últimas `limit` profundidades de cola del job antes de `before`, de la más reciente a la más antigua. */
export async function recentQueueDepths(jobName: string, limit: number, before: Date): Promise<number[]> {
  try {
    const rows: { queueDepth: number | null }[] = await prisma.jobRunEvent.findMany({
      where: { jobName, queueDepth: { not: null }, startedAt: { lt: before } },
      select: { queueDepth: true },
      orderBy: { startedAt: 'desc' },
      take: limit,
    })
    return rows.map(r => r.queueDepth as number)
  } catch (err) {
    log.warn({ err, jobName }, 'job_run_events not readable: no queue history')
    return []
  }
}

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 === 1 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

/** 2200 → «2.200» */
function miles(n: number): string {
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

/** 2.2 → «2,2»; 2 → «2» */
function decimal(n: number): string {
  return String(Math.round(n * 10) / 10).replace('.', ',')
}
