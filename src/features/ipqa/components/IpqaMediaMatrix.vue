<script setup lang="ts">
import type { IpqaNodeOverview } from '../types'
import { Icon } from '@iconify/vue'
import { computed, ref } from 'vue'
import { findProtocolOverviewService } from '../overviewSelectors'
import { aiServices, mediaServices, webServices } from '../serviceCatalog'

interface MatrixService {
  keys: string[]
  label: string
  isAi?: boolean
}

defineProps<{
  nodes: IpqaNodeOverview[]
}>()

const selectedIpVersion = ref<'v4' | 'v6'>('v4')
const selectedGroup = ref<'media' | 'ai_web' | 'all'>('all')

const aiWebServices = [...aiServices, ...webServices]

const services = computed<MatrixService[]>(() => {
  if (selectedGroup.value === 'media')
    return mediaServices
  if (selectedGroup.value === 'ai_web')
    return aiWebServices
  return [...mediaServices, ...aiWebServices]
})

function getMediaUnlock(node: IpqaNodeOverview, serviceKeys: string[], isAi: boolean, ipVer: 'v4' | 'v6') {
  return findProtocolOverviewService(node, ipVer, serviceKeys, isAi ? 'ai' : 'media')
}
</script>

<template>
  <div class="p-4 rounded-md soft-card bg-background/80 flex flex-col h-full">
    <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
      <div class="flex items-center gap-2">
        <Icon icon="lucide:tv" class="w-4 h-4 text-neutral-500" />
        <h4 class="font-semibold text-xs text-neutral-800 dark:text-neutral-200">
          流媒体与 AI 解锁能力矩阵
        </h4>
      </div>

      <div class="flex items-center gap-2 flex-wrap">
        <!-- Service group toggle -->
        <div class="flex items-center rounded-md bg-neutral-500/10 p-0.5" role="group">
          <button
            type="button"
            class="rounded px-2 py-0.5 text-xs font-medium transition-colors"
            :class="selectedGroup === 'media' ? 'bg-background text-neutral-800 dark:text-neutral-200 shadow-xs font-semibold' : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'"
            @click="selectedGroup = 'media'"
          >
            流媒体
          </button>
          <button
            type="button"
            class="rounded px-2 py-0.5 text-xs font-medium transition-colors"
            :class="selectedGroup === 'ai_web' ? 'bg-background text-neutral-800 dark:text-neutral-200 shadow-xs font-semibold' : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'"
            @click="selectedGroup = 'ai_web'"
          >
            AI &amp; Web
          </button>
          <button
            type="button"
            class="rounded px-2 py-0.5 text-xs font-medium transition-colors"
            :class="selectedGroup === 'all' ? 'bg-background text-neutral-800 dark:text-neutral-200 shadow-xs font-semibold' : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'"
            @click="selectedGroup = 'all'"
          >
            全部
          </button>
        </div>

        <!-- v4 / v6 toggle -->
        <div class="flex items-center rounded-md bg-neutral-500/10 p-0.5" role="group">
          <button
            type="button"
            class="rounded px-2 py-0.5 text-xs font-medium transition-colors"
            :class="selectedIpVersion === 'v4' ? 'bg-background text-neutral-800 dark:text-neutral-200 shadow-xs font-semibold' : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'"
            @click="selectedIpVersion = 'v4'"
          >
            IPv4
          </button>
          <button
            type="button"
            class="rounded px-2 py-0.5 text-xs font-medium transition-colors"
            :class="selectedIpVersion === 'v6' ? 'bg-background text-neutral-800 dark:text-neutral-200 shadow-xs font-semibold' : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'"
            @click="selectedIpVersion = 'v6'"
          >
            IPv6
          </button>
        </div>
      </div>
    </div>

    <div class="flex flex-wrap gap-x-3 gap-y-1 mb-2 text-[11px] text-muted-foreground">
      <span class="inline-flex items-center gap-1"><Icon icon="lucide:check" class="size-3 text-success" /> 已解锁</span>
      <span class="inline-flex items-center gap-1"><Icon icon="lucide:zap" class="size-3 text-success" /> DNS</span>
      <span class="inline-flex items-center gap-1"><Icon icon="lucide:circle-minus" class="size-3 text-warning" /> 受限</span>
      <span class="inline-flex items-center gap-1"><Icon icon="lucide:x" class="size-3 text-destructive" /> 未解锁</span>
      <span class="inline-flex items-center gap-1">— 未检测 / 无 IPv6</span>
    </div>

    <div class="overflow-x-auto flex-1">
      <table class="w-full text-xs text-left">
        <thead>
          <tr class="border-b border-neutral-500/10 text-muted-foreground">
            <th class="py-2 pr-3 font-medium">
              节点
            </th>
            <th v-for="s in services" :key="s.label" class="py-2 px-2 font-medium whitespace-nowrap">
              {{ s.label }}
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-neutral-500/[0.06]">
          <tr v-for="node in nodes" :key="node.uuid" class="hover:bg-neutral-500/[0.03] transition-colors">
            <td class="py-2.5 pr-3 font-medium text-neutral-800 dark:text-neutral-200 max-w-[120px] truncate">
              {{ node.name }}
            </td>
            <td v-for="s in services" :key="s.label" class="py-2.5 px-2 whitespace-nowrap">
              <span
                v-if="getMediaUnlock(node, s.keys, Boolean(s.isAi), selectedIpVersion).available"
                class="inline-flex items-center gap-1 font-medium"
                :class="getMediaUnlock(node, s.keys, Boolean(s.isAi), selectedIpVersion).textClass"
                :title="getMediaUnlock(node, s.keys, Boolean(s.isAi), selectedIpVersion).label"
                :aria-label="`${s.label}：${getMediaUnlock(node, s.keys, Boolean(s.isAi), selectedIpVersion).label}`"
              >
                <Icon :icon="getMediaUnlock(node, s.keys, Boolean(s.isAi), selectedIpVersion).icon" class="w-3.5 h-3.5" />
                <span v-if="getMediaUnlock(node, s.keys, Boolean(s.isAi), selectedIpVersion).region && getMediaUnlock(node, s.keys, Boolean(s.isAi), selectedIpVersion).unlocked" class="font-mono text-[10px] text-muted-foreground">
                  {{ getMediaUnlock(node, s.keys, Boolean(s.isAi), selectedIpVersion).region }}
                </span>
              </span>
              <span v-else class="text-neutral-300 dark:text-neutral-600">—</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
