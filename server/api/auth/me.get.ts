/** Текущий пользователь и признак «разработчик» — для страниц и middleware. */
export default defineEventHandler(async (event) => {
  const session = await getAuthSession(event)
  const user = session.data.user

  // Сессии, созданные до появления флага, досчитываем на лету и сохраняем.
  let isDev = session.data.isDev
  if (user && isDev === undefined) {
    isDev = await botApi<boolean>(event, `/bot/devs/${user.id}`).catch(() => false)
    await session.update({ isDev })
  }

  return {
    user: user ?? null,
    isDev: isDev ?? false
  }
})
