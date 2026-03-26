const METRICS = ['csm', 'retention', 'ape']
const PROXIES = [
  'sttNeedsKeywordShare',
  'productCannibalizationRate',
  'quoteToIssueRate',
  'digitalJourneyDropOff',
  'underwritingTurnaroundDays',
  'persistency13M',
  'surrenderRate',
  'complianceDefectRate',
]

const CATEGORY_STYLES = {
  internal: { label: 'Internal', hex: '#3b82f6' },
  external: { label: 'External', hex: '#f59e0b' },
  regulatory: { label: 'Regulatory', hex: '#10b981' },
}

const KPI_META = {
  csm: { label: 'CSM', color: '#2563eb', decimals: 1, suffix: '' },
  retention: { label: 'Retention', color: '#0f766e', decimals: 2, suffix: '%' },
  ape: { label: 'APE', color: '#7c3aed', decimals: 1, suffix: '' },
}

const PROXY_META = {
  sttNeedsKeywordShare: { label: 'STT Needs Keyword Share', decimals: 2, suffix: '%' },
  productCannibalizationRate: { label: 'Product Cannibalization Rate', decimals: 2, suffix: '%' },
  quoteToIssueRate: { label: 'Quote-to-Issue Rate', decimals: 2, suffix: '%' },
  digitalJourneyDropOff: { label: 'Digital Journey Drop-off', decimals: 2, suffix: '%' },
  underwritingTurnaroundDays: { label: 'Underwriting Turnaround', decimals: 1, suffix: ' days' },
  persistency13M: { label: '13M Persistency', decimals: 2, suffix: '%' },
  surrenderRate: { label: 'Surrender Rate', decimals: 2, suffix: '%' },
  complianceDefectRate: { label: 'Compliance Defect Rate', decimals: 2, suffix: '%' },
}

function mulberry32(seed) {
  let t = seed
  return function random() {
    t += 0x6d2b79f5
    let x = Math.imul(t ^ (t >>> 15), t | 1)
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v))
}

function toMonthStart(date) {
  const d = new Date(date)
  d.setDate(1)
  d.setHours(0, 0, 0, 0)
  return d
}

function addMonths(date, months) {
  const d = new Date(date)
  d.setMonth(d.getMonth() + months)
  return toMonthStart(d)
}

function monthDiff(a, b) {
  return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth())
}

function isNearEventPoint(ts, eventTs) {
  return ts === eventTs
}

function formatMonth(ts) {
  return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short' }).format(new Date(ts))
}

