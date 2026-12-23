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
  try {
    const hours = Math.min(2160, Math.max(1 / 60, (to - from) / 3600000))
    const response = await getSharedRpc().getClient().call<StealMetricResponse>('public:queryMetrics', {
      metric_keys: ['cpu.steal'],
      entity_id: uuid,
      hours,
      max_points: hours <= 1 ? 1200 : 720,
      aggregation: 'avg',
      fill_empty: false,
    })
    const points: { time: number, value: number }[] = []
    for (const series of response?.series ?? []) {
      if (series.metric_key && series.metric_key !== 'cpu.steal')
        continue
      for (const point of series.points ?? []) {
        const time = toMillis(point.time)
        if (time === null || point.value === null || point.value === undefined)
          continue
        const value = Number(point.value)
        if (Number.isFinite(value) && value >= 0 && value <= 100)
          points.push({ time, value })
      }
    }
    points.sort((a, b) => a.time - b.time)
    const samples: StealSample[] = []
    let previousTime = points[0] ? Math.max(from, points[0].time - 60000) : from
    for (const point of points) {
      if (point.time <= previousTime)
        continue
      samples.push({ from: previousTime, time: point.time, value: point.value })
      previousTime = point.time
    }
    return samples
  }
  catch {
    return []
  }
}
