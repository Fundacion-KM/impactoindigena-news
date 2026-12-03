import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import ComparePage from './ComparePage'
import { publicApi } from '../lib/api'

/**
 * /compare hace afirmaciones públicas verificables, no copy. Este archivo fija lo que
 * se corrigió el 2-dic-2026 tras la auditoría de fuentes:
 *
 * 1. La sección «Relevancia real: indígena vs. internacional» atribuía a «BBC, DW,
 *    Le Monde» una cifra que salía de feeds locales y municipales de la Araucanía
 *    (la categoría MAINSTREAM no contiene prensa internacional).
 * 2. La tarjeta de cobertura decía «Más de 82 fuentes en cinco idiomas» cuando eran
 *    146 fuentes en dos idiomas (es y en).
 *
 * Ninguna rompía la página: se veía perfecta mientras decía algo que no era. Por eso
 * se prueba la CORRESPONDENCIA con la realidad, no el renderizado.
 */

vi.mock('../components/SubscribeProvider', () => ({
  useSubscribe: () => ({ openSubscribe: vi.fn() }),
}))

vi.mock('../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/api')>()
  return {
    ...actual,
    publicApi: {
      ...actual.publicApi,
      coverage: vi.fn(),
      coverageComparison: vi.fn(),
    },
  }
})

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <HelmetProvider>
        <MemoryRouter>
          <ComparePage />
        </MemoryRouter>
      </HelmetProvider>
    </QueryClientProvider>,
  )
}

describe('ComparePage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(publicApi.coverage).mockResolvedValue({
      periodDays: 30,
      since: '2026-11-03T00:00:00.000Z',
      totalStories: 100,
      totalFeeds: 146,
      byRegion: [
        { region: 'latin_america', label: 'Latin America', feedCount: 65, storyCount: 50, avgRelevance: 7.1 },
      ],
    })
  })

  it('no muestra la comparación «indígena vs. internacional» ni la pide a la API', async () => {
    renderPage()
    // Esperar a que cargue la sección que sí existe, para que la ausencia no sea de carga.
    await screen.findByText('Latin America')

    expect(screen.queryByText(/Relevancia real/)).not.toBeInTheDocument()
    expect(screen.queryByText(/Medios internacionales/)).not.toBeInTheDocument()
    expect(screen.queryByText(/BBC/)).not.toBeInTheDocument()
    expect(publicApi.coverageComparison).not.toHaveBeenCalled()
  })

  it('declara los idiomas que hay (español e inglés) y no «cinco idiomas»', async () => {
    renderPage()
    await screen.findByText('Latin America')

    expect(screen.getByText(/Más de 100 fuentes en español e inglés/)).toBeInTheDocument()
    expect(screen.queryByText(/cinco idiomas/)).not.toBeInTheDocument()
    expect(screen.queryByText(/Más de 82/)).not.toBeInTheDocument()
  })
})
