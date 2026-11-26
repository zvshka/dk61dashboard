import type { H3Event } from 'h3'

interface BotRequestOptions {
  method?: 'GET' | 'PATCH' | 'POST' | 'DELETE'
  body?: Record<string, unknown>
  query?: Record<string, string>
}

/**
 * Запрос к API бота. Токен подставляется на сервере Nuxt и никогда не уходит в браузер.
 * Ошибки бота транслируются в 400/404, недоступность — в 502.
 */
export async function botApi<T>(event: H3Event, path: string, options: BotRequestOptions = {}): Promise<T> {
  const config = useRuntimeConfig(event)
  if (!config.botApiUrl || !config.botApiToken) {
    throw createError({
      statusCode: 500,
      statusMessage: 'API бота не настроено (NUXT_BOT_API_URL / NUXT_BOT_API_TOKEN)'
    })
  }

  try {
    return await $fetch<T>(path, {
      baseURL: config.botApiUrl,
      method: options.method ?? 'GET',
      body: options.body,
      query: options.query,
      headers: { Authorization: `Bearer ${config.botApiToken}` },
      timeout: 15_000
    })
  } catch (error) {
    const status = (error as { response?: { status?: number } }).response?.status ?? 502
    const data = (error as { data?: { message?: string } }).data
    const message = data?.message ?? 'Сервис бота недоступен'

    console.error(`[bot-api] ${options.method ?? 'GET'} ${path} -> ${status}: ${message}`)

    throw createError({
      statusCode: status === 400 || status === 404 ? status : 502,
      statusMessage: message
    })
  }
}
