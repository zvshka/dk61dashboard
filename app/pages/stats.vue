<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { SummaryGuild, SummaryStats } from '#shared/types/stats'

useSeoMeta({ title: 'Моя статистика — DK61' })

const requestFetch = useRequestFetch()

const { data, error, status, refresh } = await useAsyncData('summary-stats', () =>
  requestFetch<SummaryStats>('/api/stats/summary')
)

const loadError = computed(() => {
  if (!error.value) return null
  const err = error.value as { data?: { statusMessage?: string }, statusMessage?: string }
  return err.data?.statusMessage ?? err.statusMessage ?? 'Не удалось загрузить статистику'
})

const totals = computed(() => data.value?.totals ?? {
  guilds: 0,
  members: 0,
  commands: 0,
  activeUsers: 0,
  lastInteractionAt: null as string | null
})

const guilds = computed(() => data.value?.guilds ?? [])

/** Даты в московском времени: одинаково на сервере и в браузере. */
function formatDate(iso: string | null): string {
  if (!iso) return 'активности не было'
  return new Date(iso).toLocaleDateString('ru-RU', {
    timeZone: 'Europe/Moscow',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

const columns: TableColumn<SummaryGuild>[] = [
  { accessorKey: 'name', header: 'Сервер' },
  { accessorKey: 'memberCount', header: 'Участники' },
  { accessorKey: 'commands', header: 'Команды' }
]
</script>

<template>
  <DashboardPage
    title="Моя статистика"
    icon="i-lucide-chart-column"
    description="Сводка по всем серверам, где вы администратор и где стоит бот."
  >
    <template #actions>
      <UButton
        icon="i-lucide-refresh-cw"
        label="Обновить"
        color="neutral"
        variant="ghost"
        size="sm"
        :loading="status === 'pending'"
        @click="refresh()"
      />
    </template>

    <UAlert
      v-if="loadError"
      color="error"
      variant="subtle"
      icon="i-lucide-alert-triangle"
      title="Не удалось загрузить статистику"
      :description="loadError"
    />

    <template v-else-if="data">
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Серверы"
          :value="totals.guilds"
          icon="i-lucide-server"
        />
        <KpiCard
          label="Участники"
          :value="totals.members"
          icon="i-lucide-users"
          color="success"
        />
        <KpiCard
          label="Использований команд"
          :value="totals.commands"
          icon="i-lucide-terminal"
          :hint="`последняя активность: ${formatDate(totals.lastInteractionAt)}`"
          color="warning"
        />
        <KpiCard
          label="Активные пользователи"
          :value="totals.activeUsers"
          icon="i-lucide-user-check"
          color="neutral"
        />
      </div>

      <div class="grid gap-4 lg:grid-cols-3">
        <UCard class="lg:col-span-2">
          <template #header>
            <h2 class="font-semibold text-highlighted">
              Активность
            </h2>
            <p class="mt-1 text-sm text-muted">
              Использование команд бота на всех ваших серверах за две недели.
            </p>
          </template>

          <BarSeries :points="data.activity.daily" />
        </UCard>

        <UCard>
          <template #header>
            <h2 class="font-semibold text-highlighted">
              Топ команд
            </h2>
            <p class="mt-1 text-sm text-muted">
              За всё время.
            </p>
          </template>

          <div
            v-if="data.activity.topCommands.length"
            class="space-y-2"
          >
            <div
              v-for="(command, index) in data.activity.topCommands"
              :key="command.name"
              class="flex items-center gap-2 text-sm"
            >
              <span class="w-4 text-xs tabular-nums text-dimmed">{{ index + 1 }}</span>
              <code class="truncate rounded bg-elevated px-1.5 py-0.5 font-mono text-xs text-default">{{ command.name }}</code>
              <span class="ms-auto tabular-nums text-muted">{{ command.count }}</span>
            </div>
          </div>
          <p
            v-else
            class="text-sm text-dimmed"
          >
            Команд пока не было.
          </p>
        </UCard>
      </div>

      <UCard :ui="{ body: 'p-0 sm:p-0' }">
        <template #header>
          <h2 class="font-semibold text-highlighted">
            Серверы по активности
          </h2>
          <p class="mt-1 text-sm text-muted">
            Нажмите на сервер, чтобы открыть его статистику.
          </p>
        </template>

        <UTable
          v-if="guilds.length"
          :data="guilds"
          :columns="columns"
        >
          <template #name-cell="{ row }">
            <NuxtLink
              :to="`/servers/${row.original.id}/stats`"
              class="flex min-w-0 items-center gap-2 hover:underline"
            >
              <UAvatar
                :src="row.original.icon ?? undefined"
                :alt="row.original.name"
                size="2xs"
              />
              <span class="truncate text-sm">{{ row.original.name }}</span>
            </NuxtLink>
          </template>

          <template #memberCount-cell="{ row }">
            <span class="tabular-nums">{{ row.original.memberCount }}</span>
          </template>

          <template #commands-cell="{ row }">
            <span class="tabular-nums">{{ row.original.commands }}</span>
          </template>
        </UTable>

        <p
          v-else
          class="p-6 text-sm text-dimmed"
        >
          Пока нет серверов с установленным ботом.
        </p>
      </UCard>
    </template>
  </DashboardPage>
</template>
