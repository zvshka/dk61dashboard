<script setup lang="ts">
import type { DropdownMenuItem, NavigationMenuItem } from '@nuxt/ui'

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

const userMenu = computed<DropdownMenuItem[]>(() => [
  { label: 'Серверы', icon: 'i-lucide-server', to: '/servers' },
  { label: 'Моя статистика', icon: 'i-lucide-chart-column', to: '/stats' },
  { type: 'separator' },
  { label: 'Выйти', icon: 'i-lucide-log-out', onSelect: () => logout() }
])
</script>

<template>
  <UDashboardGroup>
    <UDashboardSidebar
      collapsible
      :default-size="16"
      :min-size="12"
      :max-size="24"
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
        <UDropdownMenu
          :items="userMenu"
          :content="{ align: 'start' }"
          class="w-full"
        >
          <UButton
            color="neutral"
            variant="ghost"
            block
            class="justify-start gap-2 px-2"
          >
            <UAvatar
              :src="avatarUrl"
              :alt="displayName"
              size="2xs"
            />
            <span class="truncate text-sm">{{ displayName }}</span>
            <UIcon
              name="i-lucide-chevrons-up-down"
              class="ms-auto size-4 text-muted"
            />
          </UButton>
        </UDropdownMenu>
      </template>
    </UDashboardSidebar>

    <slot />
  </UDashboardGroup>
</template>
