/** Поля, которые дашборд имеет право менять. Всё остальное отбрасываем. */
const EDITABLE_KEYS = [
  'prefix',
  'quotesPrefix',
  'starboardEmoji',
  'starboardChannel',
  'starboardCount',
  'proposalChannel',
  'voiceHubChannel',
  'voiceCategory',
  'voiceNameTemplate',
  'voiceDefaultLimit'
] as const

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Не указан сервер' })
  }

  await requireGuildAccess(event, id)

  const body = await readBody<Record<string, unknown>>(event)
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw createError({ statusCode: 400, statusMessage: 'Тело запроса должно быть объектом' })
  }

  const payload: Record<string, unknown> = {}
  for (const key of EDITABLE_KEYS) {
    if (key in body) {
      payload[key] = body[key]
    }
  }

  if (Object.keys(payload).length === 0) {
    throw createError({ statusCode: 400, statusMessage: 'Нет полей для сохранения' })
  }

  return await botApi(event, `/bot/guilds/${id}/settings`, { method: 'PATCH', body: payload })
})
