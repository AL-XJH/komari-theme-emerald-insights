<script setup lang="ts">
import type { IpqaNormalizedReport } from '../types'
import { Icon } from '@iconify/vue'
import { computed } from 'vue'

const props = defineProps<{
  report: IpqaNormalizedReport
}>()

// CountryCode 是国家代码字符串，不属于布尔风险因子，已在基础信息展示
const NON_FACTOR_KEYS = new Set(['CountryCode', 'countrycode', 'Country'])

const factorKeys = computed(() => {
  const all = Object.keys(props.report.factors || {}).filter(k => !NON_FACTOR_KEYS.has(k))
  return all.filter((fk) => {
    const obj = props.report.factors[fk] || {}
    return Object.values(obj).some(v => typeof v === 'boolean')
  })
})

const allEngines = computed(() => {
  const set = new Set<string>()
  for (const fk of factorKeys.value) {
    const obj = props.report.factors[fk] || {}
    for (const [e, v] of Object.entries(obj)) {
      if (typeof v === 'boolean')
        set.add(e)
    }
  }
  return Array.from(set).sort()
})

function cellValue(fk: string, eng: string): boolean | null {
  const v = props.report.factors[fk]?.[eng]
  return typeof v === 'boolean' ? v : null
}

const hitCount = computed(() => {
  let n = 0
  for (const fk of factorKeys.value) {
    for (const eng of allEngines.value) {
      if (cellValue(fk, eng) === true)
        n++
    }
  }
  return n
})
</script>

<template>
  <div class="p-4 rounded-md soft-card bg-background/80 space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <Icon icon="lucide:sliders-horizontal" class="w-4 h-4 text-muted-foreground" />
        <h4 class="font-semibold text-xs text-neutral-800 dark:text-neutral-200">
          风险因子检测矩阵 (Risk Factors)
        </h4>
      </div>
      <div class="flex items-center gap-3 text-[11px] text-muted-foreground">
        <span class="inline-flex items-center gap-1"><span class="text-success font-bold">✓</span> 未检出</span>
        <span class="inline-flex items-center gap-1"><span class="text-destructive font-bold">✕</span> 检出</span>
        <span class="inline-flex items-center gap-1">— 该情报商不提供此项</span>
      </div>
    </div>

    <p class="text-[11px] text-muted-foreground/90 leading-relaxed">
      矩阵为「各情报商接口返回字段」的交叉结果：部分情报商免费接口只给评分、不提供 Robot / Abuser 等布尔标记，对应位置显示「—」属正常差异，不代表检测失败。共 {{ allEngines.length }} 家情报商、{{ factorKeys.length }} 项因子，检出 {{ hitCount }} 处。
    </p>

    <div v-if="factorKeys.length === 0" class="text-xs text-muted-foreground py-4 text-center">
      暂无风险因子检测数据
    </div>

    <div v-else class="overflow-x-auto">
      <table class="w-full text-xs text-left border-collapse">
        <thead>
          <tr class="border-b border-neutral-500/10 text-muted-foreground">
            <th class="py-2 pr-3 font-medium whitespace-nowrap">
              风险因子
            </th>
            <th v-for="eng in allEngines" :key="eng" class="py-2 px-2 font-medium text-center whitespace-nowrap">
              {{ eng }}
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-neutral-500/[0.06]">
          <tr v-for="fk in factorKeys" :key="fk" class="hover:bg-neutral-500/[0.03] transition-colors">
            <td class="py-2 pr-3 font-medium text-neutral-700 dark:text-neutral-200 whitespace-nowrap">
              {{ fk }}
            </td>
            <td v-for="eng in allEngines" :key="eng" class="py-2 px-2 text-center whitespace-nowrap">
              <span
                v-if="cellValue(fk, eng) === true"
                class="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium bg-destructive/10 text-destructive"
                title="该情报商标记存在此风险特征"
              >
                <Icon icon="lucide:x" class="size-3" />
                检出
              </span>
              <span
                v-else-if="cellValue(fk, eng) === false"
                class="inline-flex items-center gap-0.5 text-[11px] text-muted-foreground"
                title="未检出此风险特征"
              >
                <Icon icon="lucide:check" class="size-3.5 text-success" />
              </span>
              <span
                v-else
                class="text-neutral-300 dark:text-neutral-600"
                title="该情报商不提供此项布尔判定"
              >—</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
