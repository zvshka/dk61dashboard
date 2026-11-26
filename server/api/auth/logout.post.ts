/** Выход: стираем подписанную cookie сессии. */
export default defineEventHandler(async (event) => {
  await clearSession(event, useSessionConfig(event))
  return { ok: true }
})
