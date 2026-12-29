import type { StealSample } from './api'

interface StealStatusRecord {
  time: string
  cpu_steal?: number | null
}

export function buildRealtimeStealSamples(records: readonly StealStatusRecord[]): StealSample[] {
  const samples: StealSample[] = []
  for (const record of records) {
    const value = record.cpu_steal
    const time = Date.parse(record.time)
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 100 || !Number.isFinite(time))
      continue
    // Recent reports describe observations at their own timestamps. Missing
    // observations must remain gaps instead of inheriting the next value.
    samples.push({ from: time, time, value })
  }
  return samples.sort((a, b) => a.time - b.time)
}
