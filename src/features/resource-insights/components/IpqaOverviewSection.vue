<script setup lang="ts">
import type { IpqaFleetOverview, IpqaSemanticChange } from '@/features/ipqa/types'
import type { NodeData } from '@/stores/nodes'
import { Icon } from '@iconify/vue'
import { computed, onMounted, ref, watch } from 'vue'
import IpqaFleetSummary from '@/features/ipqa/components/IpqaFleetSummary.vue'
import IpqaMediaMatrix from '@/features/ipqa/components/IpqaMediaMatrix.vue'
import IpqaNodeGrid from '@/features/ipqa/components/IpqaNodeGrid.vue'
import IpqaRiskMatrix from '@/features/ipqa/components/IpqaRiskMatrix.vue'
import RecentIpqaChanges from '@/features/ipqa/components/RecentIpqaChanges.vue'
import { fetchFleetOverview, fetchNodeChanges, IpqaApiError } from '@/features/ipqa/services/api'
import { useAppStore } from '@/stores/app'

const props = defineProps<{
  nodes: readonly NodeData[]
  loading?: boolean
}>()

const loading = ref(false)
const overview = ref<IpqaFleetOverview | null>(null)
const recentChanges = ref<Array<IpqaSemanticChange & { nodeUuid?: string, nodeName: string }>>([])
const isPluginAvailable = ref<boolean | null>(null)
const errorMessage = ref('')
const lastSuccessAt = ref<string | null>(null)

let loadGeneration = 0

defineExpose({
  refresh: loadData,
})

const activeNodeUuids = computed(() => new Set(props.nodes.map(n => n.uuid)))

// Reactive filtered overview strictly synchronized with the currently active nodes in Komari
const displayOverview = computed<IpqaFleetOverview | null>(() => {
  if (!overview.value)
    return null
  const activeUuids = activeNodeUuids.value
  // Only include nodes that actually have IPQA archives; skip nodes without IPQA installed
  const filteredNodes = overview.value.nodes.filter(n => activeUuids.has(n.uuid) && n.status !== 'no_archive' && (n.has_ipv4 || n.has_ipv6))

  const totalNodes = props.nodes.length
  const ipqaNodes = filteredNodes.filter(n => n.status !== 'no_archive').length
  const nodesWithRisk = filteredNodes.filter(n =>
    ['Medium', 'High', 'Critical'].includes(n.highest_risk?.category ?? ''),
  ).length
  const nodesWithChangesToday = filteredNodes.filter(n => (n.changes_today ?? 0) > 0).length

  return {
    ...overview.value,
    total_nodes: totalNodes,
    ipqa_nodes: ipqaNodes,
    nodes_with_risk: nodesWithRisk,
    nodes_with_changes_today: nodesWithChangesToday,
    nodes: filteredNodes,
  }
})

// Filter recent changes to only include currently active nodes
const displayRecentChanges = computed(() => {
  const activeUuids = activeNodeUuids.value
  return recentChanges.value.filter(c => !c.nodeUuid || activeUuids.has(c.nodeUuid))
})

const hasIpqaData = computed(() => {
  return displayOverview.value && displayOverview.value.ipqa_nodes > 0
})

async function loadData() {
  const generation = ++loadGeneration
  loading.value = true
  errorMessage.value = ''
  try {
    const targetUuids = props.nodes.map(n => n.uuid)
    const data = await fetchFleetOverview(targetUuids.length > 0 ? targetUuids : undefined)
    if (generation !== loadGeneration)
      return
    if (data) {
      overview.value = data
      isPluginAvailable.value = true
      lastSuccessAt.value = new Date().toISOString()
      const activeUuids = activeNodeUuids.value
      const archivedNodes = data.nodes.filter(node =>
        activeUuids.has(node.uuid) && (node.has_ipv4 || node.has_ipv6 || node.changes_today > 0),
      )
      const changesByNode = await Promise.allSettled(
        archivedNodes.map(async node => ({
          node,
          changes: await fetchNodeChanges(node.uuid),
        })),
      )

      if (generation !== loadGeneration)
        return

      const allChanges: Array<IpqaSemanticChange & { nodeUuid?: string, nodeName: string }> = []
      for (const result of changesByNode) {
        if (result.status === 'rejected') {
          errorMessage.value = '概览已更新，部分节点的近期变动更新失败，可重试获取'
          continue
        }
        const { node, changes } = result.value
        for (const c of changes) {
          if (c.field && (c.field.includes('Head') || c.field.includes('Time') || c.field.includes('timestamp'))) {
            continue
          }
          allChanges.push({ ...c, nodeUuid: node.uuid, nodeName: node.name })
        }
      }

      allChanges.sort((a, b) => b.date.localeCompare(a.date))
      if (!errorMessage.value)
        recentChanges.value = allChanges.slice(0, 15)
    }
    else {
      isPluginAvailable.value = true
      lastSuccessAt.value = new Date().toISOString()
      // Neutral fallback when IPQA data cannot be reached on the initial load.
      overview.value = {
        schema_version: 1,
        updated_at: new Date().toISOString(),
        total_nodes: props.nodes.length,
        ipqa_nodes: 0,
        nodes_with_risk: 0,
        nodes_with_changes_today: 0,
        latest_archive_date: null,
        nodes: props.nodes.map(n => ({
          uuid: n.uuid,
          name: n.name,
          status: 'no_archive',
          latest_date: null,
          has_ipv4: false,
          has_ipv6: false,
          highest_risk: { category: 'Unknown', source: 'None' },
          media_summary: {},
          ai_summary: {},
          changes_today: 0,
        })),
      }
    }
  }
  catch (err) {
    if (generation !== loadGeneration)
      return
    console.warn('[IPQA] Failed to load IPQA overview:', err)
    errorMessage.value = err instanceof Error ? err.message : 'IPQA 数据更新失败，请重试'
    if (err instanceof IpqaApiError && err.kind === 'not-installed' && !overview.value)
      isPluginAvailable.value = false
  }
  finally {
    if (generation === loadGeneration) {
      loading.value = false
    }
  }
}

