<script setup lang="ts">
import type { IpqaNormalizedReport } from '../types'
import { Icon } from '@iconify/vue'
import { computed } from 'vue'

const props = defineProps<{
  report: IpqaNormalizedReport
}>()

const dnsbl = computed(() => {
  const mail = props.report.mail as Record<string, any>
  return mail?.DNSBlacklist || mail?.dnsblacklist || null
})

function toCount(val: unknown): number | null {
  if (val === null || val === undefined || val === '')
    return null
  const n = Number(val)
  return Number.isFinite(n) && n >= 0 ? n : null
}

const blacklistedCount = computed(() => toCount(dnsbl.value?.Blacklisted ?? dnsbl.value?.blacklisted))
const totalDnsbl = computed(() => toCount(dnsbl.value?.Total ?? dnsbl.value?.total))

const dnsblHasData = computed(() => totalDnsbl.value !== null && totalDnsbl.value > 0 && blacklistedCount.value !== null)

const port25 = computed<boolean | null>(() => {
  const raw = (props.report.mail as Record<string, any>)?.Port25 ?? (props.report.mail as Record<string, any>)?.port25
  if (raw === true || raw === 'true' || raw === 1 || raw === '1')
    return true
  if (raw === false || raw === 'false' || raw === 0 || raw === '0')
    return false
  return null
})

const MAILBOXES = [
  { key: 'Gmail', label: 'Gmail' },
  { key: 'Outlook', label: 'Outlook' },
  { key: 'Yahoo', label: 'Yahoo' },
  { key: 'Apple', label: 'iCloud' },
  { key: 'QQ', label: 'QQ' },
  { key: '163', label: '163' },
  { key: 'Sohu', label: 'Sohu' },
  { key: 'Sina', label: 'Sina' },
  { key: 'MailRU', label: 'Mail.ru' },
  { key: 'AOL', label: 'AOL' },
  { key: 'GMX', label: 'GMX' },
  { key: 'MailCOM', label: 'Mail.com' },
]

const mailboxResults = computed(() => {
  const mail = props.report.mail as Record<string, any>
  return MAILBOXES.map((item) => {
    const val = mail?.[item.key] ?? mail?.[item.key.toLowerCase()]
    let state: 'ok' | 'fail' | 'unknown' = 'unknown'
    if (val === true || val === 'true')
      state = 'ok'
    else if (val === false || val === 'false')
      state = 'fail'
    return { ...item, state }
  })
})

const testedMailboxCount = computed(() => mailboxResults.value.filter(m => m.state !== 'unknown').length)
const reachableMailboxCount = computed(() => mailboxResults.value.filter(m => m.state === 'ok').length)
</script>

<template>
  <div class="space-y-4">
    <div class="p-4 rounded-md soft-card bg-background/80">
      <div class="flex items-center justify-between mb-3">
        <div class="flex items-center gap-2">
          <Icon icon="lucide:mail" class="w-4 h-4 text-muted-foreground" />
          <h4 class="font-semibold text-xs text-neutral-800 dark:text-neutral-200">
            邮件服务信誉与 DNS 黑名单 (DNSBL)
          </h4>
        </div>
        <span class="text-[11px] text-muted-foreground">SMTP 25 端口握手探测</span>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <!-- DNSBL Counter -->
        <div class="p-3 rounded-lg bg-neutral-500/[0.04]">
          <div class="text-xs text-muted-foreground mb-1.5">
            DNS 黑名单命中数
          </div>
          <div
            class="text-xl font-bold tabular-nums"
            :class="!dnsblHasData ? 'text-muted-foreground' : blacklistedCount! > 0 ? 'text-destructive' : 'text-success'"
          >
            {{ dnsblHasData ? blacklistedCount : '--' }}
            <span class="text-xs font-normal text-muted-foreground">/ {{ dnsblHasData ? totalDnsbl : '--' }} 个黑名单库</span>
          </div>
          <div class="text-[11px] text-muted-foreground mt-1">
            {{ !dnsblHasData ? 'DNSBL 未检测或无数据' : blacklistedCount === 0 ? 'IP 信誉良好，未被任何黑名单收录' : 'IP 已被部分反垃圾邮件黑名单收录' }}
          </div>
        </div>

        <!-- Port 25 outbound -->
        <div class="p-3 rounded-lg bg-neutral-500/[0.04]">
          <div class="text-xs text-muted-foreground mb-1.5">
            出站 25 端口 (SMTP)
          </div>
          <div
            class="text-sm font-semibold flex items-center gap-1.5 mt-2"
            :class="port25 === true ? 'text-success' : port25 === false ? 'text-destructive' : 'text-muted-foreground'"
          >
            <Icon :icon="port25 === true ? 'lucide:check-circle-2' : port25 === false ? 'lucide:x-circle' : 'lucide:minus-circle'" class="size-4" />
            {{ port25 === true ? '开放可用' : port25 === false ? '被封锁 / 不可达' : '未检测' }}
          </div>
          <div class="text-[11px] text-muted-foreground mt-1">
            能否主动向外部邮件服务器 25 端口发信
          </div>
        </div>

        <!-- Mailbox summary -->
        <div class="p-3 rounded-lg bg-neutral-500/[0.04]">
          <div class="text-xs text-muted-foreground mb-1.5">
            邮局可达统计
          </div>
          <div class="text-xl font-bold tabular-nums text-neutral-800 dark:text-neutral-200">
            {{ testedMailboxCount > 0 ? `${reachableMailboxCount} / 12` : '--' }}
            <span class="text-xs font-normal text-muted-foreground">家可握手</span>
          </div>
          <div class="text-[11px] text-muted-foreground mt-1">
            {{ testedMailboxCount > 0 ? `已测 ${testedMailboxCount} 家（SMTP 握手）` : '出站 25 端口受限，本次未测各邮局' }}
          </div>
        </div>
      </div>

      <!-- Mailbox reachability grid -->
      <div class="mt-3 pt-3 border-t border-neutral-500/10">
        <div class="flex flex-wrap items-center justify-between gap-1 text-xs mb-2">
          <span class="text-muted-foreground">12 家邮局 SMTP 握手可达性</span>
          <span class="text-[11px] text-muted-foreground">✓ 可连 25 端口 · ✕ 连接被拒 · — 未检测</span>
        </div>
        <div class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
          <div
            v-for="m in mailboxResults" :key="m.key"
            class="flex items-center justify-between gap-1 rounded-md bg-neutral-500/[0.05] px-2.5 py-2"
            :title="`${m.label}：${m.state === 'ok' ? 'SMTP 220 握手成功，可投递' : m.state === 'fail' ? '25 端口连接失败或被拒' : '本次未检测'}`"
          >
            <span class="text-xs font-medium text-neutral-700 dark:text-neutral-200">{{ m.label }}</span>
            <Icon
              v-if="m.state === 'ok'" icon="lucide:check" class="size-3.5 text-success shrink-0"
            />
            <Icon
              v-else-if="m.state === 'fail'" icon="lucide:x" class="size-3.5 text-destructive shrink-0"
            />
            <span v-else class="text-xs text-muted-foreground/60 leading-none">—</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
