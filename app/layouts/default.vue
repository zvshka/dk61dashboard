<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

/**
 * Оболочка дашборда: слева постоянное меню, справа — панель текущей страницы.
 * Страницы сами рисуют свой UDashboardPanel (см. components/DashboardPage.vue),
 * поэтому layout не знает, что именно открыто.
 */
const { user, displayName } = useAuth()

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

const navItems = computed<NavigationMenuItem[]>(() => [
  { label: 'Серверы', icon: 'i-lucide-server', to: '/servers' },
  { label: 'Моя статистика', icon: 'i-lucide-chart-column', to: '/stats' }
])
</script>

<template>
  <UDashboardGroup storage-key="dk61-dashboard">
    <UDashboardSidebar
      collapsible
      :default-size="18"
      :min-size="18"
      :max-size="26"
    >
      <template #header>
        <NuxtLink
          to="/servers"
          class="flex items-center rounded-md focus-visible:outline-3 outline-primary/25"
        >
          <AppLogo class="text-lg" />
        </NuxtLink>
      </template>

      <UNavigationMenu
        :items="navItems"
        orientation="vertical"
        class="w-full"
      />

      <template #footer>
        <div class="flex w-full items-center gap-2">
          <UAvatar
            :src="avatarUrl"
            :alt="displayName"
            size="2xs"
          />
          <span class="min-w-0 flex-1 truncate text-sm text-default">{{ displayName }}</span>

          <UButton
            color="error"
            variant="soft"
            icon="i-lucide-log-out"
            size="sm"
            square
            aria-label="Выйти"
            title="Выйти"
            @click="logout()"
          />
        </div>
      </template>
    </UDashboardSidebar>

    <slot />
  </UDashboardGroup>
</template>
