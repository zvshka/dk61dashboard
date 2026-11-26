/**
 * Статистика по ВСЕМ серверам бота. Доступна только владельцу/разработчику:
 * проверка идёт по флагу isDev, который сервер получил у самого бота при входе.
 */
export default defineEventHandler(async (event) => {
  await requireDev(event)

  return await botApi(event, '/bot/stats/summary')
})
