<script setup lang="ts">
import type { ChannelOption, GuildChannels, GuildSettingsPatch, GuildSettingsResponse } from '#shared/types/auth'

const route = useRoute()
const id = String(route.params.id)

useSeoMeta({ title: 'Настройки сервера — DK61' })

const requestFetch = useRequestFetch()

const { data, error } = await useAsyncData(`guild-settings-${id}`, () =>
  requestFetch<GuildSettingsResponse>(`/api/guilds/${id}/settings`)
)

const { data: channelsData } = await useAsyncData(`guild-channels-${id}`, () =>
  requestFetch<GuildChannels>(`/api/guilds/${id}/channels`)
)

const loadError = computed(() => {
  if (!error.value) return null
  const err = error.value as { data?: { statusMessage?: string }, statusMessage?: string }
  return err.data?.statusMessage ?? err.statusMessage ?? 'Не удалось загрузить настройки'
})

const settings = computed(() => data.value?.settings ?? null)

/** Форма инициализируется один раз, из ответа сервера. */
const form = reactive({
  prefix: settings.value?.prefix ?? '',
  quotesPrefix: settings.value?.quotesPrefix ?? '\\',
  starboardEmoji: settings.value?.starboardEmoji ?? '',
  starboardChannel: settings.value?.starboardChannel ?? null as string | null,
  starboardCount: settings.value?.starboardCount ?? 3 as number | null,
  proposalChannel: settings.value?.proposalChannel ?? null as string | null,
  voiceHubChannel: settings.value?.voiceHubChannel ?? null as string | null,
  voiceCategory: settings.value?.voiceCategory ?? null as string | null,
  voiceNameTemplate: settings.value?.voiceNameTemplate ?? '',
  voiceDefaultLimit: settings.value?.voiceDefaultLimit ?? null as number | null
})

const toOptions = (list: ChannelOption[] | undefined) =>
  (list ?? []).map(channel => ({ label: `# ${channel.name}`, value: channel.id }))

const textChannels = computed(() => toOptions(channelsData.value?.text))
const voiceChannels = computed(() => toOptions(channelsData.value?.voice))
const categories = computed(() => toOptions(channelsData.value?.categories))

const saving = ref(false)
const toast = useToast()

function errorText(exception: unknown): string {
  const err = exception as { data?: { statusMessage?: string, message?: string }, statusMessage?: string }
  return err.data?.statusMessage ?? err.data?.message ?? err.statusMessage ?? 'Неизвестная ошибка'
}

