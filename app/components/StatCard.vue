<script setup lang="ts">
/**
 * Карточка одного показателя.
 *
 * Компонент ничего не знает о странице: данные приходят снаружи через props.
 * Так одну и ту же карточку можно переиспользовать сколько угодно раз.
 */
interface Props {
  /** Название показателя, например «Выручка» */
  label: string
  /** Уже отформатированное значение, например «842 500 ₽» */
  value: string
  /** Имя иконки Iconify, например «i-lucide-wallet» */
  icon: string
  /** Изменение в процентах: плюс — рост, минус — падение */
  diff: number
  /** Пояснение под значением */
  hint?: string
}

const props = defineProps<Props>()

// computed — «вычисляемое» значение. Vue пересчитает его сам,
// если props.diff изменится: следить за этим вручную не нужно.
const isUp = computed(() => props.diff >= 0)
</script>

<template>
  <UCard>
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <p class="text-sm text-muted truncate">
          {{ label }}
        </p>
        <p class="mt-1 text-2xl font-semibold text-highlighted truncate">
          {{ value }}
        </p>
      </div>

      <div class="flex items-center justify-center shrink-0 rounded-lg size-10 bg-primary/10 text-primary">
        <UIcon
          :name="icon"
          class="size-5"
        />
      </div>
    </div>

    <div class="mt-4 flex items-center gap-2">
      <UBadge
        :color="isUp ? 'success' : 'error'"
        variant="subtle"
        size="sm"
      >
        {{ diff > 0 ? '+' : '' }}{{ diff }}%
      </UBadge>
      <span
        v-if="hint"
        class="text-xs text-muted"
      >{{ hint }}</span>
    </div>
  </UCard>
</template>
