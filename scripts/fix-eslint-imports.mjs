// Обход бага в связке @nuxt/eslint + @nuxt/ui на Windows.
//
// Nuxt UI просит генератор конфига импортировать свой eslint-модуль, а генератор
// подставляет путь как есть: "E:/WebstormProjects/...". Node считает такие строки
// URL-адресами, видит схему "e:" и падает с ERR_UNSUPPORTED_ESM_URL_SCHEME.
// Правильный вид для Windows — "file:///E:/...". Добавляем её перед запуском ESLint.
//
// Файл .nuxt/eslint.config.mjs генерируется заново при каждом `nuxt prepare`/`nuxt dev`,
// поэтому скрипт запускается каждый раз перед линтом. Когда баг исправят в библиотеке,
// скрипт и строку в package.json можно будет удалить.

import { readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const configFile = '.nuxt/eslint.config.mjs'

let source
try {
  source = await readFile(configFile, 'utf8')
} catch {
  console.log(`eslint: ${configFile} ещё не создан, исправлять нечего`)
  process.exit(0)
}

// Ищем import ... from '<буква диска>:<путь>' и заменяем на file:// URL.
const fixed = source.replace(
  /(from\s+['"])([A-Za-z]:[\\/][^'"]*)(['"])/g,
  (_, before, path, after) => before + pathToFileURL(path).href + after
)

if (fixed === source) {
  console.log('eslint: пути в конфиге уже корректные')
} else {
  try {
    await writeFile(configFile, fixed)
    console.log('eslint: путь к @nuxt/ui/eslint исправлен на file://')
  } catch (error) {
    // Не роняем весь `pnpm lint` из-за этого: ESLint ниже сам скажет, что не так.
    console.error(`eslint: не удалось обновить ${configFile} (${error.code}) — проверьте права на папку .nuxt`)
  }
}
