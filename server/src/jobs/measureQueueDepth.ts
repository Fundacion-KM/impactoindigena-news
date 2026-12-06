import { getStoryIdsByStatus } from '../services/story.js'
import { recentQueueDepths } from '../services/jobRunEvents.js'
import { currentRun } from '../lib/runContext.js'
import { config } from '../config.js'
import { createLogger } from '../lib/logger.js'

const log = createLogger('measure_queue_depth')

const JOB_NAME = 'measure_queue_depth'

/**
 * Profundidad de la cola de pre-evaluación, una vez al día (6B3, plan del
 * 6-dic-2026). En octubre de 2026 la cola llegó a 8.882 historias sin que
 * sonara nada. Es un job propio y no una línea de `preassess_stories` para que
 * avise también cuando ese job está apagado o no arranca.
 *
 * La medición queda en `job_run_events.queue_depth` (la escribe `runJob`). El
 * job termina con error, y sale la alerta, si la cola pasa del umbral o si
 * creció en cada una de las últimas `queueGrowthDays` mediciones y ya está por
 * sobre `queueGrowthMin`. La medición se anota antes de evaluar, así que queda
 * aunque el job termine con error.
 */
export async function runMeasureQueueDepth(): Promise<void> {
  const { queueDepthAlert: threshold, queueGrowthDays: days, queueGrowthMin: floor } = config.runMetrics
  const startedAt = new Date()

  const queue = await getStoryIdsByStatus('fetched', { hoursAgo: config.preassess.maxAgeDays * 24 })
  const depth = queue.length
  const ctx = currentRun()
  if (ctx) ctx.queueDepth = depth
  log.info({ queueDepth: depth }, 'pre-assessment queue measured')

  if (!isPositiveInt(threshold) || !isPositiveInt(floor)) {
    throw new Error(`QUEUE_DEPTH_ALERT y QUEUE_GROWTH_MIN deben ser enteros positivos; valen ${threshold} y ${floor}`)
  }

  const problems: string[] = []
  if (depth > threshold) {
    problems.push(`la cola de pre-evaluación tiene ${miles(depth)} historias y el umbral es ${miles(threshold)} (QUEUE_DEPTH_ALERT)`)
  }

  // De la más reciente a la más antigua; la serie se muestra al revés, en orden de días.
  const previous = await recentQueueDepths(JOB_NAME, days, startedAt)
  if (previous.length === days && depth > floor) {
    const series = [...previous].reverse().concat(depth)
    const grew = series.every((v, i) => i === 0 || v > series[i - 1])
    if (grew) {
      problems.push(`la cola creció ${days} días seguidos: ${series.map(miles).join(' → ')}, sobre el piso de ${miles(floor)} (QUEUE_GROWTH_MIN)`)
    }
  }

  if (problems.length > 0) throw new Error(`measure_queue_depth: ${problems.join(' · ')}`)
}

function isPositiveInt(n: number): boolean {
  return Number.isInteger(n) && n > 0
}

/** 1001 → «1.001» */
function miles(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}
