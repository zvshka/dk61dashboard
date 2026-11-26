/** Типы статистики: форматы совпадают с ответами API бота. */

export interface DailyPoint {
  /** ISO-дата вида 2026-11-26 */
  date: string
  count: number
}

export interface TopCommand {
  name: string
  count: number
}

export interface GuildStats {
  guild: {
    id: string
    name: string
    icon: string | null
    memberCount: number
    channelCount: number
    roleCount: number
    boostLevel: number
    boostCount: number
    createdAt: string
    settingsUpdatedAt: string | null
  }
  activity: {
    commandsTotal: number
    lastInteractionAt: string | null
    daily: DailyPoint[]
    topCommands: TopCommand[]
  }
  content: {
    tempVoiceRooms: number
    voiceProfiles: number
    starredMessages: number
    proposals: number
    welcomeImages: number
    welcomeMessages: number
    pingAnswers: number
  }
}

export interface SummaryGuild {
  id: string
  name: string
  icon: string | null
  memberCount: number
  commands: number
}

export interface SummaryStats {
  totals: {
    guilds: number
    members: number
    commands: number
    activeUsers: number
    lastInteractionAt: string | null
  }
  guilds: SummaryGuild[]
  activity: {
    daily: DailyPoint[]
    topCommands: TopCommand[]
  }
}
