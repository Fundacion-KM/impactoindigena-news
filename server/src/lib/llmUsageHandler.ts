import { BaseCallbackHandler } from '@langchain/core/callbacks/base'
import type { LLMResult } from '@langchain/core/outputs'
import type { UsageMetadata } from '@langchain/core/messages'
import { addLlmUsage } from './runContext.js'

/**
 * Recoge los tokens de cada llamada al modelo (6B2, 6-dic-2026). Va en el
 * constructor de cada modelo (`services/llm.ts`), así que ve todas las llamadas
 * aunque el sitio de la llamada use `withStructuredOutput`, que bota el
 * `usage_metadata` (hallazgo de 6A7). `ChatAnthropic` 1.5.1 arma la salida
 * estructurada con `this.withConfig(...)`, que envuelve la misma instancia y
 * conserva este manejador.
 *
 * `_awaitHandler: true` amarra el manejador a la llamada: así LangChain
 * (`@langchain/core` 1.2.1, `consumeCallback`) lo espera dentro de la llamada,
 * en su mismo contexto asíncrono, y los tokens quedan sumados antes de que la
 * llamada devuelva. En segundo plano iría a una cola global (p-queue): con la
 * cola libre corre al tiro y en el mismo contexto, pero con la cola ocupada
 * corre después, desde el contexto de otra tarea, y puede sumarle los tokens a
 * otra corrida o llegar cuando la corrida ya se guardó. Las pruebas no
 * reproducen esa carrera; por eso fijan el modo esperado directamente.
 */
export class LlmUsageHandler extends BaseCallbackHandler {
  name = 'llm_usage'
  readonly model: string

  // Recibe un objeto y no el nombre suelto porque `copy()` de LangChain
  // reconstruye el manejador pasándole el anterior: `new this.constructor(this)`.
  constructor(input: { model: string }) {
    super({ _awaitHandler: true })
    this.model = input.model
  }

  override async handleLLMEnd(output: LLMResult): Promise<void> {
    const tokens = { inputTokens: 0, cacheReadTokens: 0, cacheCreationTokens: 0, outputTokens: 0 }
    for (const generations of output.generations) {
      for (const g of generations) {
        const usage = (g as { message?: { usage_metadata?: UsageMetadata } }).message?.usage_metadata
        if (!usage) continue
        tokens.inputTokens += usage.input_tokens ?? 0
        tokens.cacheReadTokens += usage.input_token_details?.cache_read ?? 0
        tokens.cacheCreationTokens += usage.input_token_details?.cache_creation ?? 0
        tokens.outputTokens += usage.output_tokens ?? 0
      }
    }
    addLlmUsage(this.model, tokens)
  }
}
