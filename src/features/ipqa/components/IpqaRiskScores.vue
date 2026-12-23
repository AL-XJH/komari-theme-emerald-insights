<script setup lang="ts">
import type { IpqaNormalizedReport } from '../types'
import { Icon } from '@iconify/vue'
import { evaluateProviderScore, getRiskColor } from '../formatters'

defineProps<{
  report: IpqaNormalizedReport
}>()
</script>

<template>
  <div class="space-y-4">
    <div class="p-4 rounded-md soft-card bg-background/80 hover:bg-background transition-colors">
      <div class="flex items-center gap-2 mb-3">
        <Icon icon="lucide:shield-alert" class="w-4 h-4 text-muted-foreground" />
        <h4 class="font-semibold text-xs text-neutral-800 dark:text-neutral-200">
          多引擎风控评分体系 (Risk Scores)
        </h4>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
        <div
          v-for="(scoreVal, engine) in report.scores"
          :key="engine"
          class="p-3 rounded-md flex flex-col justify-between"
          :class="[
            getRiskColor(evaluateProviderScore(String(engine), scoreVal, report.classifiedScores?.[String(engine)]).category).bg,
          ]"
        >
          <div class="text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1">
            {{ engine }}
          </div>
          <div>
            <div
              class="text-base font-bold text-neutral-800 dark:text-neutral-100 truncate"
              :class="{ 'font-mono text-sm text-neutral-600 dark:text-neutral-400': scoreVal === null || scoreVal === 'null' }"
            >
              {{ evaluateProviderScore(String(engine), scoreVal, report.classifiedScores?.[String(engine)]).text }}
            </div>
            <div
              class="text-xs font-medium mt-0.5"
              :class="getRiskColor(evaluateProviderScore(String(engine), scoreVal, report.classifiedScores?.[String(engine)]).category).text"
            >
              {{ evaluateProviderScore(String(engine), scoreVal, report.classifiedScores?.[String(engine)]).tagLabel }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
