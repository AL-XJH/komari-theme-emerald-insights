import assert from 'node:assert/strict'
// eslint-disable-next-line test/no-import-node-test -- Tests use Node's built-in runner, not Vitest.
import { test } from 'node:test'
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
  assert.ok(Math.abs(Number(calledParams.hours) - 4 / 60) < 1e-9)
  assert.deepEqual(samples, [
    { from: 0, time: 60000, value: 0 },
    { from: 60000, time: 180000, value: 2.5 },
  ])

  rpc.call = async () => {
    throw new Error('Method not found')
  }
  assert.deepEqual(await fetchCpuStealHistory('node-A', 0, 240000), [])

  rpc.call = async () => ({ series: [] })
  assert.deepEqual(await fetchCpuStealHistory('node-A', 0, 240000), [])
})
