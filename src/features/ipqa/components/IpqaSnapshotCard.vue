<script setup lang="ts">
import type { IpqaMediaPresentation, IpqaMediaState } from '../mediaStatus'
import type { IpqaDailyPairedReport, IpqaNormalizedReport } from '../types'
import { Icon } from '@iconify/vue'
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { CardX } from '@/components/ui/card-x'
import { getRiskColor, getRiskLabel } from '../formatters'
import { resolveMediaRegion, resolveMediaStatus } from '../mediaStatus'
import { fetchNodeLatest } from '../services/api'

const props = defineProps<{
  uuid: string
}>()

const loading = ref(false)
const latestReport = ref<IpqaDailyPairedReport | null>(null)
const errorMessage = ref('')
let loadGeneration = 0

async function loadSnapshot() {
  const targetUuid = props.uuid
  if (!targetUuid)
    return
  const generation = ++loadGeneration
  loading.value = true
  errorMessage.value = ''
  try {
    const report = await fetchNodeLatest(targetUuid)
    if (generation === loadGeneration) {
      latestReport.value = report
    }
  }
  catch (error) {
    if (generation === loadGeneration) {
      errorMessage.value = error instanceof Error ? error.message : 'IPQA 数据更新失败'
    }
  }
  finally {
    if (generation === loadGeneration) {
      loading.value = false
    }
  }
}

onMounted(() => {
  void loadSnapshot()
})

watch(() => props.uuid, () => {
  latestReport.value = null
  void loadSnapshot()
})

const mediaServices = [
  { name: 'YouTube', keys: ['YouTube', 'Youtube', 'youtube'] },
  { name: 'Netflix', keys: ['Netflix', 'netflix'] },
  { name: 'Disney+', keys: ['DisneyPlus', 'disney+', 'Disney+'] },
  { name: 'TikTok', keys: ['TikTok', 'tiktok'] },
  { name: 'Reddit', keys: ['Reddit', 'reddit'] },
]

interface MediaChip {
  name: string
  region?: string
  state: IpqaMediaState
  icon: string
  label: string
}

function getMediaItem(media: IpqaNormalizedReport['media'] | undefined, ...names: string[]): IpqaMediaPresentation & { region?: string } | null {
  if (!media)
    return null
  for (const n of names) {
    const lower = n.toLowerCase()
    for (const [k, v] of Object.entries(media)) {
      if (k.toLowerCase() === lower || k.toLowerCase().includes(lower)) {
        return {
          ...resolveMediaStatus(v),
          region: resolveMediaRegion(v, k),
        }
      }
    }
  }
  return null
}

function buildMediaChips(media: IpqaNormalizedReport['media'] | undefined): MediaChip[] {
  const chips: MediaChip[] = []
  for (const s of mediaServices) {
    const item = getMediaItem(media, ...s.keys)
    if (item) {
      chips.push({
        name: s.name,
        region: item.region,
        state: item.state,
        icon: item.icon,
        label: item.label,
      })
    }
  }
  return chips
}

const mediaRows = computed(() => ({
  v4: buildMediaChips(latestReport.value?.v4?.media),
  v6: buildMediaChips(latestReport.value?.v6?.media),
}))

interface AiChip {
  name: string
  v4: MediaChip | null
  v6: MediaChip | null
}

const AI_SERVICES = [
  { name: 'ChatGPT', keys: ['ChatGPT', 'chatgpt', 'OpenAI'], summaryKeys: ['ChatGPT'] },
  { name: 'Claude', keys: ['Claude', 'claude', 'Anthropic'], summaryKeys: ['Claude'] },
  { name: 'Gemini', keys: ['Gemini', 'gemini', 'Bard', 'bard'], summaryKeys: ['Gemini', 'Bard'] },
]

const aiChips = computed<AiChip[]>(() => {
  const report = latestReport.value
  if (!report)
    return []
  return AI_SERVICES.map((svc) => {
    let v4 = buildSingleChip(svc.keys, report.v4?.media)
    let v6 = buildSingleChip(svc.keys, report.v6?.media)
    if (!v4) {
      for (const k of svc.summaryKeys) {
        const s = report.summary.aiSummary?.[k] as ({ region?: string } & Parameters<typeof resolveMediaStatus>[0]) | undefined
        if (s) {
          const item = resolveMediaStatus(s)
          v4 = { name: svc.name, region: s.region, state: item.state, icon: item.icon, label: item.label }
          break
        }
      }
    }
    if (!report.v6) {
      v6 = null
    }
    return { name: svc.name, v4, v6 }
  })
})

