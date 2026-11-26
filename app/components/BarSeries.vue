<script setup lang="ts">
import type { DailyPoint } from '#shared/types/stats'

/**
 * Простая столбчатая диаграмма по дням.
 * Специально без библиотек: UChart требует @tanstack/charts, а для 14 столбиков
 * хватает div'ов с высотой в процентах.
 */
const props = withDefaults(defineProps<{
  points: DailyPoint[]
  label?: string
}>(), {
  label: 'Активность по дням'
})

const maxValue = computed(() => Math.max(1, ...props.points.map(point => point.count)))
const total = computed(() => props.points.reduce((sum, point) => sum + point.count, 0))

function barHeight(count: number): string {
  if (count === 0) return '2px'
  return `${Math.max(6, Math.round((count / maxValue.value) * 100))}%`
}

function dayLabel(date: string): string {
  const [, month, day] = date.split('-')
  return `${day}.${month}`
}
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

    <div
      v-if="points.length"
      class="flex items-end gap-1 h-32"
    >
      <div
        v-for="point in points"
        :key="point.date"
        class="group flex h-full flex-1 items-end"
        :title="`${dayLabel(point.date)} — ${point.count}`"
      >
        <div
          class="w-full rounded-t-sm bg-primary/25 transition-colors group-hover:bg-primary/50"
          :style="{ height: barHeight(point.count) }"
        />
      </div>
    </div>

    <p
      v-else
      class="text-sm text-dimmed"
    >
      Данных пока нет.
    </p>

    <div
      v-if="points.length"
      class="flex justify-between text-xs text-dimmed"
    >
      <span>{{ dayLabel(points[0]!.date) }}</span>
      <span>{{ dayLabel(points[points.length - 1]!.date) }}</span>
    </div>
  </div>
</template>
