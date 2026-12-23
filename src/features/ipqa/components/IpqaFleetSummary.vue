<script setup lang="ts">
import type { IpqaFleetOverview } from '../types'

defineProps<{
  overview: IpqaFleetOverview
}>()
</script>

<template>
  <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
    <div class="p-3 rounded-md soft-card bg-background/80 hover:bg-background transition-colors">
      <div class="text-xs text-muted-foreground mb-1">
        IPQA 监测节点
      </div>
      <div class="text-xl font-bold tabular-nums text-neutral-800 dark:text-neutral-100">
        {{ overview.ipqa_nodes }} <span class="text-xs font-normal text-muted-foreground">/ {{ overview.total_nodes }} 台</span>
      </div>
      <div class="text-[11px] text-muted-foreground mt-0.5">
        已纳入质量监测
      </div>
    </div>

    <div class="p-3 rounded-md soft-card bg-background/80 hover:bg-background transition-colors">
      <div class="text-xs text-muted-foreground mb-1">
        中高风险节点
      </div>
      <div class="text-xl font-bold tabular-nums" :class="overview.nodes_with_risk > 0 ? 'text-destructive' : 'text-neutral-800 dark:text-neutral-100'">
        {{ overview.nodes_with_risk }} <span class="text-xs font-normal text-muted-foreground">台</span>
      </div>
      <div class="text-[11px] text-muted-foreground mt-0.5">
        评级达到中风险及以上
      </div>
    </div>

    <div class="p-3 rounded-md soft-card bg-background/80 hover:bg-background transition-colors">
      <div class="text-xs text-muted-foreground mb-1">
        今日属性变化
      </div>
      <div class="text-xl font-bold tabular-nums text-neutral-800 dark:text-neutral-100">
        {{ overview.nodes_with_changes_today }} <span class="text-xs font-normal text-muted-foreground">台</span>
      </div>
      <div class="text-[11px] text-muted-foreground mt-0.5">
        检出属性或评级变更
      </div>
    </div>

    <div class="p-3 rounded-md soft-card bg-background/80 hover:bg-background transition-colors">
      <div class="text-xs text-muted-foreground mb-1">
        最新存档日期
      </div>
      <div class="text-base font-bold tabular-nums text-neutral-800 dark:text-neutral-100 mt-1 truncate">
        {{ overview.latest_archive_date || '--' }}
      </div>
      <div class="text-[11px] text-muted-foreground mt-0.5">
        每日自动归档检测
      </div>
    </div>
  </div>
</template>
