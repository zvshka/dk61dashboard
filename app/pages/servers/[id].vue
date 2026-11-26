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

/** Приводим форму к виду, который принимает API. */
function toPayload(): GuildSettingsPatch {
  return {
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
}

/** Состояние, которое сейчас лежит на сервере: с ним сравниваем форму. */
const savedState = ref<GuildSettingsPatch>(toPayload())

const saveStatus = ref<'idle' | 'pending' | 'saving' | 'saved' | 'error'>('idle')
const saveError = ref<string | null>(null)
const lastSavedAt = ref<Date | null>(null)

/** Только изменённые поля — лишнего в базу не отправляем. */
const changedPatch = computed<GuildSettingsPatch>(() => {
  const current = toPayload()
  const patch: Record<string, unknown> = {}

  for (const key of Object.keys(current) as (keyof GuildSettingsPatch)[]) {
    if (JSON.stringify(current[key]) !== JSON.stringify(savedState.value[key])) {
      patch[key] = current[key]
    }
  }

  return patch as GuildSettingsPatch
})

const hasChanges = computed(() => Object.keys(changedPatch.value).length > 0)

let debounceTimer: ReturnType<typeof setTimeout> | null = null
let saveInFlight = false
let resaveNeeded = false

function errorText(exception: unknown): string {
  const err = exception as { data?: { statusMessage?: string, message?: string }, statusMessage?: string }
  return err.data?.statusMessage ?? err.data?.message ?? err.statusMessage ?? 'Неизвестная ошибка'
}

async function save() {
  // Ручное сохранение отменяет отложенное, иначе таймер дёрнет save() ещё раз.
  if (debounceTimer) {
    clearTimeout(debounceTimer)
    debounceTimer = null
  }

  if (saveInFlight) {
    resaveNeeded = true
    return
  }
  if (!hasChanges.value) {
    if (saveStatus.value === 'pending') {
      saveStatus.value = 'idle'
    }
    return
  }

  const patch = changedPatch.value
  saveInFlight = true
  saveStatus.value = 'saving'
  saveError.value = null

  try {
    await $fetch(`/api/guilds/${id}/settings`, { method: 'PATCH', body: patch })

    savedState.value = { ...savedState.value, ...patch }
    lastSavedAt.value = new Date()
    saveStatus.value = 'saved'
  } catch (exception) {
    saveStatus.value = 'error'
    saveError.value = errorText(exception)
  } finally {
    saveInFlight = false

    // Пока шёл запрос, пользователь мог изменить что-то ещё.
    if (resaveNeeded) {
      resaveNeeded = false
      scheduleSave(0)
    } else if (hasChanges.value && saveStatus.value !== 'error') {
      scheduleSave()
    }
  }
}

/** Небольшая пауза, чтобы не отправлять запрос на каждое нажатие клавиши. */
function scheduleSave(delay = 700) {
  if (debounceTimer) clearTimeout(debounceTimer)

  saveStatus.value = 'pending'
  debounceTimer = setTimeout(() => {
    debounceTimer = null
    void save()
  }, delay)
}

watch(form, () => {
  if (!hasChanges.value) {
    saveStatus.value = 'idle'
    return
  }

  saveError.value = null
  scheduleSave()
}, { deep: true })

const statusText = computed(() => {
  switch (saveStatus.value) {
    case 'saving': return 'Сохранение…'
    case 'pending': return 'Есть несохранённые изменения'
    case 'error': return saveError.value ?? 'Не удалось сохранить'
    case 'saved': return lastSavedAt.value ? `Сохранено в ${lastSavedAt.value.toLocaleTimeString('ru-RU')}` : 'Сохранено'
    default: return 'Изменения сохраняются автоматически'
  }
})

const statusColor = computed(() => {
  if (saveStatus.value === 'error') return 'text-error'
  if (saveStatus.value === 'saved') return 'text-success'
  return 'text-muted'
})

const statusIcon = computed(() => {
  switch (saveStatus.value) {
    case 'saving': return 'i-lucide-loader-circle'
    case 'error': return 'i-lucide-alert-triangle'
    case 'saved': return 'i-lucide-check'
    default: return 'i-lucide-cloud'
  }
})

const toOptions = (list: ChannelOption[] | undefined) =>
  (list ?? []).map(channel => ({ label: `# ${channel.name}`, value: channel.id }))

const textChannels = computed(() => toOptions(channelsData.value?.text))
const voiceChannels = computed(() => toOptions(channelsData.value?.voice))
const categories = computed(() => toOptions(channelsData.value?.categories))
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
        description="Настройки бота DK61 на этом сервере. Всё сохраняется само — отдельная кнопка не нужна."
      >
        <template #links>
          <span
            class="inline-flex items-center gap-1.5 text-sm"
            :class="statusColor"
          >
            <UIcon
              :name="statusIcon"
              class="size-4"
              :class="saveStatus === 'saving' && 'animate-spin'"
            />
            {{ statusText }}
          </span>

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
            color="neutral"
            variant="subtle"
            :loading="saveStatus === 'saving'"
            :disabled="!hasChanges"
            @click="save()"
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
    </template>
  </UContainer>
</template>