export function createMockEvents(startDate) {
  const base = toMonthStart(startDate)
  return [
    {
      id: 'ev_product_launch',
      name: '신한라이프 암보험 신상품 출시',
      category: 'internal',
      eventAt: addMonths(base, 8).getTime(),
      effectMonths: 12,
      weight: 1.15,
      proxyKeys: ['sttNeedsKeywordShare', 'productCannibalizationRate', 'quoteToIssueRate'],
      impacts: { csm: 14, retention: 1.4, ape: 9 },
      proxies: { sttNeedsKeywordShare: 4.1, productCannibalizationRate: 1.3, quoteToIssueRate: 1.8 },
    },
    {
      id: 'ev_digital_ux',
      name: '디지털 UX 가입동선 개편',
      category: 'internal',
      eventAt: addMonths(base, 20).getTime(),
      effectMonths: 10,
      weight: 0.95,
      proxyKeys: ['digitalJourneyDropOff', 'quoteToIssueRate', 'underwritingTurnaroundDays'],
      impacts: { csm: 6, retention: 2.2, ape: 4 },
      proxies: { digitalJourneyDropOff: -2.8, quoteToIssueRate: 1.1, underwritingTurnaroundDays: -1.2 },
    },
    {
      id: 'ev_competitor',
      name: '경쟁사 암보험 저가공세',
      category: 'external',
      eventAt: addMonths(base, 12).getTime(),
      effectMonths: 11,
      weight: 1.05,
      proxyKeys: ['surrenderRate', 'persistency13M', 'productCannibalizationRate'],
      impacts: { csm: -10, retention: -1.8, ape: -6.5 },
      proxies: { surrenderRate: 1.7, persistency13M: -1.1, productCannibalizationRate: 0.9 },
    },
    {
      id: 'ev_market',
      name: '금리/시장 변동성 확대',
      category: 'external',
      eventAt: addMonths(base, 26).getTime(),
      effectMonths: 8,
      weight: 0.85,
      proxyKeys: ['quoteToIssueRate', 'surrenderRate', 'persistency13M'],
      impacts: { csm: -7, retention: -0.9, ape: -3.8 },
      proxies: { quoteToIssueRate: -0.9, surrenderRate: 0.8, persistency13M: -0.6 },
    },
    {
      id: 'ev_regulation',
      name: '금융당국 상품설명 의무 강화',
      category: 'regulatory',
      eventAt: addMonths(base, 15).getTime(),
      effectMonths: 12,
      weight: 1.1,
      proxyKeys: ['complianceDefectRate', 'underwritingTurnaroundDays', 'quoteToIssueRate'],
      impacts: { csm: -4.5, retention: -0.6, ape: -2.2 },
      proxies: { complianceDefectRate: 1.4, underwritingTurnaroundDays: 1.1, quoteToIssueRate: -0.7 },
    },
    {
      id: 'ev_ga_promo',
      name: 'GA 프로모션 확대',
      category: 'internal',
      eventAt: addMonths(base, 10).getTime(),
      effectMonths: 7,
      weight: 1.02,
      proxyKeys: ['quoteToIssueRate', 'productCannibalizationRate', 'surrenderRate'],
      impacts: { csm: 5.2, retention: -0.4, ape: 7.1 },
      proxies: { quoteToIssueRate: 1.5, productCannibalizationRate: 0.8, surrenderRate: 0.4 },
    },
    {
      id: 'ev_sadam_launch',
      name: '새담 상품 출시',
      category: 'internal',
      eventAt: addMonths(base, 18).getTime(),
      effectMonths: 9,
      weight: 1.08,
      proxyKeys: ['sttNeedsKeywordShare', 'quoteToIssueRate', 'persistency13M'],
      impacts: { csm: 8.4, retention: 0.9, ape: 6.3 },
      proxies: { sttNeedsKeywordShare: 2.6, quoteToIssueRate: 1.3, persistency13M: 0.5 },
    },
    {
      id: 'ev_bancassurance_comp',
      name: '은행채널 제휴경쟁 심화',
      category: 'external',
      eventAt: addMonths(base, 22).getTime(),
      effectMonths: 8,
      weight: 0.98,
      proxyKeys: ['quoteToIssueRate', 'surrenderRate', 'persistency13M'],
      impacts: { csm: -4.8, retention: -0.7, ape: -3.9 },
      proxies: { quoteToIssueRate: -0.8, surrenderRate: 0.7, persistency13M: -0.4 },
    },
    {
      id: 'ev_cancer_claim_issue',
      name: '업계 암보험 손해율 이슈 확산',
      category: 'external',
      eventAt: addMonths(base, 28).getTime(),
      effectMonths: 10,
      weight: 1.06,
      proxyKeys: ['surrenderRate', 'persistency13M', 'complianceDefectRate'],
      impacts: { csm: -6.7, retention: -1.1, ape: -2.6 },
      proxies: { surrenderRate: 1.0, persistency13M: -0.8, complianceDefectRate: 0.4 },
    },
    {
      id: 'ev_underwriting_ai',
      name: 'AI 언더라이팅 1차 도입',
      category: 'internal',
      eventAt: addMonths(base, 24).getTime(),
      effectMonths: 8,
      weight: 1.0,
      proxyKeys: ['underwritingTurnaroundDays', 'quoteToIssueRate', 'complianceDefectRate'],
      impacts: { csm: 3.9, retention: 0.5, ape: 2.7 },
      proxies: { underwritingTurnaroundDays: -1.4, quoteToIssueRate: 0.9, complianceDefectRate: -0.2 },
    },
    {
      id: 'ev_reg_ad_review',
      name: '보험광고 심의기준 강화',
      category: 'regulatory',
      eventAt: addMonths(base, 30).getTime(),
      effectMonths: 9,
      weight: 1.03,
      proxyKeys: ['complianceDefectRate', 'quoteToIssueRate', 'digitalJourneyDropOff'],
      impacts: { csm: -3.8, retention: -0.3, ape: -2.9 },
      proxies: { complianceDefectRate: 0.9, quoteToIssueRate: -0.6, digitalJourneyDropOff: 0.5 },
    },
    {
      id: 'ev_reg_sales_rule',
      name: 'GA 판매수수료 공시/규제 강화',
      category: 'regulatory',
      eventAt: addMonths(base, 34).getTime(),
      effectMonths: 8,
      weight: 1.04,
      proxyKeys: ['quoteToIssueRate', 'complianceDefectRate', 'persistency13M'],
      impacts: { csm: -3.1, retention: 0.2, ape: -4.1 },
      proxies: { quoteToIssueRate: -0.7, complianceDefectRate: 0.6, persistency13M: 0.3 },
    },
    {
      id: 'ev_brand_campaign',
      name: '브랜드 신뢰 캠페인 집행',
      category: 'internal',
      eventAt: addMonths(base, 32).getTime(),
      effectMonths: 7,
      weight: 0.92,
      proxyKeys: ['sttNeedsKeywordShare', 'persistency13M', 'surrenderRate'],
      impacts: { csm: 2.7, retention: 0.8, ape: 1.9 },
      proxies: { sttNeedsKeywordShare: 1.5, persistency13M: 0.4, surrenderRate: -0.3 },
    },
  ]
}

