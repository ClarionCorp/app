import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { MatchPlayer, TimelineEntry } from "../../types/ue4ss";
import { Nameplate, QueueStates } from "../../types/database";
import { PlayerProfile, PreferredDataSources, QueueCounts, ReleaseChannel } from "../../types/appAPI";
import { ProminentChar } from "../utilities/players";
import { PlayerSeason, Playstyle, SmurfConfidence } from "../../types/clarion";
import { OdyRegion } from "../objects/regions";

// Only one row that stores basic app settings
export const appSettings = sqliteTable("appSettings", {
  id: integer("id").primaryKey(),
  lastLoadedVersion: text("lastLoadedVersion"), // so we can auto run checks/patches on new versions
  seenWelcome: integer("seenWelcome", { mode: "boolean" }).notNull().default(false), // going to the leave this one up here
  gameDirectory: text("gameDirectory"),
  drpcEnabled: integer("drpcEnabled", { mode: "boolean" }).notNull().default(true),
  notifyQueuePop: integer("notifyQueuePop", { mode: "boolean" }).notNull().default(false), // i don't want to annoy anyone :P
  queuePopVol: integer("queuePopVol").notNull().default(50),
  queuePopType: text("queuePopType").notNull().default("Ai.Mi"),
  exitOnGameClose: integer("exitOnGameClose", { mode: "boolean" }).notNull().default(false),
  sendMatchData: integer("sendMatchData", { mode: "boolean" }).notNull().default(false),
  prefDataSource: text("prefDataSource").$type<PreferredDataSources>().default('ClarionCorp'),
  openGameWithApp: integer("openGameWithApp", { mode: "boolean" }).notNull().default(false),
  releaseChannel: text("releaseChannel").$type<ReleaseChannel>().notNull().default('Stable'),
  nameplateTransparency: integer("nameplateTransparency").notNull().default(50),
  useCustomCharArt: integer("useCustomCharArt", { mode: "boolean" }).notNull().default(true),
  compactMode: integer("compactMode", { mode: "boolean" }).notNull().default(false),
  acceptedPrivacy: integer("acceptedPrivacy", { mode: "boolean" }).notNull().default(false), // privacy policy, dictates seeing new startup
  createdAt: integer("created_at", { mode: "timestamp" }),
});

// Keep track of which dialogues have been shown to the user
// The existence of an entry here means that it has been shown
export const seenDialogues = sqliteTable("seenDialogues", {
  id: text("id").primaryKey().notNull().unique(), // e.g. 'DISCORD_CTA'
  count: integer("count").notNull().default(1), // in case we need to keep track
  updatedAt: integer("updated_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" }),
});

// Only one row that stores basic, refetchable user data
export const user = sqliteTable("user", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").notNull(),
  playerId: text("player_id").notNull(),
  emoticonId: text("emoticon_id").notNull(),
  nameplateId: text("nameplate_id").notNull(),
  titleId: text("title_id").notNull(),
  tags: text("tags", { mode: "json" }).$type<string[]>().notNull().default([]),
  masteryLevel: integer("mastery_level").notNull(),
  playerStatus: text("player_status").notNull(),
  displayNameStatus: text("display_name_status").notNull(),
  lastDisplayNameChangeTimestamp: integer("last_display_name_change_timestamp", { mode: "timestamp" }),
  matchmakingRegion: text("matchmaking_region").$type<OdyRegion>().notNull(),
  gameLiftRegionUrls: text("gamelift_region_urls", { mode: "json" }).$type<{ region: string; url: string }[]>().notNull().default([]),
  discordId: text("discord_id"), // nullable, no connection = null
  rating: integer("rating"),
  region: text("region"), // grabbed from logs
  active: integer("active", { mode: "boolean" }).notNull().default(false),
  nameHistory: text("name_history", { mode: "json" }).$type<string[]>().notNull().default([]),
});

