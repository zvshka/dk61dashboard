<script setup lang="ts">
/**
 * Логотип DK61: знак + название.
 * Все размеры заданы в em, поэтому масштаб управляется font-size родителя:
 * <AppLogo class="text-xl" /> — обычный, class="text-2xl" — крупный.
 */
</script>

<template>
  <span class="inline-flex items-center gap-2 select-none leading-none">
    <span class="grid place-items-center shrink-0 rounded-[0.45em] bg-primary text-inverted size-[1.75em]">
      <UIcon
        name="i-lucide-bot"
        class="size-[1.05em]"
      />
    </span>
    <span class="font-bold tracking-tight text-highlighted">
      DK<span class="text-primary">61</span>
    </span>
  </span>
</template>
