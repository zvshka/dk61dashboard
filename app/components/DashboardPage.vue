<script setup lang="ts">
/**
 * Панель страницы: шапка с заголовком и кнопками + прокручиваемое тело.
 * Так все страницы выглядят одинаково и не дублируют разметку.
 */
interface Props {
  title: string
  icon?: string
  description?: string
}

defineProps<Props>()
</script>

<template>
  <UDashboardPanel id="main">
    <template #header>
      <UDashboardNavbar
        :title="title"
        :icon="icon"
      >
        <template #right>
          <slot name="actions" />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <p
        v-if="description"
        class="-mt-2 text-sm text-muted"
      >
        {{ description }}
      </p>

      <slot />
    </template>
  </UDashboardPanel>
</template>
