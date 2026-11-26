<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'
import type { GuildCard } from '#shared/types/auth'

/**
 * Оболочка дашборда: слева дерево навигации, справа — панель текущей страницы.
 *
 * Сверху «Моя статистика» (сводка по своим серверам), ниже — дерево серверов,
 * у каждого раскрываются «Настройки» и «Статистика». Внизу — раздел разработчика,
 * он виден только владельцу бота (флаг isDev приходит из сессии).
 */
const { user, displayName, isDev } = useAuth()
const route = useRoute()

// Список серверов нужен только для дерева; кэшируется по ключу между переходами.
const requestFetch = useRequestFetch()
const { data: guildsData } = await useAsyncData('sidebar-guilds', () =>
  requestFetch<{ guilds: GuildCard[] }>('/api/guilds')
)

const guilds = computed(() => guildsData.value?.guilds ?? [])

const avatarUrl = computed(() =>
  user.value?.avatar
    ? `https://cdn.discordapp.com/avatars/${user.value.id}/${user.value.avatar}.png?size=64`
    : undefined
)

async function logout() {
  await $fetch('/api/auth/logout', { method: 'POST' })
  user.value = null
  isDev.value = false
  await navigateTo('/login')
}

const topItems = computed<NavigationMenuItem[]>(() => [
  { label: 'Моя статистика', icon: 'i-lucide-chart-column', to: '/stats' }
])

/** Каждый сервер — раскрывающийся пункт с двумя действиями. */
const guildItems = computed<NavigationMenuItem[]>(() =>
  guilds.value.map(guild => ({
    label: guild.name,
    avatar: { src: guild.iconUrl ?? undefined, alt: guild.name },
    defaultOpen: route.path.startsWith(`/servers/${guild.id}`),
    children: [
      { label: 'Настройки', icon: 'i-lucide-settings', to: `/servers/${guild.id}` },
      { label: 'Статистика', icon: 'i-lucide-chart-line', to: `/servers/${guild.id}/stats` }
    ]
  }))
)

const devItems = computed<NavigationMenuItem[]>(() => [
  { label: 'Статистика бота', icon: 'i-lucide-database', to: '/admin' }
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
          to="/stats"
          class="flex items-center rounded-md focus-visible:outline-3 outline-primary/25"
        >
          <AppLogo class="text-lg" />
        </NuxtLink>
      </template>

      <div class="flex flex-col gap-1">
        <UNavigationMenu
          :items="topItems"
          orientation="vertical"
          class="w-full"
        />

        <p class="mt-3 px-2.5 text-xs font-semibold uppercase tracking-wide text-dimmed">
          Серверы
        </p>

        <p
          v-if="!guilds.length"
          class="px-2.5 py-1 text-sm text-muted"
        >
          Бот не добавлен ни на один ваш сервер
        </p>

        <UNavigationMenu
          v-else
          :key="String(route.params.id ?? 'root')"
          :items="guildItems"
          orientation="vertical"
          class="w-full"
        />

        <template v-if="isDev">
          <p class="mt-3 px-2.5 text-xs font-semibold uppercase tracking-wide text-dimmed">
            Разработчик
          </p>

          <UNavigationMenu
            :items="devItems"
            orientation="vertical"
            class="w-full"
          />
        </template>
      </div>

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
