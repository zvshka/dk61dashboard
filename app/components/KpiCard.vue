<script setup lang="ts">
/**
 * Карточка одного показателя. Цвет иконки — из фиксированного набора,
 * чтобы Tailwind видел классы статически.
 */
type KpiColor = 'primary' | 'success' | 'warning' | 'error' | 'neutral'

interface Props {
  label: string
  value: string | number
  icon: string
  hint?: string
  color?: KpiColor
}

const props = withDefaults(defineProps<Props>(), {
  hint: undefined,
  color: 'primary'
})

const iconClasses: Record<KpiColor, string> = {
  primary: 'bg-primary/10 text-primary',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
  error: 'bg-error/10 text-error',
  neutral: 'bg-elevated text-muted'
}

const iconClass = computed(() => iconClasses[props.color])
</script>

<template>
  <UCard :ui="{ body: 'p-4 sm:p-5' }">
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <p class="truncate text-sm text-muted">
          {{ label }}
        </p>
        <p class="mt-1 text-2xl font-semibold tabular-nums text-highlighted">
          {{ value }}
        </p>
        <p
          v-if="hint"
          class="mt-1 truncate text-xs text-dimmed"
        >
          {{ hint }}
        </p>
      </div>

      <div
        class="grid shrink-0 place-items-center rounded-lg size-9"
        :class="iconClass"
      >
        <UIcon
          :name="icon"
          class="size-5"
        />
      </div>
    </div>
  </UCard>
</template>
