<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'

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
  description: 'Настройки Discord-бота DK61 для ваших серверов.'
})

const { user, loggedIn, displayName } = useAuth()

const avatarUrl = computed(() =>
  user.value?.avatar
    ? `https://cdn.discordapp.com/avatars/${user.value.id}/${user.value.avatar}.png?size=64`
    : undefined
)

async function logout() {
  await $fetch('/api/auth/logout', { method: 'POST' })
  user.value = null
  await navigateTo('/login')
}

const menuItems = computed<DropdownMenuItem[]>(() => [
  { label: 'Мои серверы', icon: 'i-lucide-server', to: '/servers' },
  { type: 'separator' },
  { label: 'Выйти', icon: 'i-lucide-log-out', onSelect: () => logout() }
])
</script>

<template>
  <UApp>
    <UHeader>
      <template #left>
        <NuxtLink
          to="/servers"
          class="focus-visible:outline-3 outline-primary/25 rounded-md p-1 -ms-1"
        >
          <AppLogo class="w-auto h-6 shrink-0" />
        </NuxtLink>
      </template>

      <template #right>
        <UColorModeButton />

        <UDropdownMenu
          v-if="loggedIn"
          :items="menuItems"
          :content="{ align: 'end' }"
        >
          <UButton
            color="neutral"
            variant="ghost"
            class="gap-2 ps-1 pe-2"
          >
            <UAvatar
              :src="avatarUrl"
              :alt="displayName"
              size="xs"
            />
            <span class="hidden sm:inline text-sm font-medium">{{ displayName }}</span>
            <UIcon
              name="i-lucide-chevron-down"
              class="size-4 text-muted"
            />
          </UButton>
        </UDropdownMenu>

        <UButton
          v-else
          to="/login"
          label="Войти"
          size="sm"
        />
      </template>
    </UHeader>

    <UMain>
      <NuxtPage />
    </UMain>

    <USeparator />

    <UFooter>
      <template #left>
        <p class="text-sm text-muted">
          DK61 • © {{ new Date().getFullYear() }}
        </p>
      </template>

      <template #right>
        <p class="text-sm text-muted">
          Управление настройками через Discord OAuth2
        </p>
      </template>
    </UFooter>
  </UApp>
</template>
