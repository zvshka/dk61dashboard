/** Настройки одного сервера: читаем из бота после проверки прав. */
export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Не указан сервер' })
  }

  await requireGuildAccess(event, id)

  return await botApi(event, `/bot/guilds/${id}/settings`)
})
