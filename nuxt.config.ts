// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/ui'
  ],

  devtools: {
    enabled: true
  },

  css: ['~/assets/css/main.css'],

  ui: {
    eslint: {
      rules: {
        'no-unknown-classes': 'error',
        'no-conflicting-classes': 'error',
        'no-palette-colors': 'error'
      }
    }
  },

  // Секреты живут только на сервере: сюда значения попадают из .env
  // (NUXT_DISCORD_CLIENT_ID, NUXT_DISCORD_CLIENT_SECRET и т.д.).
  runtimeConfig: {
    discordClientId: '',
    discordClientSecret: '',
    // Пусто — адрес колбэка вычисляется из запроса (localhost или боевой домен).
    discordRedirectUri: '',
    sessionPassword: '',
    botApiUrl: 'http://localhost:4000',
    botApiToken: '',
    // Client ID не секретный — нужен браузеру для ссылки-приглашения бота.
    public: {
      discordClientId: ''
    }
  },

  compatibilityDate: '2026-06-30',

  eslint: {
    config: {
      stylistic: {
        commaDangle: 'never',
        braceStyle: '1tbs'
      }
    }
  }
})
