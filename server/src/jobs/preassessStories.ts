import { getStoryIdsByStatus } from '../services/story.js'
import { preAssessStories } from '../services/analysis.js'
import { createLogger } from '../lib/logger.js'
import { config } from '../config.js'
import { currentRun } from '../lib/runContext.js'

const log = createLogger('preassess_stories')

/**
 * Umbral de salud del primer pase. Por debajo, el job termina con error aunque
 * haya persistido lo que pudo: el scheduler deja `lastError`, el panel lo pinta
 * y sale la alerta. Antes `Promise.allSettled` se tragaba los lotes caidos y un
 * job que fallaba el 99 % por dentro aparecia completado (12-oct-2026: 888 de
 * 889 lotes, durante meses, sin una sola alerta).
 */
const MIN_FIRST_PASS_RATIO = 0.5

/** Ventana de la cola: ver `config.preassess.maxAgeDays`. */
const QUEUE_WINDOW = { hoursAgo: config.preassess.maxAgeDays * 24 }

export async function runPreassessStories(): Promise<void> {
  log.info('starting pre-assessment job')

  // Ver `config.preassess.maxStoriesPerRun`. Se lee al correr y no al cargar
  // el modulo, para que las pruebas puedan fijarlo.
  const cap = config.preassess.maxStoriesPerRun
  if (!Number.isInteger(cap) || cap < 1) {
    // Un tope ilegible no se toma como "sin tope": eso es justo lo que este
    // freno vino a impedir. Falla fuerte y sale la alerta.
    throw new Error(`PREASSESS_MAX_STORIES_PER_RUN debe ser un entero positivo; vale ${cap}`)
  }

  const MAX_PASSES = 5 // safety limit to avoid infinite loop if LLM keeps failing
  let firstPass: { completed: number; total: number } | null = null
  let queueSize = 0
  let selection: Set<string> | null = null

  // Las historias de ESTA corrida: en la primera lectura, las `cap` mas
  // recientes de la cola (`dateCrawled desc`); despues, solo las de esa
  // seleccion que sigan en `fetched`. Sin esto, con la cola sobre el tope, el
  // pase 2 tomaria las `cap` siguientes y el tope se multiplicaria por cinco.
  // Costo: una historia que entra durante la corrida espera a la siguiente.
  const pending = async (): Promise<string[]> => {
    const queue = await getStoryIdsByStatus('fetched', QUEUE_WINDOW)
    if (!selection) {
      queueSize = queue.length
      const ids = queue.slice(0, cap)
      // En job_run_events: la cola con que arrancó (6B3) y las historias que
      // fueron al modelo, divisor del costo por historia (6B4).
      const run = currentRun()
      if (run) {
        run.queueDepth = queueSize
        run.stories = ids.length
      }
      selection = new Set(ids)
      return ids
    }
    const chosen = selection
    return queue.filter(id => chosen.has(id))
  }

  let exhausted = true
  for (let pass = 1; pass <= MAX_PASSES; pass++) {
    const ids = await pending()
    if (ids.length === 0) {
      if (pass === 1) {
        log.info('no fetched stories to pre-assess')
        return
      }
      exhausted = false
      break
    }

    if (pass === 1 && queueSize > cap) {
      log.warn({ queueSize, cap }, 'fetched queue exceeds the per-run cap: pre-assessing the most recent only')
    }
    log.info({ storyCount: ids.length, pass }, 'found fetched stories to pre-assess')

    const results = await preAssessStories(ids)
    log.info({ completed: results.length, total: ids.length, pass }, 'pre-assessment pass finished')
    if (!firstPass) firstPass = { completed: results.length, total: ids.length }

    for (const r of results) {
      log.info({ storyId: r.storyId, rating: r.rating, emotionTag: r.emotionTag, narrativeFrame: r.narrativeFrame }, 'pre-assessed')
    }

    // If this pass made no progress, stop to avoid a tight loop on persistent failures
    if (results.length === 0) {
      log.warn({ pass, remaining: ids.length }, 'no progress in pass — stopping to avoid loop')
      // Solo es un error si es el PRIMER pase: ahi "nada paso" significa que el
      // modelo o el esquema estan rotos para toda la cola. En un pase posterior
      // significa rezagados que el modelo no logra devolver bien (el 12-oct, la
      // primera corrida sana dejo 10 de 4.145 en un lote que Azure rechazaba con
      // 400) y eso no convierte en fallida una corrida que hizo el 99 %.
      if (pass === 1) {
        const capNote = capProblem(queueSize, cap)
        throw new Error(
          `pre-assessment: 0 de ${ids.length} historias pasaron en el primer pase; revisar "batch failed" en el log` +
            (capNote ? ` · ${capNote}` : ''),
        )
      }
      exhausted = false
      break
    }

    // If all were processed, we're done
    const remaining = await pending()
    if (remaining.length === 0) {
      log.info({ passes: pass }, 'all fetched stories pre-assessed')
      exhausted = false
      break
    }

    log.info({ remaining: remaining.length, nextPass: pass + 1 }, 'retrying remaining fetched stories')
  }

  if (exhausted) log.warn({ maxPasses: MAX_PASSES }, 'reached max passes — some stories may remain in fetched')

  const problems = [firstPassProblem(firstPass), capProblem(queueSize, cap)].filter((p): p is string => p !== null)
  if (problems.length > 0) throw new Error(problems.join(' · '))
}

function firstPassProblem(firstPass: { completed: number; total: number } | null): string | null {
  if (!firstPass || firstPass.total === 0) return null
  const ratio = firstPass.completed / firstPass.total
  if (ratio >= MIN_FIRST_PASS_RATIO) return null
  const pct = Math.round(ratio * 1000) / 10
  return `pre-assessment: solo ${firstPass.completed} de ${firstPass.total} historias pasaron en el primer pase (${pct} %); revisar "batch failed" en el log`
}

/**
 * La cola por sobre el tope no es una falla del modelo, pero si una anomalia
 * que alguien tiene que ver: un atraso legitimo drena a `cap` por corrida, y
 * uno que no lo es (un lote que nunca parsea, una fuente que inunda) es el
 * caso de octubre. El error sale despues de persistir lo procesado.
 */
function capProblem(queueSize: number, cap: number): string | null {
  if (queueSize <= cap) return null
  return (
    `pre-assessment: la cola tenía ${queueSize} historias y el tope por corrida es ${cap} (PREASSESS_MAX_STORIES_PER_RUN); ` +
    `se tomaron las ${cap} más recientes y ${queueSize - cap} quedan para las corridas siguientes`
  )
}
