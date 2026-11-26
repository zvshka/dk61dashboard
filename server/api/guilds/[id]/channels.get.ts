/** Каналы и категории сервера — для выпадающих списков на странице настроек. */
export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Не указан сервер' })
  }

  await requireGuildAccess(event, id)

  return await botApi(event, `/bot/guilds/${id}/channels`)
})
