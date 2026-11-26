/**
 * Конфиг PM2 для дашборда.
 *
 *   pm2 start ecosystem.config.cjs
 *
 * Секреты не хранятся здесь: они лежат в .env и подхватываются node'ом
 * через --env-file (Node 20.6+, у нас 24). После правки .env достаточно
 * `pm2 restart dk61-dashboard`.
 */
module.exports = {
  apps: [
    {
      name: 'dk61-dashboard',
      script: '.output/server/index.mjs',
      cwd: __dirname,
      node_args: '--env-file=.env',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
        // Слушаем только localhost: наружу отдаём через nginx/caddy с TLS.
        // Без HTTPS не заработает вход: cookie сессии ставится с флагом Secure.
        HOST: '127.0.0.1'
      },
      instances: 1,
      // Сессия — подписанная cookie без серверного хранилища, поэтому кластер
      // тоже возможен, но одной копии для этого дашборда более чем достаточно.
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '512M',
      time: true
    }
  ]
}