function computeEventImpactAtTs(ts, event, key, sourceObj) {
  if (ts < event.eventAt) return 0
  const elapsed = monthDiff(new Date(event.eventAt), new Date(ts))
  if (elapsed > event.effectMonths) return 0
  const decay = Math.exp((-2 * elapsed) / Math.max(1, event.effectMonths))
  const shape = 0.8 + decay
  const magnitude = sourceObj[key] || 0
  return magnitude * event.weight * shape
}

export function generateMockSeries({ startDate = new Date('2023-01-01'), points = 42, seed = 20260326 } = {}) {
  const random = mulberry32(seed)
  const events = createMockEvents(startDate)

  const baseLevels = {
    csm: 100,
    retention: 86,
    ape: 72,
    sttNeedsKeywordShare: 32,
    productCannibalizationRate: 4.8,
    quoteToIssueRate: 36,
    digitalJourneyDropOff: 22,
    underwritingTurnaroundDays: 7.8,
    persistency13M: 84,
    surrenderRate: 3.9,
    complianceDefectRate: 1.8,
  }

  const noiseScale = {
    csm: 2.2,
    retention: 0.25,
    ape: 1.9,
    sttNeedsKeywordShare: 0.7,
    productCannibalizationRate: 0.15,
    quoteToIssueRate: 0.35,
    digitalJourneyDropOff: 0.3,
    underwritingTurnaroundDays: 0.2,
    persistency13M: 0.25,
    surrenderRate: 0.15,
    complianceDefectRate: 0.08,
  }

  const trend = {
    csm: 0.35,
    retention: 0.04,
    ape: 0.22,
    sttNeedsKeywordShare: 0.05,
    productCannibalizationRate: -0.006,
    quoteToIssueRate: 0.03,
    digitalJourneyDropOff: -0.02,
    underwritingTurnaroundDays: -0.01,
    persistency13M: 0.02,
    surrenderRate: -0.004,
    complianceDefectRate: -0.003,
  }

  const series = Array.from({ length: points }, (_, i) => {
    const date = addMonths(startDate, i)
    const ts = date.getTime()
    const baseAtT = {}
    const noise = {}
    const allKeys = [...METRICS, ...PROXIES]

    allKeys.forEach((k) => {
      baseAtT[k] = baseLevels[k] + trend[k] * i
      noise[k] = (random() - 0.5) * 2 * noiseScale[k]
    })

    const eventContrib = {}
    events.forEach((event) => {
      eventContrib[event.id] = {}
      allKeys.forEach((k) => {
        const source = METRICS.includes(k) ? event.impacts : event.proxies
        eventContrib[event.id][k] = computeEventImpactAtTs(ts, event, k, source)
      })
    })

    const observed = {}
    allKeys.forEach((k) => {
      const activeSum = events.reduce((acc, ev) => acc + eventContrib[ev.id][k], 0)
      observed[k] = baseAtT[k] + activeSum + noise[k]
    })

    observed.retention = clamp(observed.retention, 70, 99.5)
    observed.productCannibalizationRate = clamp(observed.productCannibalizationRate, 0.2, 15)
    observed.digitalJourneyDropOff = clamp(observed.digitalJourneyDropOff, 4, 42)
    observed.underwritingTurnaroundDays = clamp(observed.underwritingTurnaroundDays, 2, 20)
    observed.persistency13M = clamp(observed.persistency13M, 70, 99)
    observed.surrenderRate = clamp(observed.surrenderRate, 0.5, 12)
    observed.complianceDefectRate = clamp(observed.complianceDefectRate, 0.1, 8)

    return {
      ts,
      dateLabel: formatMonth(ts),
      baseAtT,
      noise,
      observed,
      eventContrib,
      activeEvents: events.filter((e) => isNearEventPoint(ts, e.eventAt)).map((e) => e.id),
    }
  })

  return { events, series }
}

