interface BotGuild {
  discord: { id: string, name: string, iconURL: string | null }
  database: { id: string } | null
}

/**
 * Серверы, где пользователь админ И где уже есть бот.
 * Список бота берём у самого бота — так дашборд не покажет сервер,
 * на который бота не приглашали.
 */
export default defineEventHandler(async (event) => {
  const session = await requireUser(event)
  const botGuilds = await botApi<BotGuild[]>(event, '/bot/guilds')
  const botGuildIds = new Set(botGuilds.map(guild => guild.discord.id))

  const guilds = (session.data.guilds ?? [])
    .filter(guild => botGuildIds.has(guild.id))
    .map(guild => ({
      ...guild,
      iconUrl: guild.icon
        ? `https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.png?size=128`
        : null
    }))

  return { guilds }
})
