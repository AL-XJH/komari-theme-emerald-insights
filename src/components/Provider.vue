<script setup lang="ts">
import type { ThemeMode } from '@/stores/app'
import { useDark } from '@vueuse/core'
import { computed, provide, ref, watch } from 'vue'
import { BackTop } from '@/components/ui/back-top'
import { useAppStore } from '@/stores/app'

const appStore = useAppStore()

const isScrolled = ref(false)
provide('isScrolled', isScrolled)

const themeMode = computed<ThemeMode>({
  get: () => appStore.themeMode,
  set: mode => appStore.updateThemeMode(mode),
})

useDark({
  storageKey: null,
  storageRef: themeMode,
  selector: 'html',
  attribute: 'class',
  valueDark: 'dark',
  valueLight: '',
  initialValue: 'auto',
})

watch(
  () => appStore.isDark,
  (dark) => {
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
  },
  { immediate: true },
)

const DEFAULT_LIGHT_PRIMARY = '#525252'
const DEFAULT_DARK_PRIMARY = '#a3a3a3'
const DEFAULT_FONT_FAMILY = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"

watch(
  () => [
    appStore.publicSettings?.theme_settings?.lightPrimaryColor,
    appStore.publicSettings?.theme_settings?.darkPrimaryColor,
    appStore.publicSettings?.theme_settings?.fontFamily,
  ],
  () => {
    const settings = appStore.publicSettings?.theme_settings ?? {}
    const root = document.documentElement
    const light = typeof settings.lightPrimaryColor === 'string' && settings.lightPrimaryColor.trim()
      ? settings.lightPrimaryColor.trim()
      : DEFAULT_LIGHT_PRIMARY
    const dark = typeof settings.darkPrimaryColor === 'string' && settings.darkPrimaryColor.trim()
      ? settings.darkPrimaryColor.trim()
      : DEFAULT_DARK_PRIMARY
    const font = typeof settings.fontFamily === 'string' && settings.fontFamily.trim()
      ? settings.fontFamily.trim()
      : DEFAULT_FONT_FAMILY
    root.style.setProperty('--theme-primary-light', light)
    root.style.setProperty('--theme-primary-dark', dark)
    root.style.setProperty('--font-sans', font)
  },
  { immediate: true },
)
</script>

<template>
  <slot />
  <BackTop :visibility-height="1" @scrolled="isScrolled = $event" />
</template>
