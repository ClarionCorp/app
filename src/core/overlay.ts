import { getCurrentMatch, getMatchPlayers, getUser } from "./database/queries";
import { getQueueObjectFromID } from "./objects/queues";
import { PlaystyleType } from "../types/clarion";
import { TimelineEntry } from "../types/ue4ss";

// Matches what AppAPI expects
export type POSTLiveMatchV1 = {
  username: string,
  gameState: string | null,
  map: string | null, // id (GMD_)
  queue: string, // human-readable name
  queueState: string | null,
  partySize: number,
  teamNumber: 1 | 2,
  seenTrainings: string[],
  bans: string[],
  teamOnePts: number,
  teamTwoPts: number,
  teamOneSets: number,
  teamTwoSets: number,
  timeline: TimelineEntry[],
  players: LiveMatchPlayer[],
  startedAt: Date,
}

// Matches what AppAPI expects
export type PlaystyleEnum =
  | 'BRAWLER'
  | 'MIDFIELDER'
  | 'HARD_FORWARD'
  | 'OFFENSIVE_GOALIE'
  | 'DEFENSIVE_GOALIE'
  | 'GENERIC_GOALIE'
  | 'GENERIC_FORWARD';

export const playstyleToEnum: Record<PlaystyleType, PlaystyleEnum> = {
  'Brawler': 'BRAWLER',
  'Midfielder': 'MIDFIELDER',
  'Hard Forward': 'HARD_FORWARD',
  'Offensive Goalie': 'OFFENSIVE_GOALIE',
  'Defensive Goalie': 'DEFENSIVE_GOALIE',
  'Generic Goalie': 'GENERIC_GOALIE',
  'Generic Forward': 'GENERIC_FORWARD',
};

export type LiveMatchPlayer = {
  username: string,
  playerId: string,
  teamNumber: 1 | 2,
  role: 'Forward' | 'Goalie',
  charName: string, // human-readable name
  characterId: string,
  rating: number, // 0 if failed to fetch
  isMe: boolean,
  totalXp: number,
  gainedXp: number, // gained since last intermission
  xpGoals: number[], // gain history between goals
  ping?: number,
  trainings: string[], // ids
  playingFavChar: boolean,
  playingMainChar: boolean,
  winrate: number,
  games: number,
  playstyle: PlaystyleEnum,
}

export async function formatLiveMatchInfo(): Promise<POSTLiveMatchV1 | null> {
  const currentMatch = await getCurrentMatch();
  const matchPlayers = await getMatchPlayers();
  if (matchPlayers.length === 0) { return null };
  const currentUser = await getUser();
  const queueName = getQueueObjectFromID(currentMatch.queue).queueName;
  const myTeamNum = matchPlayers.find(p => p.isMe)?.teamNum;

  // Make sure we have all the required info to initiate a valid update
  if (!currentMatch || !currentUser || !matchPlayers) {
    console.warn('[Overlay] formatLiveMatchInfo: missing base data', {
      hasMatch: !!currentMatch,
      hasUser: !!currentUser,
      hasPlayers: !!matchPlayers,
    });
    return null;
  }
  if (
    !queueName ||
    !myTeamNum ||
    !currentMatch.startedAt
  ) {
    // console.warn('[Overlay] formatLiveMatchInfo: incomplete match data', {
    //   queueName,
    //   myTeamNum,
    //   startedAt: currentMatch.startedAt,
    //   playerCount: matchPlayers.length,
    //   isMeCount: matchPlayers.filter(p => p.isMe).length,
    // });
    return null;
  };

  const isRanked = queueName === 'Ranked';

  const formattedPlayers: LiveMatchPlayer[] = matchPlayers.map(p => ({
    username: p.username,
    playerId: p.playerId ?? '',
    teamNumber: p.teamNum ?? 1,
    role: p.role ?? 'Forward',
    charName: p.charName ?? '',
    characterId: p.charId ?? '',
    rating: p.rating ?? 0,
    isMe: p.isMe,
    totalXp: p.xp ?? 0,
    gainedXp: p.gainedXp ?? 0,
    xpGoals: p.xpGoals,
    ping: p.ping ?? undefined,
    trainings: p.trainings,
    playingFavChar: p.favChar.some(c => c.characterId === p.charId),
    playingMainChar: p.bestChar.some(c => c.characterId === p.charId),
    winrate: (isRanked ? p.rankedWR : p.normWR) ?? 0,
    games: (isRanked ? p.rankedGames : p.normGames) ?? 0,
    playstyle: playstyleToEnum[(p.role === 'Goalie' ? p.playstyle?.goalie.type : p.playstyle?.forward.type) ?? 'Generic Forward'],
  }));

  const formattedMatch: POSTLiveMatchV1 = {
    username: currentUser.username,
    gameState: currentMatch.gameState,
    map: currentMatch.map,
    queue: queueName,
    queueState: currentMatch.queueState,
    partySize: currentMatch.partySize,
    teamNumber: myTeamNum,
    seenTrainings: currentMatch.trainings,
    bans: currentMatch.bans,
    teamOnePts: currentMatch.teamOnePts ?? 0,
    teamTwoPts: currentMatch.teamTwoPts ?? 0,
    teamOneSets: currentMatch.teamOneSets ?? 0,
    teamTwoSets: currentMatch.teamTwoSets ?? 0,
    timeline: currentMatch.timeline,
    players: formattedPlayers,
    startedAt: currentMatch.startedAt,
  }

  return formattedMatch;
}

// Hide enemy usernames until after ban/char lock in Ranked to avoid targeting
export function obfuscateHiddenPlayers(data: POSTLiveMatchV1): POSTLiveMatchV1 {
  if (data.queue !== 'Ranked') return data;

  let enemyNum = 0;
  const players = data.players.map(p => {
    if (p.teamNumber === data.teamNumber || p.characterId) return p;
    enemyNum++;
    return { ...p, username: `Enemy ${enemyNum}` };
  });

  return { ...data, players };
}

// A separate, simpler overlay for pre-match queue status - unlike formatLiveMatchInfo(),
// this stays valid the whole time (Idle/Queued/etc.), not just once a match has started.
export type QueueOverlayInfo = {
  queue: string, // human-readable name, "Unknown" if not currently queued/matched
  queueState: string, // Idle, Queued, FoundMatch, StartingGame, InGame, etc.
}

export async function formatQueueInfo(): Promise<QueueOverlayInfo> {
  const currentMatch = await getCurrentMatch();
  return {
    queue: getQueueObjectFromID(currentMatch.queue).queueName,
    queueState: currentMatch.queueState ?? 'Idle',
  };
}