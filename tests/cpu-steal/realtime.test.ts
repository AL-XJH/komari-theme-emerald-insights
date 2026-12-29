import assert from 'node:assert/strict'
// eslint-disable-next-line test/no-import-node-test -- The repository uses Node's built-in test runner.
import { test } from 'node:test'
import { alignStealToTimeline } from '../../src/features/cpu-steal/alignment'
import { buildRealtimeStealSamples } from '../../src/features/cpu-steal/realtime'

const base = Date.parse('2026-12-29T00:00:00Z')
const iso = (offset: number) => new Date(base + offset).toISOString()

test('realtime Steal preserves null and omitted observations between real readings', () => {
  const records = [
    { time: iso(0), cpu_steal: 2 },
    { time: iso(3000), cpu_steal: null },
    { time: iso(6000), cpu_steal: 8 },
    { time: iso(9000) },
    { time: iso(12000), cpu_steal: 0 },
  ]
  const samples = buildRealtimeStealSamples(records)
  assert.deepEqual(alignStealToTimeline(records.map(record => record.time), samples, 0), [2, null, 8, null, 0])
})

test('realtime Steal never extends a reading before or after its timestamp', () => {
  const samples = buildRealtimeStealSamples([{ time: iso(3000), cpu_steal: 0 }])
  assert.deepEqual(alignStealToTimeline([iso(0), iso(3000), iso(6000)], samples, 0), [null, 0, null])
})

test('realtime Steal rejects invalid measurements and orders valid samples', () => {
  const samples = buildRealtimeStealSamples([
    { time: iso(6000), cpu_steal: 100 },
    { time: iso(0), cpu_steal: 2.5 },
    ...[Number.NaN, Number.POSITIVE_INFINITY, -1, 100.1].map(cpu_steal => ({ time: iso(3000), cpu_steal })),
    { time: 'invalid', cpu_steal: 4 },
  ])
  assert.deepEqual(samples, [
    { from: base, time: base, value: 2.5 },
    { from: base + 6000, time: base + 6000, value: 100 },
  ])
})
