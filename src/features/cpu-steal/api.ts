import { getSharedRpc } from '../../utils/rpc'

export interface StealSample {
  from: number
  time: number
  value: number
}

interface StealMetricPoint {
  time: number | string
  value: number | null
}

interface StealMetricSeries {
  metric_key?: string
  entity_id?: string
  interval_seconds?: number
  points?: StealMetricPoint[]
}

interface StealMetricResponse {
  series?: StealMetricSeries[]
}

function toMillis(value: number | string): number | null {
  if (typeof value === 'number')
    return Number.isFinite(value) ? value : null
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) ? parsed : null
}

export async function fetchCpuStealHistory(
  uuid: string,
  from: number,
  to: number,
): Promise<StealSample[]> {
  if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from)
    return []
  try {
    const start = Math.max(from, to - 2160 * 3600000)
    const hours = Math.max(1 / 60, (to - start) / 3600000)
    const response = await getSharedRpc().getClient().call<StealMetricResponse>('public:queryMetrics', {
      metric_keys: ['cpu.steal'],
      entity_id: uuid,
      start: new Date(start).toISOString(),
      end: new Date(to).toISOString(),
      hours,
      max_points: hours <= 1 ? 1200 : 720,
      aggregation: 'avg',
      fill_empty: false,
    })
    const samples: StealSample[] = []
    for (const series of response?.series ?? []) {
      if (series.metric_key && series.metric_key !== 'cpu.steal')
        continue
      if (series.entity_id && series.entity_id !== uuid)
        continue
      // History queries use rollups. A point timestamp alone cannot describe
      // its observed duration, so raw or malformed series remain unavailable.
      const intervalMs = Number(series.interval_seconds) * 1000
      if (!Number.isFinite(intervalMs) || intervalMs <= 0)
        continue
      for (const point of series.points ?? []) {
        const time = toMillis(point.time)
        const value = point.value
        if (time === null || typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 100)
          continue
        // Metricstore labels rollups with the bucket start. Never bridge
        // missing buckets or extend the returned data outside the query.
        const sampleFrom = Math.max(start, time)
        const sampleTo = Math.min(to, time + intervalMs)
        if (sampleTo > sampleFrom)
          samples.push({ from: sampleFrom, time: sampleTo, value })
      }
    }
    return samples.sort((a, b) => a.from - b.from)
  }
  catch {
    return []
  }
}
