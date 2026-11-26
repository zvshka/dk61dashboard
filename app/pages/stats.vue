<script setup lang="ts">
import type { SummaryStats } from '#shared/types/stats'

useSeoMeta({ title: 'Моя статистика — DK61' })

const requestFetch = useRequestFetch()

const { data, error, status, refresh } = await useAsyncData('summary-stats', () =>
  requestFetch<SummaryStats>('/api/stats/summary')
)

const loadError = computed(() => {
  if (!error.value) return null
  const err = error.value as { data?: { statusMessage?: string }, statusMessage?: string }
  return err.data?.statusMessage ?? err.statusMessage ?? 'Не удалось загрузить статистику'
})
</script>

<template>
  <DashboardPage
    title="Моя статистика"
    icon="i-lucide-chart-column"
    description="Сводка по всем серверам, где вы администратор и где стоит бот."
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
    />
  </DashboardPage>
</template>
