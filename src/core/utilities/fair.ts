import { and, eq, gte } from "drizzle-orm";
import { getHeartbeat } from "../bridgeListener";
import { db } from "../database/driver";
import { queueDodges } from "../database/schema";
import { getGameStatus } from "../objects/gameStates";

type DodgeState = 'IDLE' | 'IN_SETUP' | 'CLOSED_DURING_SETUP';
export const DODGE_VERSION = 1; // for database. If this process changes, increment this.
export const DODGE_WARNING = 3; // How many times a player can dodge (in 30d) before displaying a warning.
export const DODGE_LIMIT = 8; // How many times a player can dodge (in 30d) before limiting use.

export function createDodgeWatcher(onDodge: () => void) {
  let state: DodgeState = 'IDLE';
  let hbTimer: ReturnType<typeof setInterval> | null = null;

  const stopHeartbeatWatch = () => {
    if (hbTimer) clearInterval(hbTimer);
    hbTimer = null;
  };

  const startHeartbeatWatch = () => {
    if (hbTimer) return;
    hbTimer = setInterval(async () => {
      const hb = await getHeartbeat();
      const now = Math.floor(Date.now() / 1000);
      if (state === 'IN_SETUP' && hb && now - hb > 4) { // heartbeat not heard from in 4 seconds (2x hb failed)
        state = 'CLOSED_DURING_SETUP'; // step 2
        stopHeartbeatWatch();
      }
    }, 2_000);
  };

  return {
    // call from onGameStateChange
    gameStateChanged(gameState: string | undefined) {
      if (state === 'CLOSED_DURING_SETUP') return; // wait for reopen
      if (getGameStatus(gameState) === 'SETUP') {
        state = 'IN_SETUP'; // step 1
        startHeartbeatWatch();
      } else {
        state = 'IDLE'; // left setup normally
        stopHeartbeatWatch();
      }
    },
    // call from onGameStartup
    gameStarted() {
      if (state === 'CLOSED_DURING_SETUP') onDodge(); // step 3
      state = 'IDLE';
    },
    dispose: stopHeartbeatWatch,
  };
}

/** Selects and counts all dodges both on the current DODGE_VERSION and in Ranked. */
export async function countDodges(): Promise<number> {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  return await db
    .select()
    .from(queueDodges)
    .where(and(
      eq(queueDodges.version, DODGE_VERSION),
      eq(queueDodges.queue, 'queue:ranked:3v3'),
      gte(queueDodges.createdAt, thirtyDaysAgo),
    ))
    .then((rows) => rows.length);
}

export async function isDodgeLimited(): Promise<boolean> {
  const count = await countDodges();
  return count >= DODGE_LIMIT;
}