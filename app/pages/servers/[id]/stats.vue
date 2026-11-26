<script setup lang="ts">
import type { GuildStats } from '#shared/types/stats'

const route = useRoute()
const id = String(route.params.id)

useSeoMeta({ title: 'Статистика сервера — DK61' })

const requestFetch = useRequestFetch()

const { data, error, status, refresh } = await useAsyncData(`guild-stats-${id}`, () =>
  requestFetch<GuildStats>(`/api/guilds/${id}/stats`)
)

const loadError = computed(() => {
  if (!error.value) return null
  const err = error.value as { data?: { statusMessage?: string }, statusMessage?: string }
  return err.data?.statusMessage ?? err.statusMessage ?? 'Не удалось загрузить статистику'
})

const pageTitle = computed(() => data.value?.guild.name ?? 'Статистика сервера')

/** Даты показываем в московском времени, чтобы сервер и браузер совпадали. */
function formatDate(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('ru-RU', {
    timeZone: 'Europe/Moscow',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

const contentRows = computed(() => {
  const content = data.value?.content
  if (!content) return []

  return [
    { label: 'Временные комнаты', value: content.tempVoiceRooms },
    { label: 'Профили комнат', value: content.voiceProfiles },
    { label: 'Звёздные сообщения', value: content.starredMessages },
    { label: 'Предложения', value: content.proposals },
    { label: 'Приветственные сообщения', value: content.welcomeMessages },
    { label: 'Приветственные картинки', value: content.welcomeImages },
    { label: 'Ответы на пинг', value: content.pingAnswers }
  ]
})
</script>

<template>
  <DashboardPage
    :title="pageTitle"
    icon="i-lucide-chart-column"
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
      <ServerTabs :id="id" />

      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Участники"
          :value="data.guild.memberCount"
          icon="i-lucide-users"
        />
        <KpiCard
          label="Каналы"
          :value="data.guild.channelCount"
          icon="i-lucide-hash"
          color="neutral"
        />
        <KpiCard
          label="Роли"
          :value="data.guild.roleCount"
          icon="i-lucide-shield"
          color="neutral"
        />
        <KpiCard
          label="Использований команд"
          :value="data.activity.commandsTotal"
          icon="i-lucide-terminal"
          :hint="data.activity.lastInteractionAt ? `последняя: ${formatDate(data.activity.lastInteractionAt)}` : 'активности не было'"
          color="success"
        />
      </div>

      <div class="grid gap-4 lg:grid-cols-3">
        <UCard class="lg:col-span-2">
          <template #header>
            <h2 class="font-semibold text-highlighted">
              Активность
            </h2>
            <p class="mt-1 text-sm text-muted">
              Сколько раз использовали команды бота за последние две недели.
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

      <div class="grid gap-4 lg:grid-cols-2">
        <UCard>
          <template #header>
            <h2 class="font-semibold text-highlighted">
              Контент бота
            </h2>
            <p class="mt-1 text-sm text-muted">
              Что накопилось в базе по этому серверу.
            </p>
          </template>

          <dl class="divide-y divide-default">
            <div
              v-for="row in contentRows"
              :key="row.label"
              class="flex items-center justify-between py-2 text-sm"
            >
              <dt class="text-muted">
                {{ row.label }}
              </dt>
              <dd class="font-medium tabular-nums text-highlighted">
                {{ row.value }}
              </dd>
            </div>
          </dl>
        </UCard>

        <UCard>
          <template #header>
            <h2 class="font-semibold text-highlighted">
              О сервере
            </h2>
            <p class="mt-1 text-sm text-muted">
              Данные из Discord.
            </p>
          </template>

          <dl class="divide-y divide-default">
            <div class="flex items-center justify-between py-2 text-sm">
              <dt class="text-muted">
                Создан
              </dt>
              <dd class="font-medium text-highlighted">
                {{ formatDate(data.guild.createdAt) }}
              </dd>
            </div>
            <div class="flex items-center justify-between py-2 text-sm">
              <dt class="text-muted">
                Бусты
              </dt>
              <dd class="font-medium tabular-nums text-highlighted">
                {{ data.guild.boostCount }} (уровень {{ data.guild.boostLevel }})
              </dd>
            </div>
            <div class="flex items-center justify-between py-2 text-sm">
              <dt class="text-muted">
                Настройки менялись
              </dt>
              <dd class="font-medium text-highlighted">
                {{ formatDate(data.guild.settingsUpdatedAt) }}
              </dd>
            </div>
            <div class="flex items-center justify-between py-2 text-sm">
              <dt class="text-muted">
                ID
              </dt>
              <dd class="font-mono text-xs text-default">
                {{ data.guild.id }}
              </dd>
            </div>
          </dl>
        </UCard>
      </div>
    </template>
  </DashboardPage>
</template>
