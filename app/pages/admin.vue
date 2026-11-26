<script setup lang="ts">
import type { SummaryStats } from '#shared/types/stats'

// Страница только для владельца/разработчика бота: клиентская проверка для навигации,
// настоящая защита — в server/api/stats/global.get.ts (requireDev).
definePageMeta({ middleware: 'dev-only' })

useSeoMeta({ title: 'Статистика бота — DK61' })

const requestFetch = useRequestFetch()

const { data, error, status, refresh } = await useAsyncData('global-stats', () =>
  requestFetch<SummaryStats>('/api/stats/global')
)

const loadError = computed(() => {
  if (!error.value) return null
  const err = error.value as { data?: { statusMessage?: string }, statusMessage?: string }
  return err.data?.statusMessage ?? err.statusMessage ?? 'Не удалось загрузить статистику'
})
</script>

<template>
  <DashboardPage
    title="Статистика бота"
    icon="i-lucide-database"
    description="Все серверы, где присутствует бот. Эта страница доступна только разработчику."
  >
    <template #actions>
      <UButton
        icon="i-lucide-refresh-cw"
        label="Обновить"
        color="neutral"
        variant="ghost"
        size="sm"
        :loading="status === 'pending'"
        @click="refresh()"
      />
    </template>

    <UAlert
      v-if="loadError"
      color="error"
      variant="subtle"
      icon="i-lucide-alert-triangle"
      title="Не удалось загрузить статистику"
      :description="loadError"
    />

    <StatsOverview
      v-else-if="data"
      :data="data"
      :link-guilds="false"
    />
  </DashboardPage>
</template>
