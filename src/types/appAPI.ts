// This refers to the Ai.Mi App API at https://api.aimis.app.

import { AppAPIRegion } from "../core/objects/regions"
import { PlaystyleEnum } from "../core/overlay";
import { Map } from "./clarion";
import { GithubRelease } from "./github"

// POST /v3/online
// Just returns the same as GETOnlinePlayersV3

// GET /v3/online
export type GETOnlinePlayersV3 = {
  regions: Record<AppAPIRegion, OnlineObjectV3>,
};

export type QueueCounts = {
  queueId: string,
  count: number,
};

export type OnlineObjectV3 = {
  total: number,
  in_game: number,
  idling: number,
  queuing: number,
  seen: number,
  queues: QueueCounts[],
};

// /v3/online/history
export type HistoryPoint = Omit<OnlineObjectV3, 'queues'> & { at: Date };

export type OnlineHistoryV3 = {
  regions: Record<AppAPIRegion, HistoryPoint[]>,
  current?: Record<AppAPIRegion, OnlineObjectV3> | null,
};


// /v1/matches
export type POSTMatchHistoryV1 = {
  mapId: string,
  queue: string, // English names, like "Ranked"
  result: 'VICTORY' | 'DEFEAT' | 'DRAW',
  duration: number, // in seconds
  bans: string[], // unused for now, just leave blank
  avgRating: number,

  playerId: string,
  username: string,
  players: POSTMatchHistoryPlayerV1[],

  t1_sets: number,
  t2_sets: number,
  t1_pts: number,
  t2_pts: number,
  myTeam: number,

  timeline?: {
    when: Date,
    event: string,
    team?: 1 | 2
  }[],

  region: AppAPIRegion,
  playedAt: number,
}

export type POSTMatchHistoryPlayerV1 = {
  playerId: string | null,
  username: string,
  teamNum: 1 | 2,
  
  characterId: string, // CD_ShieldUser
  role: 'Forward' | 'Goalie',
  trainings: string[], // training IDs only
  level: number,
  assists: number,
  scores: number,
  saves: number,
  knockouts: number,
  damage: number,
  shots: number,
  redirects: number,
  orbs: number,
  mvp: boolean,
  rating: number,
}

// /v1/player/:username/teammates
export type PairedPlayersV1 = {
  username: string,
  queuemates: string[],
  updatedAt: Date,
  createdAt: Date
}

// /v1/maps
export type DetailedMap = Map & {
  topBans: {
    characterId: string,
    count: number
  }[],
}

export type CombinedMaps = {
  active: DetailedMap[],
  all: Map[]
}

// /v1/profile/:playerId
export type PATCHPlayerProfile = {
  favoriteMapId: string | null;
  favoritePlaystyle: PlaystyleEnum[];
  commonBansById: string[];
};

export type PlayerProfile = PATCHPlayerProfile & {
  playerId: string, // just the same thing back
  donator: boolean, // future use
  updatedAt: Date | null,
  createdAt?: Date,
}


// /v1/updates
export type VersionCheck = {
  updateAvailable: boolean,
  latest: string, // tag/version name
  release?: GithubRelease
}

export type PreferredDataSources = 'ClarionCorp' | 'Cached' | 'Odyssey';
export const PreferredDataSources = ['ClarionCorp', 'Cached', 'Odyssey'];

export type ReleaseChannel = 'Stable' | 'Beta';
export const ReleaseChannel = ['Stable', 'Beta'];


// /v1/legal/...
export type InlineText = string
export type PolicySource = "remote" | "bundled"

export type PolicyBlock =
  | { type: "paragraph"; text: InlineText }
  | { type: "list"; ordered?: boolean; items: InlineText[] }
  | { type: "table"; columns: string[]; rows: InlineText[][] }
  | { type: "callout"; tone: "info" | "warning"; text: InlineText }

export interface PolicySection {
  id: string
  title: string
  blocks: PolicyBlock[]
}

export interface PolicyDocument {
  id: "privacy" | "terms"
  version: number
  effectiveDate: string
  requiresReaccept: boolean
  changeSummary?: string
  contact: { email: string; discord: string }
  sections: PolicySection[]
}


/** What GET /v1/alerts returns as an array */
export type GlobalAlert = {
  type: 'DIALOGUE', // make sure this is synced and setup with the enum
  severity: 'INFO' | 'NOTICE' | 'SUCCESS' | 'WARNING' | 'DANGER' | 'CRITICAL',
  title: string | null,
  content: string,
  icon: string, // full, remote URL of the image
  updatedAt: Date | null,
  createdAt: Date,
}