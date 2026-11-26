/** Общие типы дашборда: используются и на сервере, и в браузере. */

export interface DiscordUser {
  id: string
  username: string
  globalName: string | null
  avatar: string | null
}

export interface ManageableGuild {
  id: string
  name: string
  icon: string | null
  owner: boolean
}

export interface GuildCard extends ManageableGuild {
  iconUrl: string | null
}

export interface AuthSession {
  user?: DiscordUser
  guilds?: ManageableGuild[]
  /** Владелец или разработчик бота — видит статистику по всем серверам. */
  isDev?: boolean
  oauthState?: string
  /** code_verifier для PKCE, живёт между редиректом на Discord и возвратом. */
  oauthVerifier?: string
}

export interface GuildSettings {
  id: string
  prefix: string | null
  quotesPrefix: string
  starboardEmoji: string | null
  starboardChannel: string | null
  starboardCount: number
  proposalChannel: string | null
  voiceHubChannel: string | null
  voiceCategory: string | null
  voiceNameTemplate: string | null
  voiceDefaultLimit: number | null
}

export interface GuildInfo {
  id: string
  name: string
  icon: string | null
  memberCount?: number
}

export interface GuildSettingsResponse {
  guild: GuildInfo
  settings: GuildSettings
}

export interface ChannelOption {
  id: string
  name: string
  parentId: string | null
  position: number
}

export interface GuildChannels {
  text: ChannelOption[]
  voice: ChannelOption[]
  categories: ChannelOption[]
}

/** Поля, которые страница настроек отправляет в API. */
export type GuildSettingsPatch = Partial<Omit<GuildSettings, 'id'>>