function buildSingleChip(keys: string[], media: IpqaNormalizedReport['media'] | undefined): MediaChip | null {
  const item = getMediaItem(media, ...keys)
  if (!item)
    return null
  return {
    name: '',
    region: item.region,
    state: item.state,
    icon: item.icon,
    label: item.label,
  }
}

const riskStyle = computed(() => getRiskColor(latestReport.value?.summary.highestRiskCategory ?? 'Unknown'))

// 语义色 token：与主题 success / warning / destructive 保持一致
const stateIconClasses: Record<IpqaMediaState, string> = {
  unlocked: 'text-success',
  dns: 'text-success',
  limited: 'text-warning',
  blocked: 'text-destructive',
  unknown: 'text-muted-foreground',
}

function stateIconClass(state: IpqaMediaState): string {
  return stateIconClasses[state] ?? stateIconClasses.unknown
}
</script>

<template>
  <CardX
    size="small"
    class="group soft-card transition-colors rounded-md bg-background/80 hover:bg-background"
  >
    <template #header>
      <div class="flex items-center gap-1.5">
        <RouterLink
          :to="{ path: `/ip-quality/${uuid}`, query: { from: 'instance' } }"
          class="font-medium hover:text-neutral-600 dark:hover:text-neutral-400 transition-colors inline-flex items-center gap-1.5 group/title cursor-pointer"
          title="点击查看该节点的 IP 质量详情与历史档案"
        >
          <span>IP 质量概况 (IPQA)</span>
          <Icon icon="lucide:arrow-up-right" class="w-3.5 h-3.5 opacity-60 group-hover/title:opacity-100 transition-opacity" />
        </RouterLink>
      </div>
    </template>

    <div v-if="errorMessage" class="mb-2 text-xs text-amber-700 dark:text-amber-300" role="status">
      {{ errorMessage }}{{ latestReport ? '，当前显示上次可用数据。' : '。' }}
      <button class="ml-2 underline" :disabled="loading" @click="loadSnapshot">
        重试
      </button>
    </div>

    <div v-if="loading && !latestReport" class="py-4 text-center text-xs text-muted-foreground">
      <Icon icon="lucide:loader-2" class="w-4 h-4 animate-spin mx-auto mb-1 text-neutral-500" />
      <span>加载 IPQA 快照...</span>
    </div>

    <div v-else-if="!latestReport && !errorMessage" class="py-3 px-2 flex items-center justify-between text-xs text-muted-foreground">
      <div class="flex items-center gap-2">
        <Icon icon="lucide:shield" class="w-4 h-4 opacity-50" />
        <span>该节点暂无 IPQA 归档记录</span>
      </div>
      <RouterLink
        :to="{ path: `/ip-quality/${uuid}`, query: { from: 'instance' } }"
        class="text-xs text-neutral-600 dark:text-neutral-400 hover:underline"
      >
        前往档案页 →
      </RouterLink>
    </div>

    <div
      v-else-if="latestReport"
      class="space-y-3"
    >
      <!-- 摘要行：综合风控 -->
      <div class="flex flex-wrap items-center gap-x-6 gap-y-2.5">
        <div class="inline-flex items-center gap-2">
          <span class="text-xs text-muted-foreground">综合风控</span>
          <span
            class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium"
            :class="[riskStyle.bg, riskStyle.text]"
            :title="latestReport.summary.highestRiskSource ? `风险来源：${latestReport.summary.highestRiskSource}` : undefined"
          >
            <span class="size-1.5 rounded-full" :class="riskStyle.dot" />
            {{ getRiskLabel(latestReport.summary.highestRiskCategory) }}
          </span>
        </div>
      </div>

      <!-- AI 解锁：ChatGPT / Claude / Gemini，双栈状态一目了然 -->
      <div class="rounded-lg bg-neutral-500/[0.04] p-2.5 space-y-2">
        <div class="flex items-center justify-between text-xs text-muted-foreground">
          <span>AI 解锁</span>
          <span class="text-[11px] opacity-75">v4 / v6 分别标注</span>
        </div>
        <div class="flex flex-wrap gap-2">
          <div
            v-for="chip in aiChips" :key="chip.name"
            class="inline-flex items-center gap-2 rounded-md bg-background/90 px-2.5 py-1.5 text-xs font-medium text-neutral-800 dark:text-neutral-200 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
          >
            <span>{{ chip.name }}</span>
            <template v-if="chip.v4 || chip.v6">
              <span
                class="inline-flex items-center gap-1"
                :title="`IPv4：${chip.v4 ? chip.v4.label : '未检测'}${chip.v4?.region ? ` (${chip.v4.region})` : ''}`"
              >
                <span class="font-mono text-[10px] text-muted-foreground">v4</span>
                <Icon v-if="chip.v4" :icon="chip.v4.icon" class="size-3" :class="stateIconClass(chip.v4.state)" />
                <span v-else class="text-muted-foreground/50 text-[11px]">-</span>
              </span>
              <span
                class="inline-flex items-center gap-1"
                :title="`IPv6：${chip.v6 ? chip.v6.label : '未检测/无v6'}${chip.v6?.region ? ` (${chip.v6.region})` : ''}`"
              >
                <span class="font-mono text-[10px] text-muted-foreground">v6</span>
                <Icon v-if="chip.v6" :icon="chip.v6.icon" class="size-3" :class="stateIconClass(chip.v6.state)" />
                <span v-else class="text-muted-foreground/50 text-[11px]">-</span>
              </span>
            </template>
            <span v-else class="text-[11px] font-normal text-muted-foreground">未检测</span>
          </div>
        </div>
      </div>

      <!-- 流媒体：左侧固定 v4/v6 标签列 + 右侧平台胶囊，换行不错位 -->
      <div class="rounded-lg bg-neutral-500/[0.04] p-2.5 space-y-2">
        <div class="flex items-center justify-between text-xs text-muted-foreground">
          <span>流媒体解锁</span>
          <span class="text-[11px] opacity-75">悬停查看状态详情</span>
        </div>

        <div
          v-if="mediaRows.v4.length || mediaRows.v6.length"
          class="grid grid-cols-[2.25rem_minmax(0,1fr)] items-start gap-x-2.5 gap-y-2"
        >
          <template v-if="mediaRows.v4.length">
            <span class="inline-flex h-6 items-center justify-center rounded-md bg-neutral-500/10 px-1 font-mono text-[11px] font-semibold text-neutral-600 dark:text-neutral-300">
              v4
            </span>
            <div class="flex flex-wrap gap-1.5">
              <span
                v-for="chip in mediaRows.v4" :key="`v4-${chip.name}`"
                class="inline-flex items-center gap-1 rounded-md bg-background/90 px-2 py-1 text-xs font-medium text-neutral-800 dark:text-neutral-200 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
                :title="`${chip.name}：${chip.label}${chip.region ? ` (${chip.region})` : ''}`"
              >
                <Icon :icon="chip.icon" class="size-3 shrink-0" :class="stateIconClass(chip.state)" />
                <span>{{ chip.name }}</span>
                <span v-if="chip.region" class="font-mono text-[10px] leading-none text-muted-foreground">{{ chip.region }}</span>
              </span>
            </div>
          </template>

          <template v-if="mediaRows.v6.length">
            <span class="inline-flex h-6 items-center justify-center rounded-md bg-neutral-500/10 px-1 font-mono text-[11px] font-semibold text-neutral-600 dark:text-neutral-300">
              v6
            </span>
            <div class="flex flex-wrap gap-1.5">
              <span
                v-for="chip in mediaRows.v6" :key="`v6-${chip.name}`"
                class="inline-flex items-center gap-1 rounded-md bg-background/90 px-2 py-1 text-xs font-medium text-neutral-800 dark:text-neutral-200 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
                :title="`${chip.name}：${chip.label}${chip.region ? ` (${chip.region})` : ''}`"
              >
                <Icon :icon="chip.icon" class="size-3 shrink-0" :class="stateIconClass(chip.state)" />
                <span>{{ chip.name }}</span>
                <span v-if="chip.region" class="font-mono text-[10px] leading-none text-muted-foreground">{{ chip.region }}</span>
              </span>
            </div>
          </template>
        </div>
        <div v-else class="text-xs text-muted-foreground py-1">
          --
        </div>
      </div>
    </div>
  </CardX>
</template>
