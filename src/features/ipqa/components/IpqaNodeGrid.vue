<script setup lang="ts">
import type { IpqaNodeOverview } from '../types'
import { Icon } from '@iconify/vue'
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { getRiskColor, getRiskLabel } from '../formatters'
import { findProtocolOverviewService } from '../overviewSelectors'

defineProps<{
  nodes: IpqaNodeOverview[]
}>()

// Card active IP version state: node.uuid -> 'v4' | 'v6'
const cardIpVersion = ref<Record<string, 'v4' | 'v6'>>({})

function getActiveVersion(node: IpqaNodeOverview): 'v4' | 'v6' {
  if (cardIpVersion.value[node.uuid]) {
    return cardIpVersion.value[node.uuid]!
  }
  // Default to v4 if available, otherwise v6
  return node.has_ipv4 ? 'v4' : (node.has_ipv6 ? 'v6' : 'v4')
}

function setCardVersion(node: IpqaNodeOverview, version: 'v4' | 'v6') {
  if (version === 'v4' && !node.has_ipv4)
    return
  if (version === 'v6' && !node.has_ipv6)
    return
  cardIpVersion.value[node.uuid] = version
}

function getStatusBadge(status: string): { label: string, color: string } {
  switch (status) {
    case 'ok':
    case 'fresh':
      return { label: '运行正常', color: 'bg-neutral-50 text-neutral-700 dark:bg-neutral-950/40 dark:text-neutral-300' }
    case 'pending_today':
      return { label: '等待生成', color: 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300' }
    case 'not_installed':
      return { label: '未安装', color: 'bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400' }
    case 'no_archive':
      return { label: '暂无归档', color: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300' }
    case 'stale':
      return { label: '归档过期', color: 'bg-orange-50 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300' }
    case 'sync_error':
    case 'collection_error':
      return { label: '采集异常', color: 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300' }
    default:
      return { label: '未知', color: 'bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400' }
  }
}

function stateIconColor(state?: string): string {
  switch (state) {
    case 'unlocked':
    case 'dns':
      return 'text-success'
    case 'limited':
      return 'text-warning'
    case 'blocked':
      return 'text-destructive'
    default:
      return 'text-muted-foreground'
  }
}

function getActiveDate(node: IpqaNodeOverview): string {
  const ver = getActiveVersion(node)
  if (ver === 'v4' && node.v4?.date)
    return node.v4.date
  if (ver === 'v6' && node.v6?.date)
    return node.v6.date
  return node.latest_date || '无'
}

function getActiveRisk(node: IpqaNodeOverview): { category: any, source: string } {
  const ver = getActiveVersion(node)
  if (ver === 'v4' && node.v4?.risk)
    return node.v4.risk
  if (ver === 'v6' && node.v6?.risk)
    return node.v6.risk
  return node.highest_risk
}

function findMedia(node: IpqaNodeOverview, ...names: string[]) {
  const result = findProtocolOverviewService(node, getActiveVersion(node), names, 'media')
  return result.available ? result : null
}

function findAi(node: IpqaNodeOverview, ...names: string[]) {
  const result = findProtocolOverviewService(node, getActiveVersion(node), names, 'ai')
  return result.available ? result : null
}
</script>

<template>
  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
    <div
      v-for="node in nodes"
      :key="node.uuid"
      class="p-3.5 rounded-md soft-card bg-background/80 hover:bg-background flex flex-col justify-between transition-colors"
    >
      <!-- Top: Node Name & Status -->
      <div>
        <!-- Header: Name & Status -->
        <div class="flex items-center justify-between mb-2">
          <h4 class="min-w-0 font-semibold text-sm text-neutral-800 dark:text-neutral-100 truncate" :title="node.name">
            {{ node.name }}
          </h4>
          <span
            class="shrink-0 text-xs px-2 py-0.5 rounded-full font-medium"
            :class="getStatusBadge(node.status).color"
          >
            {{ getStatusBadge(node.status).label }}
          </span>
        </div>

        <p v-if="node.freshness?.lastSyncSuccessAt" class="mb-3 text-xs text-neutral-600 dark:text-neutral-400">
          同步成功：{{ new Date(node.freshness.lastSyncSuccessAt).toLocaleString('zh-CN') }}
        </p>
        <p v-if="node.freshness?.reason" class="mb-3 text-xs" :class="node.status === 'ok' ? 'text-neutral-600 dark:text-neutral-400' : 'text-amber-700 dark:text-amber-300'">
          {{ node.freshness.reason }}
        </p>

        <!-- Meta row: Date & IP version toggle buttons -->
        <div class="flex items-center justify-between text-xs text-neutral-600 dark:text-neutral-400 mb-3">
          <span>存档: {{ getActiveDate(node) }}</span>
          <div class="flex items-center gap-0.5 rounded-md bg-neutral-500/10 p-0.5">
            <button
              type="button"
              class="text-xs px-2 py-0.5 rounded font-mono font-medium transition-all"
              :class="[
                getActiveVersion(node) === 'v4'
                  ? 'bg-background text-neutral-800 dark:text-neutral-200 shadow-[0_1px_3px_rgba(0,0,0,0.12)] dark:shadow-[0_1px_4px_rgba(255,255,255,0.12)] font-semibold'
                  : node.has_ipv4
                    ? 'text-muted-foreground hover:text-neutral-800 dark:hover:text-neutral-200 cursor-pointer'
                    : 'bg-neutral-100 text-neutral-400 dark:bg-neutral-800 opacity-40 cursor-not-allowed',
              ]"
              :disabled="!node.has_ipv4"
              :title="node.has_ipv4 ? '切换到 IPv4 存档' : '该节点无 IPv4 存档'"
              @click="setCardVersion(node, 'v4')"
            >
              v4
            </button>
            <button
              type="button"
              class="text-xs px-2 py-0.5 rounded font-mono font-medium transition-all"
              :class="[
                getActiveVersion(node) === 'v6'
                  ? 'bg-background text-neutral-800 dark:text-neutral-200 shadow-[0_1px_3px_rgba(0,0,0,0.12)] dark:shadow-[0_1px_4px_rgba(255,255,255,0.12)] font-semibold'
                  : node.has_ipv6
                    ? 'text-muted-foreground hover:text-neutral-800 dark:hover:text-neutral-200 cursor-pointer'
                    : 'bg-neutral-100 text-neutral-400 dark:bg-neutral-800 opacity-40 cursor-not-allowed',
              ]"
              :disabled="!node.has_ipv6"
              :title="node.has_ipv6 ? '切换到 IPv6 存档' : '该节点无 IPv6 存档'"
              @click="setCardVersion(node, 'v6')"
            >
              v6
            </button>
          </div>
        </div>

        <!-- Risk Category Badge -->
        <div class="mb-3 flex items-center justify-between">
          <span class="text-xs text-neutral-600 dark:text-neutral-400">风控评级</span>
          <div
            class="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full"
            :class="[
              getRiskColor(getActiveRisk(node).category).bg,
              getRiskColor(getActiveRisk(node).category).text,

            ]"
          >
            <span class="w-1.5 h-1.5 rounded-full" :class="getRiskColor(getActiveRisk(node).category).dot" />
            <span>{{ getRiskLabel(getActiveRisk(node).category) }}</span>
            <span v-if="getActiveRisk(node).source !== 'None'" class="text-xs opacity-70">
              ({{ getActiveRisk(node).source }})
            </span>
          </div>
        </div>

        <!-- Media & AI Highlights -->
        <div class="space-y-1.5 mb-3 text-xs">
          <div class="flex items-center justify-between">
            <span class="text-muted-foreground">流媒体</span>
            <div class="flex items-center gap-1.5 flex-wrap justify-end">
              <template
                v-for="m in [
                  { name: 'YouTube', keys: ['YouTube', 'Youtube'] },
                  { name: 'TikTok', keys: ['TikTok', 'tiktok'] },
                  { name: 'Netflix', keys: ['Netflix', 'netflix'] },
                  { name: 'Reddit', keys: ['Reddit', 'reddit'] },
                ]" :key="m.name"
              >
                <span
                  v-if="findMedia(node, ...m.keys)"
                  class="text-xs px-1.5 py-0.5 rounded-md font-medium inline-flex items-center gap-1 bg-neutral-500/[0.06] text-neutral-700 dark:text-neutral-200"
                  :title="`${m.name}：${findMedia(node, ...m.keys)?.label}${findMedia(node, ...m.keys)?.region ? ` (${findMedia(node, ...m.keys)?.region})` : ''}`"
                >
                  <Icon :icon="findMedia(node, ...m.keys)!.icon" class="size-3 shrink-0" :class="stateIconColor(findMedia(node, ...m.keys)!.state)" />
                  {{ m.name }}
                </span>
              </template>
            </div>
          </div>
          <div class="flex items-center justify-between gap-2">
            <span class="text-muted-foreground shrink-0">AI 解锁</span>
            <div class="flex items-center gap-1.5 flex-wrap justify-end">
              <template
                v-for="ai in [
                  { label: 'GPT', keys: ['ChatGPT', 'chatgpt', 'OpenAI'] },
                  { label: 'Claude', keys: ['Claude', 'claude'] },
                  { label: 'Gemini', keys: ['Gemini', 'gemini'] },
                ]" :key="ai.label"
              >
                <span
                  v-if="findAi(node, ...ai.keys)"
                  class="text-xs px-1.5 py-0.5 rounded-md font-medium inline-flex items-center gap-1 bg-neutral-500/[0.06] text-neutral-700 dark:text-neutral-200"
                  :title="`${ai.label}：${findAi(node, ...ai.keys)?.label}`"
                >
                  <Icon :icon="findAi(node, ...ai.keys)!.icon" class="size-3 shrink-0" :class="stateIconColor(findAi(node, ...ai.keys)!.state)" />
                  {{ ai.label }}
                </span>
                <span v-else class="text-xs px-1.5 py-0.5 rounded-md bg-neutral-500/[0.03] text-muted-foreground/60">{{ ai.label }}</span>
              </template>
            </div>
          </div>
        </div>
      </div>

      <!-- Footer: Changes & Link -->
      <div class="pt-2 border-t border-neutral-500/10 flex items-center justify-between text-xs">
        <span class="text-xs text-neutral-600 dark:text-neutral-400">
          今日变动: {{ node.changes_today }} 项
        </span>
        <RouterLink
          :to="`/ip-quality/${node.uuid}`"
          class="inline-flex items-center gap-1 font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-300 transition-colors"
        >
          <span>查看详情</span>
          <Icon icon="lucide:arrow-right" class="w-3.5 h-3.5" />
        </RouterLink>
      </div>
    </div>
  </div>
</template>
