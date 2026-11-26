/**
 * Внутренняя страница только для разработчика: серверный роут всё равно вернёт 403.
 */
export default defineNuxtRouteMiddleware(() => {
  const { isDev } = useAuth()

  if (!isDev.value) {
    return navigateTo('/stats')
  }
})
