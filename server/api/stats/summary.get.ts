/**
 * Сводка по всем серверам, где пользователь админ.
 * Список серверов берём из сессии — бот сам отбросит те, где его нет.
 */
export default defineEventHandler(async (event) => {
  const session = await requireUser(event)
  const guildIds = (session.data.guilds ?? []).map(guild => guild.id)

  if (guildIds.length === 0) {
    return {
      totals: { guilds: 0, members: 0, commands: 0, activeUsers: 0, lastInteractionAt: null },
      guilds: [],
      activity: { daily: [], topCommands: [] }
    }
  }

  return await botApi(event, '/bot/stats/summary', {
    query: { guildIds: guildIds.join(',') }
  })
})
