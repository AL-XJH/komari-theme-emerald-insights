<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useNodesStore } from '@/stores/nodes'
import { refreshAllNodes } from '@/utils/init'
import Availability30dCard from '../availability/Availability30dCard.vue'
import IpqaOverviewSection from '../components/IpqaOverviewSection.vue'
import TrafficTrendCard from '../traffic/TrafficTrendCard.vue'

defineOptions({ name: 'ResourceInsightsPage' })

const nodesStore = useNodesStore()

const trafficCardRef = ref<InstanceType<typeof TrafficTrendCard> | null>(null)
const availabilityCardRef = ref<InstanceType<typeof Availability30dCard> | null>(null)
const ipqaSectionRef = ref<InstanceType<typeof IpqaOverviewSection> | null>(null)
const refreshing = ref(false)

async function handleRefreshAll() {
  if (refreshing.value)
    return
  refreshing.value = true
  try {
    await Promise.allSettled([
      refreshAllNodes(),
      trafficCardRef.value?.refresh(),
      availabilityCardRef.value?.refresh(),
      ipqaSectionRef.value?.refresh(),
    ])
  }
  finally {
    refreshing.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-[1280px] px-4 py-6 overflow-x-hidden space-y-4">
    <!-- Hero Header -->
    <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div class="mb-2 flex items-center gap-2">
          <RouterLink
            :to="{ name: 'home' }"
            class="inline-flex items-center gap-1 text-xs text-neutral-600 dark:text-neutral-400 transition-colors hover:text-neutral-800 dark:hover:text-neutral-200"
          >
            <Icon icon="lucide:arrow-left" class="size-3.5" />
            返回首页
          </RouterLink>
        </div>
        <h1 class="text-2xl font-bold tracking-tight text-neutral-800 dark:text-neutral-100 sm:text-3xl">
          资源概览
        </h1>
        <p class="mt-1 text-xs text-neutral-600 dark:text-neutral-400 sm:text-sm">
          每日流量趋势、30 天 VPS 在线率与 IP 质量检测。
        </p>
      </div>

      <!-- Unified Page Refresh Button -->
      <div class="flex items-center gap-2 self-start sm:self-end">
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-md soft-card bg-background/80 hover:bg-background px-3.5 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-300 transition-colors disabled:opacity-50 cursor-pointer border-none"
          :disabled="refreshing"
          title="刷新全部概览数据"
          @click="handleRefreshAll"
        >
          <Icon
            icon="lucide:refresh-cw"
            class="size-3.5 text-neutral-600 dark:text-neutral-400"
            :class="refreshing ? 'animate-spin' : ''"
          />
          <span>{{ refreshing ? '正在刷新...' : '刷新概览' }}</span>
        </button>
      </div>
    </div>

    <!-- Top Grid: Traffic Trends (left) + 30-day Uptime (right) -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div class="lg:col-span-7">
        <TrafficTrendCard ref="trafficCardRef" :nodes="nodesStore.nodes" :loading="refreshing" />
      </div>
      <div class="lg:col-span-5">
        <Availability30dCard ref="availabilityCardRef" :nodes="nodesStore.nodes" :loading="refreshing" />
      </div>
    </div>

    <!-- IP Quality Section -->
    <IpqaOverviewSection ref="ipqaSectionRef" :nodes="nodesStore.nodes" :loading="refreshing" />
  </div>
</template>
