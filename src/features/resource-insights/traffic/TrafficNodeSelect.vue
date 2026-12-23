<script setup lang="ts">
import type { NodeData } from '@/stores/nodes'
import { Icon } from '@iconify/vue'
import {
  SelectContent,
  SelectIcon,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectPortal,
  SelectRoot,
  SelectTrigger,
  SelectViewport,
} from 'reka-ui'
import { computed } from 'vue'

const props = defineProps<{
  modelValue: string
  nodes: readonly NodeData[]
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const selectedNode = computed(() => {
  if (props.modelValue === 'all')
    return null
  return props.nodes.find(n => n.uuid === props.modelValue) ?? null
})

function handleValueChange(val: any) {
  if (val !== undefined && val !== null) {
    emit('update:modelValue', String(val))
  }
}
</script>

<template>
  <SelectRoot :model-value="props.modelValue" @update:model-value="handleValueChange">
    <SelectTrigger
      class="group inline-flex h-8 min-w-[150px] max-w-[220px] items-center justify-between gap-2 rounded-md soft-card border-none bg-background/80 hover:bg-background px-2.5 text-xs font-medium text-foreground transition-colors focus-visible:outline-none"
      aria-label="选择节点"
    >
      <div class="flex items-center gap-2 min-w-0 truncate">
        <template v-if="selectedNode">
          <span
            class="size-2 shrink-0 rounded-full"
            :class="selectedNode.online ? 'bg-success' : 'bg-destructive'"
          />
          <span class="truncate max-w-[150px]">{{ selectedNode.name }}</span>
        </template>
        <template v-else>
          <Icon icon="lucide:layers-3" class="size-3.5 text-muted-foreground shrink-0" />
          <span class="truncate">全部节点汇总</span>
        </template>
      </div>
      <SelectIcon as-child>
        <Icon
          icon="lucide:chevron-down"
          class="size-3.5 text-muted-foreground shrink-0 transition-transform duration-200 group-data-[state=open]:rotate-180"
        />
      </SelectIcon>
    </SelectTrigger>

    <SelectPortal>
      <SelectContent
        position="popper"
        :side-offset="6"
        class="z-50 min-w-[170px] max-w-[260px] overflow-hidden rounded-md bg-popover/95 p-1 text-foreground soft-card backdrop-blur-sm select-motion"
      >
        <SelectViewport class="p-0.5 max-h-64 overflow-y-auto w-full">
          <!-- All nodes option -->
          <SelectItem
            value="all"
            class="relative flex h-8 w-full cursor-pointer select-none items-center justify-between rounded-md px-2 text-xs outline-none transition-colors data-[highlighted]:bg-neutral-500/10 data-[highlighted]:text-neutral-700 dark:data-[highlighted]:text-neutral-300 data-[state=checked]:font-medium text-foreground"
          >
            <div class="flex items-center gap-2 min-w-0">
              <Icon icon="lucide:layers-3" class="size-3.5 text-muted-foreground shrink-0" />
              <SelectItemText class="truncate">
                全部节点汇总
              </SelectItemText>
            </div>
            <SelectItemIndicator>
              <Icon icon="lucide:check" class="size-3.5 text-neutral-600 dark:text-neutral-400 shrink-0 ml-2" />
            </SelectItemIndicator>
          </SelectItem>

          <!-- Per-node options -->
          <SelectItem
            v-for="node in nodes"
            :key="node.uuid"
            :value="node.uuid"
            class="relative flex h-8 w-full cursor-pointer select-none items-center justify-between rounded-md px-2 text-xs outline-none transition-colors data-[highlighted]:bg-neutral-500/10 data-[highlighted]:text-neutral-700 dark:data-[highlighted]:text-neutral-300 data-[state=checked]:font-medium text-foreground"
          >
            <div class="flex items-center gap-2 min-w-0">
              <span
                class="size-2 shrink-0 rounded-full"
                :class="node.online ? 'bg-success' : 'bg-destructive'"
              />
              <SelectItemText class="truncate max-w-[150px]">
                {{ node.name }}
              </SelectItemText>
            </div>
            <SelectItemIndicator>
              <Icon icon="lucide:check" class="size-3.5 text-neutral-600 dark:text-neutral-400 shrink-0 ml-2" />
            </SelectItemIndicator>
          </SelectItem>
        </SelectViewport>
      </SelectContent>
    </SelectPortal>
  </SelectRoot>
</template>
