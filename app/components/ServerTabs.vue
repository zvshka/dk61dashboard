<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

/** Две вкладки внутри сервера: настройки и статистика. */
const props = defineProps<{ id: string }>()

const route = useRoute()

const items = computed<NavigationMenuItem[]>(() => [
  {
    label: 'Настройки',
    icon: 'i-lucide-settings',
    to: `/servers/${props.id}`,
    active: route.path === `/servers/${props.id}`
  },
  {
    label: 'Статистика',
    icon: 'i-lucide-chart-column',
    to: `/servers/${props.id}/stats`,
    active: route.path === `/servers/${props.id}/stats`
  }
])
</script>

<template>
  <UNavigationMenu
    :items="items"
    class="w-full"
  />
</template>