const appStore = useAppStore()

onMounted(() => {
  void loadData()
})

watch(
  () => props.nodes.map(n => n.uuid).join(','),
  (newVal, oldVal) => {
    if (newVal !== oldVal && isPluginAvailable.value !== false) {
      void loadData()
    }
  },
)
</script>

<template>
  <section
    v-if="appStore.enableIpqaOverview"
    class="space-y-4"
  >
    <!-- Header -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-2">
        <Icon icon="lucide:shield-check" class="size-4 text-muted-foreground shrink-0" />
        <div>
          <div class="flex items-center gap-2">
            <h3 class="text-sm font-semibold text-neutral-800 dark:text-neutral-100">
              IP 质量与归档概览
            </h3>
          </div>
          <p class="text-xs text-muted-foreground">
            风控评分、流媒体与 AI 解锁及每日归档变动
          </p>
        </div>
      </div>
      <span v-if="displayOverview?.latest_archive_date" class="text-xs text-muted-foreground">
        最新存档 {{ displayOverview.latest_archive_date }}
      </span>
    </div>

    <!-- 1. Fleet Summary Strip / Skeleton -->
    <div v-if="(props.loading || loading) && !displayOverview" class="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <div v-for="i in 4" :key="i" class="h-16 animate-pulse rounded-md bg-neutral-500/10" />
    </div>
    <IpqaFleetSummary v-else-if="displayOverview && isPluginAvailable !== false" :overview="displayOverview" />

    <div v-if="errorMessage" role="alert" class="flex flex-wrap items-center justify-between gap-2 rounded-md bg-neutral-500/[0.06] p-3 text-xs text-neutral-700 dark:text-neutral-300">
      <span>{{ errorMessage }}</span>
      <button type="button" class="font-medium underline disabled:opacity-50" :disabled="loading" @click="loadData">
        重试
      </button>
    </div>

    <!-- Plugin missing / no data: concise, no store promo -->
    <div
      v-if="isPluginAvailable === false || (!hasIpqaData && !loading && !errorMessage)"
      class="rounded-md soft-card bg-background/80 p-6 text-center text-xs text-muted-foreground"
    >
      <Icon icon="lucide:shield-off" class="w-6 h-6 mx-auto mb-2 opacity-50" />
      <span>{{ isPluginAvailable === false ? '未检测到 IPQA 插件' : '暂无节点 IPQA 归档数据' }}</span>
    </div>

    <template v-if="isPluginAvailable !== false && hasIpqaData">
      <!-- 2. Node Grid -->
      <IpqaNodeGrid v-if="displayOverview && displayOverview.nodes.length > 0" :nodes="displayOverview.nodes" />

      <!-- 3. Risk & Media Matrices -->
      <div
        v-if="displayOverview && (appStore.ipqaShowRiskMatrix || appStore.ipqaShowMediaMatrix)"
        class="grid grid-cols-1 lg:grid-cols-2 gap-4"
      >
        <IpqaRiskMatrix v-if="appStore.ipqaShowRiskMatrix" :nodes="displayOverview.nodes" />
        <IpqaMediaMatrix v-if="appStore.ipqaShowMediaMatrix" :nodes="displayOverview.nodes" />
      </div>

      <!-- 4. Recent Changes Timeline -->
      <RecentIpqaChanges v-if="appStore.ipqaShowChanges" :changes="displayRecentChanges" />
    </template>
  </section>
</template>
