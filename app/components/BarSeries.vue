<script setup lang="ts">
import type { ChartCategory } from '@nuxt/ui'
import type { DailyPoint } from '#shared/types/stats'

/**
 * Активность по дням на UChart (Nuxt UI → @tanstack/charts).
 * Наружу отдаём тот же интерфейс, что и раньше: массив точек с ISO-датой.
 */
const props = withDefaults(defineProps<{
  points: DailyPoint[]
  label?: string
  color?: string
}>(), {
  label: 'Активность по дням',
  color: 'primary'
})

const total = computed(() => props.points.reduce((sum, point) => sum + point.count, 0))

/** Ось X подписываем коротко: 26.11 вместо 2026-11-26. */
const rows = computed<{ date: string, count: number }[]>(() =>
  props.points.map((point) => {
    const [, month, day] = point.date.split('-')
    return { date: `${day}.${month}`, count: point.count }
  })
)

const categories = computed<ChartCategory<{ date: string, count: number }>[]>(() => [
  { key: 'count', label: 'Команды', color: props.color }
])
</script>

<template>
  <div class="space-y-3">
    <div class="flex flex-wrap items-baseline justify-between gap-2">
      <p class="text-sm text-muted">
        {{ label }}
      </p>
      <p class="text-sm text-muted">
        всего <span class="font-medium tabular-nums text-highlighted">{{ total }}</span>
        за {{ points.length }} дн.
      </p>
    </div>

    <UChart
      v-if="rows.length"
      type="bar"
      :data="rows"
      index="date"
      :categories="categories"
      :legend="false"
      :height="180"
      :format="value => String(value)"
    />

    <p
      v-else
      class="text-sm text-dimmed"
    >
      Данных пока нет.
    </p>
  </div>
</template>
