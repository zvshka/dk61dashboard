<script setup lang="ts">
import type { GuildCard } from '#shared/types/auth'

useSeoMeta({ title: 'Серверы — DK61' })

const requestFetch = useRequestFetch()
const { data, error, status, refresh } = await useAsyncData('guilds', () =>
  requestFetch<{ guilds: GuildCard[] }>('/api/guilds')
)

const guilds = computed(() => data.value?.guilds ?? [])

const errorMessage = computed(() => {
  if (!error.value) return null
  const err = error.value as { data?: { statusMessage?: string }, statusMessage?: string }
  return err.data?.statusMessage ?? err.statusMessage ?? 'Не удалось загрузить список серверов'
})

const config = useRuntimeConfig()

/** Ссылка-приглашение собирается из публичного client id. */
const inviteUrl = computed(() => {
  const clientId = config.public.discordClientId
  if (!clientId) return null

  const params = new URLSearchParams({
    client_id: clientId,
    scope: 'bot applications.commands',
    permissions: '8'
  })

  return `https://discord.com/oauth2/authorize?${params.toString()}`
})
</script>

<template>
  <DashboardPage
    title="Серверы"
    icon="i-lucide-server"
    description="Серверы, где у вас есть право «Управлять сервером» и где уже стоит бот DK61."
  >
    <template #actions>
      <UButton
        v-if="inviteUrl"
        :to="inviteUrl"
        target="_blank"
        icon="i-simple-icons-discord"
        label="Пригласить бота"
        color="neutral"
        variant="subtle"
        size="sm"
      />
    </template>

    <div
      v-if="status === 'pending'"
      class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
    >
      <USkeleton
        v-for="n in 3"
        :key="n"
        class="h-32 rounded-lg"
      />
    </div>

    <UAlert
      v-else-if="errorMessage"
      color="error"
      variant="subtle"
      icon="i-lucide-alert-triangle"
      title="Ошибка загрузки"
      :description="errorMessage"
    >
      <template #actions>
        <UButton
          label="Повторить"
          color="error"
          variant="subtle"
          size="sm"
          @click="refresh()"
        />
      </template>
    </UAlert>

    <UCard v-else-if="!guilds.length">
      <div class="flex flex-col items-center gap-3 py-6 text-center">
        <UIcon
          name="i-lucide-server-off"
          class="size-10 text-muted"
        />
        <div>
          <p class="font-medium text-highlighted">
            Подходящих серверов нет
          </p>
          <p class="mt-1 text-sm text-muted">
            Бот должен быть приглашён на сервер, а у вас — право «Управлять сервером».
          </p>
        </div>
        <UButton
          v-if="inviteUrl"
          :to="inviteUrl"
          target="_blank"
          icon="i-simple-icons-discord"
          label="Пригласить бота"
        />
      </div>
    </UCard>

    <div
      v-else
      class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
    >
      <UCard
        v-for="guild in guilds"
        :key="guild.id"
      >
        <div class="flex items-center gap-3">
          <UAvatar
            :src="guild.iconUrl ?? undefined"
            :alt="guild.name"
            size="lg"
          />
          <div class="min-w-0">
            <p class="truncate font-medium text-highlighted">
              {{ guild.name }}
            </p>
            <p class="text-xs text-muted">
              {{ guild.owner ? 'Владелец сервера' : 'Администратор' }}
            </p>
          </div>
        </div>

        <template #footer>
          <div class="flex gap-2">
            <UButton
              :to="`/servers/${guild.id}`"
              label="Настройки"
              icon="i-lucide-settings"
              size="sm"
              block
            />
            <UButton
              :to="`/servers/${guild.id}/stats`"
              label="Статистика"
              icon="i-lucide-chart-column"
              color="neutral"
              variant="subtle"
              size="sm"
              block
            />
          </div>
        </template>
      </UCard>
    </div>
  </DashboardPage>
</template>