export function buildCounterfactualSeries(series, activeEventIds) {
  const activeSet = new Set(activeEventIds)
  return series.map((row) => {
    const values = {}
    const allKeys = [...METRICS, ...PROXIES]
    allKeys.forEach((k) => {
      let total = row.baseAtT[k] + row.noise[k]
      Object.keys(row.eventContrib).forEach((eventId) => {
        if (activeSet.has(eventId)) total += row.eventContrib[eventId][k]
      })
      values[k] = total
    })

    values.retention = clamp(values.retention, 70, 99.5)
    values.productCannibalizationRate = clamp(values.productCannibalizationRate, 0.2, 15)
    values.digitalJourneyDropOff = clamp(values.digitalJourneyDropOff, 4, 42)
    values.underwritingTurnaroundDays = clamp(values.underwritingTurnaroundDays, 2, 20)
    values.persistency13M = clamp(values.persistency13M, 70, 99)
    values.surrenderRate = clamp(values.surrenderRate, 0.5, 12)
    values.complianceDefectRate = clamp(values.complianceDefectRate, 0.1, 8)

    return { ts: row.ts, dateLabel: row.dateLabel, values, activeEvents: row.activeEvents }
  })
}

export function calculateWindowStats(displaySeries, selectedEvent, windowSize = 6, leftWindow, rightWindow) {
  if (!selectedEvent || !displaySeries.length) return null
  const eventAt = selectedEvent.eventAt ?? selectedEvent.startAt
  if (!eventAt) return null
  const left = leftWindow ?? windowSize
  const right = rightWindow ?? windowSize
  const preRows = displaySeries.filter((d) => d.ts < eventAt).slice(-left)
  const postRows = displaySeries.filter((d) => d.ts > eventAt).slice(0, right)
  if (!preRows.length || !postRows.length) return null

  const allKeys = [...METRICS, ...PROXIES]
  const avg = (rows, key) => rows.reduce((sum, r) => sum + r.values[key], 0) / rows.length
  const result = {}
  allKeys.forEach((k) => {
    const pre = avg(preRows, k)
    const post = avg(postRows, k)
    result[k] = {
      pre,
      post,
      deltaAbs: post - pre,
      deltaPct: pre !== 0 ? ((post - pre) / Math.abs(pre)) * 100 : 0,
    }
  })

  return result
}

