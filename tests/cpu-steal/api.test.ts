import assert from 'node:assert/strict'
// eslint-disable-next-line test/no-import-node-test -- Tests use Node's built-in runner, not Vitest.
import { test } from 'node:test'
import { alignStealToTimeline } from '../../src/features/cpu-steal/alignment'
import { fetchCpuStealHistory } from '../../src/features/cpu-steal/api'
import { getSharedRpc, resetSharedRpc } from '../../src/utils/rpc'

test('CPU Steal history reads metricstore cpu.steal via RPC and filters invalid points', async (t) => {
  resetSharedRpc()
  const rpc = getSharedRpc().getClient()
  t.after(() => resetSharedRpc())

  let calledMethod = ''
  let calledParams: Record<string, unknown> = {}
  rpc.call = async (method: string, params?: Record<string, unknown>) => {
    calledMethod = method
    calledParams = params ?? {}
    return {
      series: [
        {
          metric_key: 'cpu.steal',
          entity_id: 'node-A',
          interval_seconds: 60,
          downsampled: true,
          points: [
            { time: '1970-01-01T00:03:00Z', value: 2.5 },
            { time: '1970-01-01T00:01:00Z', value: 0 },
            { time: '1970-01-01T00:04:00Z', value: 150 },
            { time: '1970-01-01T00:05:00Z', value: null },
          ],
        },
      ],
    }
  }

  const samples = await fetchCpuStealHistory('node-A', 0, 240000)
  assert.equal(calledMethod, 'public:queryMetrics')
  assert.deepEqual(calledParams.metric_keys, ['cpu.steal'])
  assert.equal(calledParams.entity_id, 'node-A')
  assert.equal(calledParams.start, '1970-01-01T00:00:00.000Z')
  assert.equal(calledParams.end, '1970-01-01T00:04:00.000Z')
  assert.ok(Math.abs(Number(calledParams.hours) - 4 / 60) < 1e-9)
  assert.deepEqual(samples, [
    { from: 60000, time: 120000, value: 0 },
    { from: 180000, time: 240000, value: 2.5 },
  ])

  rpc.call = async () => {
    throw new Error('Method not found')
  }
  assert.deepEqual(await fetchCpuStealHistory('node-A', 0, 240000), [])

  rpc.call = async () => ({ series: [] })
  assert.deepEqual(await fetchCpuStealHistory('node-A', 0, 240000), [])
})

test('CPU Steal metric buckets preserve offline gaps on the load timeline', async (t) => {
  resetSharedRpc()
  t.after(() => resetSharedRpc())
  getSharedRpc().getClient().call = async () => ({
    series: [{
      metric_key: 'cpu.steal',
      interval_seconds: 60,
      downsampled: true,
      points: [{ time: 0, value: 2 }, { time: 240000, value: 8 }],
    }],
  })
  const samples = await fetchCpuStealHistory('node-A', 0, 360000)
  const timeline = [0, 60000, 120000, 180000, 240000, 300000].map(time => new Date(time).toISOString())
  assert.deepEqual(alignStealToTimeline(timeline, samples, 60000), [2, null, null, null, 8, null])
})

test('CPU Steal uses each series interval and clips buckets to the requested window', async (t) => {
  resetSharedRpc()
  t.after(() => resetSharedRpc())
  getSharedRpc().getClient().call = async () => ({
    series: [
      { metric_key: 'cpu.steal', entity_id: 'other-node', interval_seconds: 900, points: [{ time: 0, value: 99 }] },
      { metric_key: 'cpu.usage', interval_seconds: 900, points: [{ time: 0, value: 99 }] },
      { metric_key: 'cpu.steal', interval_seconds: 900, points: [
        { time: 0, value: 3 },
        { time: 900000, value: 7 },
        { time: 1800000, value: 9 },
      ] },
    ],
  })
  assert.deepEqual(await fetchCpuStealHistory('node-A', 300000, 1200000), [
    { from: 300000, time: 900000, value: 3 },
    { from: 900000, time: 1200000, value: 7 },
  ])
})

test('CPU Steal does not infer observation spans from missing or invalid intervals', async (t) => {
  resetSharedRpc()
  t.after(() => resetSharedRpc())
  getSharedRpc().getClient().call = async () => ({
    series: [undefined, 0, -60, Number.NaN, Number.POSITIVE_INFINITY].map(interval_seconds => ({
      metric_key: 'cpu.steal',
      interval_seconds,
      points: [{ time: 60000, value: 2 }],
    })),
  })
  assert.deepEqual(await fetchCpuStealHistory('node-A', 0, 120000), [])
})

test('CPU Steal rejects invalid windows before issuing RPC', async (t) => {
  resetSharedRpc()
  t.after(() => resetSharedRpc())
  let calls = 0
  getSharedRpc().getClient().call = async () => {
    calls++
    return { series: [] }
  }
  for (const [from, to] of [[1, 1], [2, 1], [Number.NaN, 1], [0, Number.POSITIVE_INFINITY]])
    assert.deepEqual(await fetchCpuStealHistory('node-A', from!, to!), [])
  assert.equal(calls, 0)
})
