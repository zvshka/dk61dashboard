<script setup lang="ts">
// Страница входа живёт без дашборд-оболочки.
definePageMeta({ layout: false })

useSeoMeta({ title: 'Вход — DK61' })

const route = useRoute()

const errorMessages: Record<string, string> = {
  not_configured: 'Вход ещё не настроен: добавьте NUXT_DISCORD_CLIENT_ID в файл .env и перезапустите сервер.',
  oauth_failed: 'Discord отклонил вход. Проверьте redirect URI в Developer Portal и client secret, если он задан.',
  state_mismatch: 'Сессия входа истекла. Попробуйте войти снова.',
  missing_verifier: 'Сессия входа потерялась (PKCE). Попробуйте войти снова.',
  missing_code: 'Discord не вернул код авторизации. Попробуйте снова.',
  access_denied: 'Вы отменили вход в Discord.'
}

const errorText = computed(() => {
  const code = typeof route.query.error === 'string' ? route.query.error : null
  if (!code) return null
  return errorMessages[code] ?? `Не удалось войти (${code}).`
})
</script>

<template>
  <div class="flex min-h-svh items-center justify-center px-4 py-12">
    <UCard class="w-full max-w-md">
      <div class="flex flex-col items-center gap-4 py-4 text-center">
        <AppLogo class="text-2xl" />

        <div>
          <h1 class="text-xl font-semibold text-highlighted">
            Панель управления ботом
          </h1>
          <p class="mt-2 text-sm text-muted">
            Войдите через Discord, чтобы управлять настройками DK61 на ваших серверах.
          </p>
        </div>

        <UAlert
          v-if="errorText"
          color="error"
          variant="subtle"
          icon="i-lucide-alert-triangle"
          :description="errorText"
          class="text-left"
        />

        <UButton
          to="/api/auth/discord"
          external
          size="lg"
          icon="i-simple-icons-discord"
          label="Войти через Discord"
          block
        />

        <p class="text-xs text-muted">
          Нужны права «Управлять сервером» на нужном сервере.
        </p>
      </div>
    </UCard>
  </div>
</template>