export function calculateAttribution({
  series,
  displaySeries,
  events,
  activeEventIds,
  targetMetric = 'csm',
  selectedEvent,
  windowSize = 6,
  leftWindow,
  rightWindow,
}) {
  if (!series.length || !displaySeries.length) return { rows: [], totalDelta: 0 }
  const fallbackStart = displaySeries[Math.max(0, displaySeries.length - windowSize * 2)]?.ts ?? displaySeries[0]?.ts
  const fallbackEnd = displaySeries[displaySeries.length - 1]?.ts
  const eventWindow = selectedEvent || { eventAt: fallbackStart, endAt: fallbackEnd }
  const eventAt = eventWindow.eventAt ?? eventWindow.startAt

  const left = leftWindow ?? windowSize
  const right = rightWindow ?? windowSize
  const preRows = displaySeries.filter((d) => d.ts < eventAt).slice(-left)
  const postRows = displaySeries.filter((d) => d.ts > (eventWindow.endAt ?? eventAt)).slice(0, right)
  if (!preRows.length || !postRows.length) return { rows: [], totalDelta: 0 }

  const avg = (rows, key) => rows.reduce((sum, r) => sum + r.values[key], 0) / rows.length
  const totalDelta = avg(postRows, targetMetric) - avg(preRows, targetMetric)

  const preRawRows = series.filter((d) => d.ts < eventAt).slice(-left)
  const postRawRows = series.filter((d) => d.ts > (eventWindow.endAt ?? eventAt)).slice(0, right)
  const activeSet = new Set(activeEventIds)

  const proxyWeights = {
    sttNeedsKeywordShare: 0.15,
    productCannibalizationRate: 0.18,
    quoteToIssueRate: 0.16,
    digitalJourneyDropOff: 0.14,
    underwritingTurnaroundDays: 0.11,
    persistency13M: 0.12,
    surrenderRate: 0.09,
    complianceDefectRate: 0.05,
  }

  const rows = events
    .filter((e) => activeSet.has(e.id))
    .map((event) => {
      const preMetric = preRawRows.reduce((sum, r) => sum + (r.eventContrib[event.id]?.[targetMetric] || 0), 0) / preRawRows.length
      const postMetric = postRawRows.reduce((sum, r) => sum + (r.eventContrib[event.id]?.[targetMetric] || 0), 0) / postRawRows.length
      const rawDelta = postMetric - preMetric

      const proxySignal = Object.entries(proxyWeights).reduce((acc, [proxyKey, weight]) => {
        const preP = preRawRows.reduce((sum, r) => sum + (r.eventContrib[event.id]?.[proxyKey] || 0), 0) / preRawRows.length
        const postP = postRawRows.reduce((sum, r) => sum + (r.eventContrib[event.id]?.[proxyKey] || 0), 0) / postRawRows.length
        return acc + Math.abs(postP - preP) * weight
      }, 0)

      const score = Math.abs(rawDelta) * event.weight * (1 + proxySignal * 0.1)
      return {
        eventId: event.id,
        eventName: event.name,
        category: event.category,
        rawDelta,
        direction: Math.sign(rawDelta || 0),
        score,
      }
    })

  const scoreSum = rows.reduce((sum, r) => sum + r.score, 0) || 1
  const normalized = rows
    .map((r) => {
      const contributionPct = (r.score / scoreSum) * 100
      const signedContribution = (contributionPct / 100) * totalDelta * (r.direction === 0 ? 1 : r.direction)
      return { ...r, contributionPct, signedContribution }
    })
    .sort((a, b) => Math.abs(b.signedContribution) - Math.abs(a.signedContribution))

  return { rows: normalized, totalDelta }
}

export const ImpactMeta = { METRICS, PROXIES, KPI_META, PROXY_META, CATEGORY_STYLES, formatMonth }
