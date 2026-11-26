/**
 * Начало входа: генерируем state, кладём его в сессию и уводим пользователя на Discord.
 */
export default defineEventHandler(async (event) => {
  if (!isDiscordConfigured(event)) {
    return sendRedirect(event, '/login?error=not_configured')
  }

  const session = await getAuthSession(event)
  const state = globalThis.crypto.randomUUID()
  await session.update({ oauthState: state })

  return sendRedirect(event, buildAuthorizeUrl(event, state))
})
