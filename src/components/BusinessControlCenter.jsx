import { useMemo, useState } from 'react'
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceArea,
  ReferenceLine,
  BarChart,
  Bar,
  LabelList,
  Cell,
} from 'recharts'
import { Activity, ShieldAlert, Building2, Filter, SlidersHorizontal } from 'lucide-react'
import {
  generateMockSeries,
  calculateWindowStats,
  calculateAttribution,
  ImpactMeta,
} from '../lib/ImpactEngine'

const { METRICS, KPI_META, PROXY_META, CATEGORY_STYLES, formatMonth } = ImpactMeta

const categoryIcon = {
  internal: Building2,
  external: Activity,
  regulatory: ShieldAlert,
}

function formatValue(value, decimals = 1, suffix = '') {
  if (value == null || Number.isNaN(value)) return '-'
  return `${value.toFixed(decimals)}${suffix}`
}

function compactEventLabel(name) {
  if (!name) return ''
  if (name.length <= 14) return name
  return `${name.slice(0, 12)}..`
}

function monthDistance(tsA, tsB) {
  const a = new Date(tsA)
  const b = new Date(tsB)
  return Math.abs((a.getFullYear() - b.getFullYear()) * 12 + (a.getMonth() - b.getMonth()))
}

function addMonths(date, months) {
  const d = new Date(date)
  d.setMonth(d.getMonth() + months)
  return d
}

function EventTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const row = payload[0]?.payload
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white/95 p-3 shadow-lg backdrop-blur">
      <div className="mb-2 text-xs font-semibold text-slate-600">{label}</div>
      <div className="space-y-1 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500">CSM</span>
          <span className="font-semibold text-slate-900">{formatValue(row.csm, 1)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500">Retention</span>
          <span className="font-semibold text-slate-900">{formatValue(row.retention, 2, '%')}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500">APE</span>
          <span className="font-semibold text-slate-900">{formatValue(row.ape, 1)}</span>
        </div>
      </div>
      <div className="mt-3 border-t border-slate-100 pt-2">
        <div className="mb-1 text-[11px] font-medium text-slate-500">Active Events</div>
        <div className="text-[11px] text-slate-700">
          {row.activeEventNames.length ? row.activeEventNames.join(', ') : 'None'}
        </div>
      </div>
    </div>
  )
}

