/**
 * Начало входа: state и PKCE-verifier кладём в сессию, пользователя уводим на Discord.
 */
export default defineEventHandler(async (event) => {
  if (!isDiscordConfigured(event)) {
    return sendRedirect(event, '/login?error=not_configured')
  }

  const session = await getAuthSession(event)
  const state = globalThis.crypto.randomUUID()
  const { verifier, challenge } = await createPkcePair()

  await session.update({ oauthState: state, oauthVerifier: verifier })

  return sendRedirect(event, buildAuthorizeUrl(event, state, challenge))
})
