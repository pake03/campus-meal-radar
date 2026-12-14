import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { InsightsPanel, trendScale } from '../src/InsightsPanel.js'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('trendScale', () => {
  it('provides a stable default range for empty trends', () => {
    expect(trendScale([])).toEqual({ min: 0, max: 10 })
  })

  it('pads a flat series so bars have a non-zero scale', () => {
    expect(trendScale([8, 8])).toEqual({ min: 5, max: 11 })
  })

  it('does not produce negative lower bounds', () => {
    expect(trendScale([1, 3]).min).toBe(0)
  })
})

describe('InsightsPanel', () => {
  it('loads and renders weekly crowd trends', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        { label: '12-13', averageWaitMinutes: 5, reportCount: 2 },
        { label: '12-14', averageWaitMinutes: 9, reportCount: 3 },
      ],
    }))
    render(<InsightsPanel canteenId="hall / a" apiBase="/api" />)
    expect(await screen.findByText('最近一周，排队多久？')).toBeInTheDocument()
    expect(screen.getByText(/共 5 条上报/)).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledWith('/api/canteens/hall%20%2F%20a/trends?days=7', expect.any(Object))
  })

  it('shows a useful empty state', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => [] }))
    render(<InsightsPanel canteenId="c1" />)
    expect(await screen.findByText(/还没有趋势记录/)).toBeInTheDocument()
  })

  it('shows fetch failures without crashing the page', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, json: async () => ({}) }))
    render(<InsightsPanel canteenId="c1" />)
    expect(await screen.findByRole('alert')).toHaveTextContent('暂时无法读取排队趋势')
  })
})
