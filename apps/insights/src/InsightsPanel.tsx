import { useEffect, useMemo, useState } from 'react'

export interface TrendPoint {
  label: string
  averageWaitMinutes: number
  reportCount: number
}

export interface InsightsPanelProps {
  canteenId: string
  apiBase?: string
}

export function trendScale(values: number[]) {
  if (values.length === 0) return { min: 0, max: 10 }
  const min = Math.max(0, Math.min(...values) - 3)
  const max = Math.max(...values) + 3
  return { min, max: max === min ? min + 1 : max }
}

export function InsightsPanel({ canteenId, apiBase = '/api' }: InsightsPanelProps) {
  const [points, setPoints] = useState<TrendPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    fetch(`${apiBase}/canteens/${encodeURIComponent(canteenId)}/trends?days=7`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('暂时无法读取排队趋势')
        return response.json() as Promise<TrendPoint[]>
      })
      .then(setPoints)
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === 'AbortError') return
        setError(reason instanceof Error ? reason.message : '趋势数据加载失败')
      })
      .finally(() => setLoading(false))
    return () => controller.abort()
  }, [canteenId, apiBase])

  const values = useMemo(() => points.map((point) => point.averageWaitMinutes), [points])
  const { min, max } = trendScale(values)
  const average = points.length
    ? Math.round(points.reduce((sum, point) => sum + point.averageWaitMinutes, 0) / points.length)
    : null
  const totalReports = points.reduce((sum, point) => sum + point.reportCount, 0)

  return (
    <section className="insights-panel" aria-label="排队趋势统计">
      <div className="insights-heading">
        <div>
          <span className="insights-kicker">REACTION / 7 DAYS</span>
          <h3>最近一周，排队多久？</h3>
        </div>
        <span className="insights-source">同学上报</span>
      </div>
      {loading ? <p className="insights-state">正在整理最近的饭点情报…</p> : null}
      {!loading && error ? <p className="insights-state is-error" role="alert">{error}</p> : null}
      {!loading && !error && points.length === 0 ? <p className="insights-state">还没有趋势记录，等第一条上报后这里就会亮起来。</p> : null}
      {!loading && !error && points.length > 0 ? (
        <>
          <div className="insights-summary">
            <strong>{average}<small> 分钟</small></strong>
            <span>日均等待 · 共 {totalReports} 条上报</span>
          </div>
          <div className="trend-chart" role="img" aria-label="最近七天每日平均排队分钟数">
            {points.map((point) => {
              const height = Math.max(10, ((point.averageWaitMinutes - min) / (max - min)) * 76 + 18)
              return (
                <div className="trend-day" key={point.label}>
                  <span className="trend-value">{point.averageWaitMinutes}′</span>
                  <div className="trend-track"><i style={{ height: `${height}%` }} /></div>
                  <span className="trend-label">{point.label}</span>
                </div>
              )
            })}
          </div>
        </>
      ) : null}
    </section>
  )
}