async function save() {
  saving.value = true
  try {
    const payload: GuildSettingsPatch = {
      prefix: form.prefix.trim() || null,
      quotesPrefix: form.quotesPrefix.trim() || '\\',
      starboardEmoji: form.starboardEmoji.trim() || null,
      starboardChannel: form.starboardChannel,
      starboardCount: form.starboardCount ?? 3,
      proposalChannel: form.proposalChannel,
      voiceHubChannel: form.voiceHubChannel,
      voiceCategory: form.voiceCategory,
      voiceNameTemplate: form.voiceNameTemplate.trim() || null,
      voiceDefaultLimit: form.voiceDefaultLimit
    }

    await $fetch(`/api/guilds/${id}/settings`, { method: 'PATCH', body: payload })

    toast.add({
      title: 'Настройки сохранены',
      icon: 'i-lucide-check',
      color: 'success'
    })
  } catch (exception) {
    toast.add({
      title: 'Не удалось сохранить',
      description: errorText(exception),
      icon: 'i-lucide-alert-triangle',
      color: 'error'
    })
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <UContainer class="py-8 space-y-6">
    <UAlert
      v-if="loadError"
      color="error"
      variant="subtle"
      icon="i-lucide-alert-triangle"
      title="Не удалось открыть сервер"
      :description="loadError"
    >
      <template #actions>
        <UButton
          to="/servers"
          label="К списку серверов"
          size="sm"
          color="error"
          variant="subtle"
        />
      </template>
    </UAlert>

    <template v-else-if="data">
      <UPageHeader
        :title="data.guild.name"
        description="Настройки бота DK61 на этом сервере. Изменения применяются сразу после сохранения."
      >
        <template #links>
          <UButton
            to="/servers"
            label="К серверам"
            icon="i-lucide-arrow-left"
            color="neutral"
            variant="ghost"
          />
          <UButton
            label="Сохранить"
            icon="i-lucide-save"
            :loading="saving"
            @click="save"
          />
        </template>
      </UPageHeader>

      <div class="grid gap-6 lg:grid-cols-2 items-start">
        <UCard>
          <template #header>
            <h2 class="font-semibold text-highlighted">
              Общие
            </h2>
            <p class="mt-1 text-sm text-muted">
              Префикс текстовых команд и префикс цитирования.
            </p>
          </template>

          <div class="space-y-4">
            <UFormField
              label="Префикс команд"
              description="Символ перед командой. Пусто — префикс по умолчанию (.)"
            >
              <UInput
                v-model="form.prefix"
                placeholder="."
                class="w-full"
              />
            </UFormField>

            <UFormField
              label="Префикс цитат"
              description="Символ для цитирования сообщений, обычно \\"
            >
              <UInput
                v-model="form.quotesPrefix"
                placeholder="\\"
                class="w-full"
              />
            </UFormField>
          </div>
        </UCard>

        <UCard>
          <template #header>
            <h2 class="font-semibold text-highlighted">
              Звёздный канал
            </h2>
            <p class="mt-1 text-sm text-muted">
              Сообщения с реакциями попадают в отдельный канал.
            </p>
          </template>

          <div class="space-y-4">
            <UFormField label="Эмодзи-реакция">
              <UInput
                v-model="form.starboardEmoji"
                placeholder="⭐"
                class="w-full"
              />
            </UFormField>

            <UFormField
              label="Канал"
              description="Куда публиковать звёздные сообщения"
            >
              <USelectMenu
                v-model="form.starboardChannel"
                :items="textChannels"
                value-key="value"
                placeholder="Не выбран"
                clear
                class="w-full"
              />
            </UFormField>

            <UFormField
              label="Порог реакций"
              description="Сколько звёзд нужно для публикации (1–1000)"
            >
              <UInputNumber
                v-model="form.starboardCount"
                :min="1"
                :max="1000"
                class="w-full"
              />
            </UFormField>
          </div>
        </UCard>

        <UCard>
          <template #header>
            <h2 class="font-semibold text-highlighted">
              Предложения
            </h2>
            <p class="mt-1 text-sm text-muted">
              Канал, куда бот отправляет предложения участников.
            </p>
          </template>

          <UFormField label="Канал предложений">
            <USelectMenu
              v-model="form.proposalChannel"
              :items="textChannels"
              value-key="value"
              placeholder="Не выбран"
              clear
              class="w-full"
            />
          </UFormField>
        </UCard>

        <UCard>
          <template #header>
            <h2 class="font-semibold text-highlighted">
              Временные голосовые
            </h2>
            <p class="mt-1 text-sm text-muted">
              Комната создаётся, когда участник заходит в канал-хаб.
            </p>
          </template>

          <div class="space-y-4">
            <UFormField
              label="Канал-хаб"
              description="Вход в этот голосовой канал создаёт личную комнату"
            >
              <USelectMenu
                v-model="form.voiceHubChannel"
                :items="voiceChannels"
                value-key="value"
                placeholder="Не выбран"
                clear
                class="w-full"
              />
            </UFormField>

            <UFormField
              label="Категория комнат"
              description="Где создавать временные комнаты"
            >
              <USelectMenu
                v-model="form.voiceCategory"
                :items="categories"
                value-key="value"
                placeholder="Не выбрана"
                clear
                class="w-full"
              />
            </UFormField>

            <UFormField
              label="Шаблон названия"
              description="Например: {user} — комната"
            >
              <UInput
                v-model="form.voiceNameTemplate"
                placeholder="{user}"
                class="w-full"
              />
            </UFormField>

            <UFormField
              label="Лимит участников по умолчанию"
              description="0 — без ограничения (0–99)"
            >
              <UInputNumber
                v-model="form.voiceDefaultLimit"
                :min="0"
                :max="99"
                class="w-full"
              />
            </UFormField>
          </div>
        </UCard>
      </div>

      <div class="flex justify-end">
        <UButton
          label="Сохранить изменения"
          icon="i-lucide-save"
          size="lg"
          :loading="saving"
          @click="save"
        />
      </div>
    </template>
  </UContainer>
</template>
