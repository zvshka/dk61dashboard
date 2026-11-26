export default defineEventHandler(async (event) => {
  await clearSession(event, useSessionConfig(event))
  return { ok: true }
})
