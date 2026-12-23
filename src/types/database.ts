import { appSettings, auth, currentMatch, customLobby, gameSessions, matchHistory, matchPlayers, queueDodges, user } from "../core/database/schema";

export type UserTable = typeof user.$inferSelect;
export type AuthTable = typeof auth.$inferSelect;
export type CurrentMatchTable = typeof currentMatch.$inferSelect;
export type MatchPlayersTable = typeof matchPlayers.$inferSelect;
export type MatchHistoryTable = typeof matchHistory.$inferSelect;
export type CustomLobbyTable = typeof customLobby.$inferSelect;
export type GameSessionsTable = typeof gameSessions.$inferSelect;
export type AppSettingsTable = typeof appSettings.$inferSelect;
export type DodgesTable = typeof queueDodges.$inferSelect;

export type QueueStates = 'Unknown' | 'Idle' | 'Queued' | 'FoundMatch' | 'StartingGame' | 'InGame' | 'EMatchmakingStateV2_MAX';

export type Nameplate = {
  nameplateId: string,
  nameplateUrl: string,
}