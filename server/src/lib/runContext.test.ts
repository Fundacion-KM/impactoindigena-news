import { describe, it, expect } from 'vitest'
import { BaseChatModel } from '@langchain/core/language_models/chat_models'
import { AIMessage } from '@langchain/core/messages'
import type { ChatResult } from '@langchain/core/outputs'
import { newRunContext, runInContext, currentRun, addLlmUsage, runCostUsd } from './runContext.js'
import { LlmUsageHandler } from './llmUsageHandler.js'

// 6B2, 6-dic-2026: tokens por corrida. El pipeline usa `withStructuredOutput`,
// que devuelve solo el objeto parseado y bota el `usage_metadata` (6A7). Un
// manejador de LangChain en el modelo lo recoge en cada llamada y lo suma a la
// corrida en curso, que la marca `runJob` con AsyncLocalStorage.

class ModeloConTokens extends BaseChatModel {
  constructor(private readonly tokens: { input: number; output: number; cacheRead?: number }, fields: { callbacks: LlmUsageHandler[] }) {
    super(fields)
  }
  _llmType() { return 'modelo-con-tokens' }
  async _generate(): Promise<ChatResult> {
    // Una pausa real, para que dos corridas simultaneas se intercalen.
    await new Promise(r => setTimeout(r, 5))
    const message = new AIMessage({
      content: 'ok',
      usage_metadata: {
        input_tokens: this.tokens.input,
        output_tokens: this.tokens.output,
        total_tokens: this.tokens.input + this.tokens.output,
        input_token_details: { cache_read: this.tokens.cacheRead ?? 0 },
      },
    })
    return { generations: [{ text: 'ok', message }] }
  }
}

const modelo = (model: string, tokens: { input: number; output: number; cacheRead?: number }) =>
  new ModeloConTokens(tokens, { callbacks: [new LlmUsageHandler({ model })] })

describe('contexto de corrida', () => {
  it('fuera de una corrida no hay contexto y sumar no hace nada', () => {
    expect(currentRun()).toBeUndefined()
    expect(() => addLlmUsage('m', { inputTokens: 1, cacheReadTokens: 0, cacheCreationTokens: 0, outputTokens: 1 })).not.toThrow()
  })

  it('suma las llamadas al modelo dentro de la corrida, en total y por modelo', async () => {
    const ctx = newRunContext('preassess_stories')
    await runInContext(ctx, async () => {
      await modelo('claude-haiku-5-5', { input: 1000, output: 200 }).invoke('hola')
      await modelo('claude-haiku-5-5', { input: 500, output: 100, cacheRead: 300 }).invoke('hola')
    })

    expect(ctx.usage).toEqual({ calls: 2, inputTokens: 1500, cacheReadTokens: 300, cacheCreationTokens: 0, outputTokens: 300 })
    expect(ctx.byModel['claude-haiku-5-5'].calls).toBe(2)
  })

  it('dos corridas simultaneas no se mezclan', async () => {
    const a = newRunContext('preassess_stories')
    const b = newRunContext('assess_stories')
    const m1 = modelo('m', { input: 10, output: 1 })
    const m2 = modelo('m', { input: 1000, output: 100 })
    await Promise.all([
      runInContext(a, async () => { for (let i = 0; i < 3; i++) await m1.invoke('x') }),
      runInContext(b, async () => { for (let i = 0; i < 2; i++) await m2.invoke('x') }),
    ])

    expect(a.usage).toMatchObject({ calls: 3, inputTokens: 30, outputTokens: 3 })
    expect(b.usage).toMatchObject({ calls: 2, inputTokens: 2000, outputTokens: 200 })
  })

  it('una copia del manejador conserva el modelo', () => {
    const h = new LlmUsageHandler({ model: 'claude-haiku-5-5' })
    const copia = h.copy() as LlmUsageHandler
    expect(copia.model).toBe('claude-haiku-5-5')
    expect(copia.awaitHandlers).toBe(true)
  })
})

describe('costo de la corrida', () => {
  const precios = { 'claude-haiku-5-5': { input: 0.1, output: 0.5 } }
  const uso = (u: Partial<{ calls: number; inputTokens: number; cacheReadTokens: number; cacheCreationTokens: number; outputTokens: number }>) =>
    ({ calls: 1, inputTokens: 0, cacheReadTokens: 0, cacheCreationTokens: 0, outputTokens: 0, ...u })

  it('multiplica por el precio por millon', () => {
    expect(runCostUsd({ 'claude-haiku-5-5': uso({ inputTokens: 2_000_000, outputTokens: 1_000_000 }) }, precios)).toBeCloseTo(0.7, 10)
  })

  it('sin llamadas cuesta cero', () => {
    expect(runCostUsd({}, precios)).toBe(0)
  })

  it('un modelo sin precio verificado deja el costo en null, no en cero', () => {
    expect(runCostUsd({ 'gpt-4o-mini': uso({ inputTokens: 10 }) }, precios)).toBeNull()
  })

  it('con tokens de cache el costo queda en null: su precio no esta verificado', () => {
    expect(runCostUsd({ 'claude-haiku-5-5': uso({ inputTokens: 10, cacheReadTokens: 5 }) }, precios)).toBeNull()
    expect(runCostUsd({ 'claude-haiku-5-5': uso({ inputTokens: 10, cacheCreationTokens: 5 }) }, precios)).toBeNull()
  })
})