function WaterfallPanel({ rows, totalDelta }) {
  const waterfallData = useMemo(() => {
    const baseRows = rows.map((r) => ({
      name: r.eventName,
      delta: r.signedContribution,
    }))
    return [
      ...baseRows,
      {
        name: 'Net Delta',
        delta: totalDelta,
      },
    ]
  }, [rows, totalDelta])

  const yDomain = useMemo(() => {
    const maxAbs = waterfallData.reduce((acc, d) => Math.max(acc, Math.abs(d.delta || 0)), 1)
    const padded = Math.ceil(maxAbs * 1.25)
    return [-padded, padded]
  }, [waterfallData])

  return (
    <div className="h-72 rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-800">KPI Delta Decomposition (Waterfall)</h3>
        <span className={`text-sm font-semibold ${totalDelta >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
          Net: {formatValue(totalDelta, 2)}
        </span>
      </div>
      <ResponsiveContainer width="100%" height={220} minWidth={320}>
        <BarChart data={waterfallData} margin={{ top: 10, right: 20, left: 8, bottom: 40 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="name" angle={-20} textAnchor="end" interval={0} height={60} tick={{ fontSize: 11 }} />
          <YAxis domain={yDomain} tick={{ fontSize: 11 }} />
          <ReferenceLine y={0} stroke="#64748b" strokeOpacity={0.8} />
          <Tooltip formatter={(value, key) => [Number(value).toFixed(2), key]} />
          <Bar dataKey="delta" radius={[4, 4, 4, 4]} isAnimationActive={false}>
            {waterfallData.map((item, idx) => {
              const fill = item.delta >= 0 ? '#22c55e' : '#ef4444'
              const netFill = item.name === 'Net Delta' ? (item.delta >= 0 ? '#16a34a' : '#dc2626') : fill
              return <Cell key={`wf-cell-${idx}`} fill={netFill} />
            })}
            <LabelList dataKey="delta" formatter={(v) => Number(v).toFixed(1)} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export default function BusinessControlCenter() {
  const [selectedKpi, setSelectedKpi] = useState('csm')
  const [windowSize, setWindowSize] = useState(6)
  const [hoverX, setHoverX] = useState(null)
  const [dragStartLabel, setDragStartLabel] = useState(null)
  const [dragEndLabel, setDragEndLabel] = useState(null)
  const [zoomRange, setZoomRange] = useState(null)
  const { events, series } = useMemo(() => generateMockSeries({ seed: 20260326 }), [])
  const [activeEventIds, setActiveEventIds] = useState(() => events.map((e) => e.id))
  const [selectedEventId, setSelectedEventId] = useState(events[0]?.id ?? null)

  const selectedEvent = useMemo(() => events.find((e) => e.id === selectedEventId) || null, [events, selectedEventId])
  const eventNameMap = useMemo(() => new Map(events.map((e) => [e.id, e.name])), [events])
  const sideWindow = useMemo(() => Math.max(1, Math.floor(windowSize / 2)), [windowSize])

  const fullDisplaySeries = useMemo(() => {
    const activeSet = new Set(activeEventIds)
    return series.map((row) => ({
      ts: row.ts,
      dateLabel: row.dateLabel,
      ...row.observed,
      activeEventNames: row.activeEvents
        .filter((id) => activeSet.has(id))
        .map((id) => eventNameMap.get(id))
        .filter(Boolean),
    }))
  }, [series, activeEventIds, eventNameMap])

  const displaySeries = useMemo(() => {
    if (!zoomRange) return fullDisplaySeries
    return fullDisplaySeries.filter((d) => d.ts >= zoomRange.startTs && d.ts <= zoomRange.endTs)
  }, [fullDisplaySeries, zoomRange])

  const statSeries = useMemo(() => displaySeries.map((d) => ({ ts: d.ts, values: d })), [displaySeries])
  const windowStats = useMemo(
    () => calculateWindowStats(statSeries, selectedEvent, windowSize, sideWindow, sideWindow),
    [statSeries, selectedEvent, windowSize, sideWindow],
  )

  const attribution = useMemo(
    () =>
      calculateAttribution({
        series,
        displaySeries: statSeries,
        events,
        activeEventIds,
        targetMetric: selectedKpi,
        selectedEvent,
        windowSize,
        leftWindow: sideWindow,
        rightWindow: sideWindow,
      }),
    [series, statSeries, events, activeEventIds, selectedKpi, selectedEvent, windowSize, sideWindow],
  )

  const groupedEvents = useMemo(
    () => ({
      internal: events.filter((e) => e.category === 'internal'),
      external: events.filter((e) => e.category === 'external'),
      regulatory: events.filter((e) => e.category === 'regulatory'),
    }),
    [events],
  )

  const eventMarkers = useMemo(() => {
    const activeIdSet = new Set(activeEventIds)
    const active = events
      .filter((e) => activeIdSet.has(e.id))
      .map((e) => ({ ...e, markerTs: e.eventAt ?? e.startAt }))
      .filter((e) => Number.isFinite(e.markerTs))
      .sort((a, b) => a.markerTs - b.markerTs)

    let clusterLevel = 0
    return active.map((event, idx) => {
      const prev = active[idx - 1]
      if (!prev) clusterLevel = 0
      else {
        const near = monthDistance(event.markerTs, prev.markerTs) <= 1
        clusterLevel = near ? clusterLevel + 1 : 0
      }

      const isSelected = event.id === selectedEventId
      const prevNear = prev ? monthDistance(event.markerTs, prev.markerTs) <= 1 : false
      const next = active[idx + 1]
      const nextNear = next ? monthDistance(event.markerTs, next.markerTs) <= 1 : false
      const crowded = prevNear || nextNear

      return {
        ...event,
        labelLane: clusterLevel % 4,
        labelDx: (Math.floor(clusterLevel / 2) + 1) * (clusterLevel % 2 === 0 ? -10 : 10),
        showLabel: isSelected || !crowded || clusterLevel < 5,
      }
    })
  }, [events, activeEventIds, selectedEventId])

  const eventLabelNodes = useMemo(() => {
    if (!displaySeries.length) return []
    const labelToIndex = new Map(displaySeries.map((d, idx) => [d.dateLabel, idx]))
    const maxIdx = Math.max(1, displaySeries.length - 1)

    const visible = eventMarkers
      .map((event) => {
        const label = formatMonth(event.markerTs)
        const idx = labelToIndex.get(label)
        if (idx == null) return null
        return {
          ...event,
          xPct: (idx / maxIdx) * 100,
        }
      })
      .filter(Boolean)
      .sort((a, b) => a.xPct - b.xPct)

    let prevXPct = -100
    let lane = 0
    return visible.map((event) => {
      if (event.xPct - prevXPct < 7) lane = (lane + 1) % 4
      else lane = 0
      prevXPct = event.xPct
      return {
        ...event,
        lane,
      }
    })
  }, [displaySeries, eventMarkers])

  function toggleEvent(eventId) {
    setActiveEventIds((prev) => {
      const next = new Set(prev)
      if (next.has(eventId)) next.delete(eventId)
      else next.add(eventId)
      return [...next]
    })
  }

  function selectEventWithWindow(event) {
    setSelectedEventId(event.id)
    const pivot = event.eventAt ?? event.startAt
    if (!pivot) return

    const leftTs = addMonths(new Date(pivot), -sideWindow).getTime()
    const rightTs = addMonths(new Date(pivot), sideWindow).getTime()
    const inRange = fullDisplaySeries.filter((d) => d.ts >= leftTs && d.ts <= rightTs)
    if (!inRange.length) return
    setZoomRange({ startTs: inRange[0].ts, endTs: inRange[inRange.length - 1].ts })
  }

  function getTsFromLabel(label) {
    const found = fullDisplaySeries.find((d) => d.dateLabel === label)
    return found ? found.ts : null
  }

  function handleDragComplete() {
    if (!dragStartLabel || !dragEndLabel) return
    const startTsRaw = getTsFromLabel(dragStartLabel)
    const endTsRaw = getTsFromLabel(dragEndLabel)
    if (startTsRaw == null || endTsRaw == null || startTsRaw === endTsRaw) {
      setDragStartLabel(null)
      setDragEndLabel(null)
      return
    }
    setZoomRange({
      startTs: Math.min(startTsRaw, endTsRaw),
      endTs: Math.max(startTsRaw, endTsRaw),
    })
    setDragStartLabel(null)
    setDragEndLabel(null)
  }

  const activeSet = new Set(activeEventIds)

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#eef4ff_0%,#f8fafc_45%,#f8fafc_100%)] p-6 text-slate-800">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
        <header className="rounded-2xl border border-slate-200/80 bg-white/90 p-5 shadow-sm backdrop-blur">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Business Process Impact Control Center</h1>
              <p className="text-sm text-slate-600">Observed KPI trend + event attribution analysis</p>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
              <SlidersHorizontal className="h-4 w-4 text-slate-500" />
              <label className="text-xs text-slate-600" htmlFor="window-size">Window</label>
              <select
                id="window-size"
                value={windowSize}
                onChange={(e) => setWindowSize(Number(e.target.value))}
                className="rounded border border-slate-200 bg-white px-2 py-1 text-xs"
              >
                <option value={3}>3M</option>
                <option value={6}>6M</option>
                <option value={9}>9M</option>
              </select>
              <label className="ml-2 text-xs text-slate-600" htmlFor="kpi-select">Attribution KPI</label>
              <select
                id="kpi-select"
                value={selectedKpi}
                onChange={(e) => setSelectedKpi(e.target.value)}
                className="rounded border border-slate-200 bg-white px-2 py-1 text-xs"
              >
                {METRICS.map((m) => (
                  <option key={m} value={m}>{KPI_META[m].label}</option>
                ))}
              </select>
            </div>
          </div>
        </header>

        <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <aside className="rounded-2xl border border-slate-200/80 bg-white/90 p-4 shadow-sm backdrop-blur lg:col-span-3">
            <div className="mb-3 flex items-center gap-2">
              <Filter className="h-4 w-4 text-slate-500" />
              <h2 className="text-sm font-semibold">Event Management</h2>
            </div>

            {Object.keys(groupedEvents).map((categoryKey) => {
              const Icon = categoryIcon[categoryKey]
              return (
                <div key={categoryKey} className="mb-4">
                  <div className="mb-2 flex items-center gap-2">
                    <Icon className="h-4 w-4" style={{ color: CATEGORY_STYLES[categoryKey].hex }} />
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {CATEGORY_STYLES[categoryKey].label}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {groupedEvents[categoryKey].map((event) => {
                      const isActive = activeSet.has(event.id)
                      const isSelected = selectedEventId === event.id
                      return (
                        <button
                          key={event.id}
                          type="button"
                          onClick={() => selectEventWithWindow(event)}
                          className={`w-full rounded-xl border p-2 text-left transition ${isSelected ? 'border-slate-400 bg-slate-50/80 shadow-sm' : 'border-slate-200 hover:bg-slate-50/70'}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium">{event.name}</span>
                            <input
                              type="checkbox"
                              checked={isActive}
                              onChange={() => toggleEvent(event.id)}
                              onClick={(e) => e.stopPropagation()}
                              className="h-4 w-4 accent-slate-700"
                            />
                          </div>
                          <div className="mt-1 text-[11px] text-slate-500">
                            Event Time: {new Date(event.eventAt ?? event.startAt).toLocaleDateString()}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </aside>

          <main className="space-y-4 lg:col-span-9">
            <div className="h-[460px] rounded-2xl border border-slate-200/80 bg-white/90 p-4 shadow-sm backdrop-blur">
              <h3 className="mb-3 text-sm font-semibold text-slate-800">Global KPI Trend with Layered Event Overlays</h3>
              <div className="mb-2 flex items-center justify-end gap-2 text-xs">
                {zoomRange ? (
                  <button
                    type="button"
                    className="rounded border border-slate-200 px-2 py-1 text-slate-600 hover:bg-slate-50"
                    onClick={() => setZoomRange(null)}
                  >
                    Reset selection
                  </button>
                ) : null}
              </div>
              <div className="relative">
                <div className="absolute inset-x-5 top-1 z-20 h-12 pointer-events-none">
                  {eventLabelNodes.map((event) => (
                    <div
                      key={`${event.id}-label`}
                      className="pointer-events-auto absolute cursor-pointer whitespace-nowrap rounded bg-white/85 px-1.5 py-0.5 text-[10px] font-semibold shadow-sm"
                      style={{
                        left: `${event.xPct}%`,
                        top: `${event.lane * 11}px`,
                        transform: 'translateX(-20%)',
                        color: CATEGORY_STYLES[event.category].hex,
                      }}
                      onClick={() => selectEventWithWindow(event)}
                    >
                      {compactEventLabel(event.name)}
                    </div>
                  ))}
                </div>
                <ResponsiveContainer width="100%" height={390} minWidth={320}>
                  <ComposedChart
                    data={displaySeries}
                    margin={{ top: 22, right: 20, bottom: 24, left: 4 }}
                    onMouseDown={(state) => {
                      if (state?.activeLabel) {
                        setDragStartLabel(state.activeLabel)
                        setDragEndLabel(null)
                      }
                    }}
                    onMouseMove={(state) => {
                      if (state?.activeLabel) setHoverX(state.activeLabel)
                      if (dragStartLabel && state?.activeLabel) setDragEndLabel(state.activeLabel)
                    }}
                    onMouseUp={handleDragComplete}
                    onMouseLeave={() => {
                      setHoverX(null)
                      if (dragStartLabel && dragEndLabel) handleDragComplete()
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="dateLabel" tick={{ fontSize: 11 }} minTickGap={14} />
                    <YAxis yAxisId="kpi" tick={{ fontSize: 11 }} />
                    <Tooltip content={<EventTooltip />} />

                    {eventMarkers.map((event) => {
                      return (
                        <ReferenceLine
                          key={event.id}
                          x={formatMonth(event.markerTs)}
                          yAxisId="kpi"
                          ifOverflow="extendDomain"
                          stroke={CATEGORY_STYLES[event.category].hex}
                          strokeDasharray="3 3"
                          strokeOpacity={0.9}
                        />
                      )
                    })}

                    {dragStartLabel && dragEndLabel ? (
                      <ReferenceArea
                        x1={dragStartLabel}
                        x2={dragEndLabel}
                        yAxisId="kpi"
                        ifOverflow="extendDomain"
                        fill="#94a3b8"
                        fillOpacity={0.2}
                      />
                    ) : null}

                    {hoverX ? <ReferenceLine x={hoverX} yAxisId="kpi" stroke="#334155" strokeDasharray="4 3" /> : null}

                    <Line yAxisId="kpi" type="monotone" dataKey="csm" stroke={KPI_META.csm.color} strokeWidth={2.2} dot={false} />
                    <Line yAxisId="kpi" type="monotone" dataKey="retention" stroke={KPI_META.retention.color} strokeWidth={2.2} dot={false} />
                    <Line yAxisId="kpi" type="monotone" dataKey="ape" stroke={KPI_META.ape.color} strokeWidth={2.2} dot={false} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-4 shadow-sm backdrop-blur">
                <h3 className="mb-2 text-sm font-semibold">Pre vs Post Window Analysis ({sideWindow}L / {sideWindow}R)</h3>
                {!windowStats ? (
                  <p className="text-xs text-slate-500">Not enough data for selected event window.</p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {[...METRICS, ...(selectedEvent?.proxyKeys || [])].map((key) => {
                      const meta = KPI_META[key] || PROXY_META[key]
                      const stat = windowStats[key]
                      if (!meta || !stat) return null
                      return (
                        <div key={key} className="grid grid-cols-4 items-center gap-2 rounded border border-slate-100 p-2">
                          <div className="font-medium text-slate-700">{meta.label}</div>
                          <div className="text-slate-500">Pre: {formatValue(stat.pre, meta.decimals, meta.suffix)}</div>
                          <div className="text-slate-500">Post: {formatValue(stat.post, meta.decimals, meta.suffix)}</div>
                          <div className={stat.deltaAbs >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                            Delta: {formatValue(stat.deltaAbs, meta.decimals, meta.suffix)}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-4 shadow-sm backdrop-blur">
                <h3 className="mb-2 text-sm font-semibold">Attribution Snapshot ({KPI_META[selectedKpi].label})</h3>
                <div className="space-y-2 text-xs">
                  {attribution.rows.map((row) => (
                    <div key={row.eventId} className="rounded border border-slate-100 p-2">
                      <div className="flex items-center justify-between">
                        <div className="font-medium">{row.eventName}</div>
                        <div className={row.signedContribution >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                          {formatValue(row.signedContribution, 2)} ({formatValue(row.contributionPct, 1, '%')})
                        </div>
                      </div>
                      <div className="mt-1 text-[11px] text-slate-500">
                        {CATEGORY_STYLES[row.category].label} | Raw Delta: {formatValue(row.rawDelta, 2)}
                      </div>
                    </div>
                  ))}
                  {!attribution.rows.length ? <div className="text-slate-500">No active events for attribution.</div> : null}
                </div>
              </div>
            </div>

            <WaterfallPanel rows={attribution.rows} totalDelta={attribution.totalDelta} />
          </main>
        </section>
      </div>
    </div>
  )
}
