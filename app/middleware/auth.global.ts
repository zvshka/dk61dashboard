/**
 * Все страницы, кроме /login, требуют входа через Discord.
 * Проверка здесь — только для удобства навигации: настоящая защита живёт
 * на сервере, в server/api/*, где проверяется подписанная сессия.
 */
export default defineNuxtRouteMiddleware((to) => {
  const { loggedIn } = useAuth()

  if (!loggedIn.value && to.path !== '/login') {
    return navigateTo('/login')
  }

  if (loggedIn.value && to.path === '/login') {
    return navigateTo('/servers')
  }
})
