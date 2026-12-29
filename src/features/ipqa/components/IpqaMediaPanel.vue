<script setup lang="ts">
import type { IpqaMediaState } from '../mediaStatus'
import type { IpqaNormalizedReport } from '../types'
import { Icon } from '@iconify/vue'
import { resolveMediaRegion, resolveMediaStatus } from '../mediaStatus'

defineProps<{
  report: IpqaNormalizedReport
}>()

const stateColorClass: Record<IpqaMediaState, string> = {
  unlocked: 'text-success',
  dns: 'text-success',
  limited: 'text-warning',
  blocked: 'text-destructive',
  unsupported: 'text-muted-foreground',
  unknown: 'text-muted-foreground',
}

function iconClass(state: IpqaMediaState): string {
  return stateColorClass[state] || stateColorClass.unknown
}
</script>

<template>
  <div class="p-4 rounded-md soft-card bg-background/80 space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <Icon icon="lucide:tv-2" class="w-4 h-4 text-muted-foreground" />
        <h3 class="text-sm font-semibold text-neutral-800 dark:text-neutral-200">
          流媒体与 AI 平台解锁状态
        </h3>
      </div>
      <span class="text-xs text-muted-foreground">共 {{ Object.keys(report.media).length }} 个平台</span>
    </div>

    <div v-if="Object.keys(report.media).length === 0" class="text-xs text-muted-foreground py-4 text-center">
      暂无流媒体解锁测试数据
    </div>

    <div v-else class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5 text-xs">
      <div
        v-for="(serviceData, serviceName) in report.media"
        :key="serviceName"
        class="p-3 rounded-md bg-neutral-500/[0.04] flex flex-col justify-between gap-2.5"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="font-medium text-neutral-800 dark:text-neutral-200 truncate" :title="String(serviceName)">
            {{ serviceName }}
          </span>
          <span
            v-if="resolveMediaRegion(serviceData, String(serviceName))"
            class="shrink-0 rounded bg-neutral-500/10 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
          >
            {{ resolveMediaRegion(serviceData, String(serviceName)) }}
          </span>
        </div>

        <div
          class="inline-flex items-center gap-1.5 text-xs font-medium"
          :class="iconClass(resolveMediaStatus(serviceData).state)"
          :title="serviceData.status"
        >
          <Icon :icon="resolveMediaStatus(serviceData).icon" class="size-3.5 shrink-0" />
          <span class="text-neutral-700 dark:text-neutral-200">{{ resolveMediaStatus(serviceData).label }}</span>
        </div>
      </div>
    </div>
  </div>
</template>