// Only one row that stores basic, refetchable auth tokens
export const auth = sqliteTable("auth", {
  id: integer("id").primaryKey(),
  odyJwt: text("odyJwt").notNull(),
  odyRft: text("odyRft").notNull(),
  ccJwt: text("ccJwt"),
  appId: text("appId").notNull().$defaultFn(() => crypto.randomUUID()),
  pat: text("pat"),
  playerId: text("playerId"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

// Saves data sent from GameStateMod (one row)
export const currentMatch = sqliteTable("currentMatch", {
  id: integer("id").primaryKey(),
  gameState: text("gameState"),
  map: text("map"),
  queue: text("queue"), // id, must be translated before use
  queueState: text("queueState").$type<QueueStates>(), // Idle, FoundMatch, InGame, etc.
  partySize: integer("partySize").notNull().default(0),
  teamNum: integer("teamNum").$type<1 | 2>(),
  trainings: text("trainings", { mode: "json" }).$type<string[]>().notNull().default([]),
  bans: text("bans", { mode: "json" }).$type<string[]>().notNull().default([]),
  timeline: text("timeline", { mode: 'json' }).$type<TimelineEntry[]>().notNull().default([]),

  teamOnePts: integer("teamOnePts"),
  teamTwoPts: integer("teamTwoPts"),
  teamOneSets: integer("teamOneSets"),
  teamTwoSets: integer("teamTwoSets"),

  startedAt: integer("startedAt", { mode: "timestamp" }),
  queuedAt: integer("queuedAt", { mode: "timestamp" }),
});

// Saves data sent from PlayerFinderMod (multi-row)
export const matchPlayers = sqliteTable("matchPlayers", {
  username: text("username").notNull().unique().primaryKey(),
  playerId: text("playerId").unique().notNull(),
  tags: text("tags", { mode: "json" }).$type<string[]>().notNull().default([]),
  teamNum: integer("teamNum").$type<1 | 2>(), // can be null if not on a team yet
  role: text("role").$type<'Forward' | 'Goalie'>(),
  charName: text("charName"),
  charId: text("charId"),
  rating: integer("rating"),
  peakRating: text("peakRating", { mode: "json" }).$type<PlayerSeason>(),
  accLevel: integer("accLevel"),
  isMe: integer("isMe", { mode: "boolean" }).notNull().default(false), // might go unused
  xp: integer("xp").default(0),
  gainedXp: integer("gainedXp").default(0), // intermissionXp
  xpGoals: text("xpGoals", { mode: "json" }).$type<number[]>().notNull().default([]),
  ping: integer("ping").default(0),
  trainings: text("trainings", { mode: "json" }).$type<string[]>().notNull().default([]),
  favChar: text("favChar", { mode: "json" }).$type<ProminentChar[]>().notNull().default([]), // most games played
  bestChar: text("bestChar", { mode: "json" }).$type<ProminentChar[]>().notNull().default([]), // highest WR
  normWR: real("normWR"),
  rankedWR: real("rankedWR"),
  normGames: integer("normGames"),
  rankedGames: integer("rankedGames"),
  playstyle: text("playstyle", { mode: "json" }).$type<Playstyle>(),
  knockouts: integer("knockouts"),
  smurfProbability: text("smurfProbability").$type<SmurfConfidence>().notNull().default('none'),
  queueMates: text("queueMates", { mode: "json" }).$type<string[]>().notNull().default([]),
  nameplate: text("nameplate", { mode: "json" }).$type<Nameplate>(),
  profile: text("profile", { mode: "json" }).$type<PlayerProfile>(),
  online: integer("online", { mode: "boolean" }).notNull().default(false),
});

// Basic list of previous matches for local match history
export const matchHistory = sqliteTable("matchHistory", {
  id: integer("id").primaryKey({ autoIncrement: true }),

  mapId: text("mapId").notNull(),
  duration: integer("duration").notNull(),
  queue: text("queue").notNull(),
  bans: text("bans", { mode: "json" }).$type<string[]>().notNull().default([]),
  playerId: text("playerId"), // null will just show regardless of filter

  players: text("players", { mode: 'json' }).$type<MatchPlayer[]>().notNull().default([]),
  timeline: text("timeline", { mode: 'json' }).$type<TimelineEntry[]>().notNull().default([]),

  t1_pts: integer("t1_pts").notNull().default(0),
  t2_pts: integer("t2_pts").notNull().default(0),
  t1_sets: integer("t1_sets").notNull().default(0),
  t2_sets: integer("t2_sets").notNull().default(0),
  myTeam: integer("myTeam").notNull(), // just easier than pathing thru players
  wonGame: integer("wonGame", { mode: "boolean" }).notNull(),

  validated: integer("validated", { mode: "boolean" }).notNull().default(false), // skips checking if already validated
  createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
});

// A one-line table for keeping track of custom lobby data
export const customLobby = sqliteTable("customLobby", {
  id: integer("id").primaryKey(),
  lobbyName: text("lobbyName"),
  lobbyId: text("lobbyId"),
  private: integer("private", { mode: "boolean" }).notNull().default(false),
  serverIds: text("serverIds").$type<string[]>(),
  region: text("region"),
  appBlocked: integer("appBlocked", { mode: "boolean" }).notNull().default(false),
  maxMembers: integer("maxMembers").notNull().default(0),
  memberCount: integer("memberCount").notNull().default(0),

  lastUpdated: integer("lastUpdated", { mode: "timestamp" }),
});


// Keeps track of each playing session you have (4h one day, 2h the next, etc.)
export const gameSessions = sqliteTable("gameSessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  startedAt: integer("startedAt", { mode: "timestamp" }),
  lastUpdated: integer("lastUpdated", { mode: "timestamp" }),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  playerId: text("playerId"),

  endOfMatchLPs: text("endOfMatchLPs", { mode: "json" }).$type<number[]>().notNull().default([]),
  matchHistories: text("matchHistories", { mode: "json" }).$type<number[]>().notNull().default([]), // match history IDs for this session
});


// A one-line table for keeping a basic cache of online player count data
export const onlinePlayers = sqliteTable("onlinePlayers", {
  id: integer("id").primaryKey(),
  total: integer("total").notNull().default(0),
  in_game: integer("in_game").notNull().default(0),
  idling: integer("idling").notNull().default(0),
  seen: integer("seen").notNull().default(0),
  queues: text("queues", { mode: "json" }).$type<QueueCounts[]>().notNull().default([]),

  lastUpdated: integer("lastUpdated", { mode: "timestamp" }),
});


// This keeps track of every time the system flagged the player as dodging a game
export const queueDodges = sqliteTable("queueDodges", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  version: integer("version"), // technically nullable, but should be incremented if detection proc. changes
  queue: text("queue"),
  createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
});