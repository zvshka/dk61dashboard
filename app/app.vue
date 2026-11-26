<script setup lang="ts">
// Корневой файл: только глобальные мета-теги и оболочка приложения.
// Вся навигация живёт в layouts/default.vue.
useHead({
  meta: [
    { name: 'viewport', content: 'width=device-width, initial-scale=1' }
  ],
  link: [
    { rel: 'icon', href: '/favicon.ico' }
  ],
  htmlAttrs: {
    lang: 'ru'
  }
})

useSeoMeta({
  title: 'DK61 — панель управления ботом',
  description: 'Настройки и статистика Discord-бота DK61 для ваших серверов.'
})
</script>

<template>
  <UApp>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
