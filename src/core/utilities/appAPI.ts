// This refers to the Ai.Mi App API at https://api.aimis.app.

import { eq } from "drizzle-orm";
import { GETOnlinePlayersV3, GlobalAlert, OnlineHistoryV3, OnlineObjectV3, PlayerProfile, VersionCheck } from "../../types/appAPI";
import { AiMiAPI, version } from "../constants";
import { db } from "../database/driver";
import { getAppSettings, getAuthTokens, getCurrentMatch, getUser } from "../database/queries";
import { auth } from "../database/schema";
import { readIdentity } from "../init";
import { getRegionObjectFromOdyRegion, OdyRegion } from "../objects/regions";

export async function checkForUpdates(): Promise<VersionCheck> {
  const appSettings = await getAppSettings();
  try {
    const res = await fetch(`${AiMiAPI}/v1/update/check?currentVer=${version}&channel=${appSettings.releaseChannel.toLowerCase()}`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' }
    });

    const data = await res.json() as VersionCheck;
    if (!data.release) { throw new Error(`Couldn't find any releases for branch ${appSettings.releaseChannel.toUpperCase()}!`) };
    if (data.release?.author.id !== 89052946) { throw new Error("Release author ID doesn't match blals!") }; // I'll remove later but I'm paranoid rn lol
    if (data.updateAvailable) { console.log(`Update Available! (${version} ->${data.latest})`) }
    else { console.log(`App is up-to-date!`) };

    return data;

  } catch (e) {
    console.error(`Failed to fetch new updates!`, e);
    return { updateAvailable: false, latest: version }
  }
}

// Fetches total online for your region + updates AppAPI with our queueState & ID.
export async function fetchOnlineCount(username: string | null, region: OdyRegion | null, rating?: number | null, playerId?: string,): Promise<OnlineObjectV3 | null> {
  console.debug(`Fetching online player count...`);
  const validPAT = sessionStorage.getItem('isPATValid');

  if (!username || !region || validPAT == 'false' || !playerId) {
    const res = await fetch(`${AiMiAPI}/v3/online`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json', 'x-user-agent': 'aimi-app' },
    });
    if (!res.ok) { console.warn(`Failed to send online status!`) };
    const data = await res.json() as GETOnlinePlayersV3;
    const localRegionData = data.regions.Global

    console.debug(`Receieved online players: ${JSON.stringify(localRegionData, null, 0)}`);
    return localRegionData;
  }
  
  else {
    const currentMatch = await getCurrentMatch();
    const response = await fetchAppAPI('/v3/online', 'POST', JSON.stringify({
      username,
      region,
      version,
      queueId: currentMatch.queue,
      queueState: currentMatch.queueState,
      ...(rating != null && { rating }),
      playerId }));
    if (!response || !response.ok) { console.warn(`Failed to send online status!`, JSON.stringify({ username, region, version, rating, queueId: currentMatch.queue, queueState: currentMatch.queueState }, null, 0)); return null; };

    const data = await response.json() as GETOnlinePlayersV3;

    const localRegionObj = getRegionObjectFromOdyRegion(region).apiRegion;
    const localRegionData = data.regions[localRegionObj]

    console.debug(`Receieved online players: ${JSON.stringify(localRegionData, null, 0)}`);
    return localRegionData;
  }
}

export async function fetchOnlineGraphs(): Promise<OnlineHistoryV3> {
  console.debug(`Fetching online player history...`);
  const auth = await getAuthTokens();

  const [historyRes, current] = await Promise.all([
    fetch(`${AiMiAPI}/v3/online/history`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json', 'x-user-agent': 'aimi-app', 'x-pat': auth?.pat ?? 'none', 'x-playerid': auth?.playerId ?? 'none' },
    }),
    fetch(`${AiMiAPI}/v3/online`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json', 'x-user-agent': 'aimi-app' },
    })
      .then(r => r.ok ? r.json() as Promise<GETOnlinePlayersV3> : null)
      .catch(() => null),
  ]);

  if (!historyRes.ok) { console.warn(`Failed to fetch online history! (${historyRes.status})`) };
  const history = await historyRes.json() as OnlineHistoryV3;
  return { ...history, current: current?.regions ?? null };
}

export async function requestPAT(): Promise<boolean> {
  try {
    const { jwt, rft } = await readIdentity();
    const user = await getUser();

    const req = await fetch(`${AiMiAPI}/v1/pat/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-agent': 'aimi-app' },
      body: JSON.stringify({
        jwt,
        rft,
        playerId: user?.playerId, // should be 100% set and valid by here but nullcheck regardless
      })
    });

    const data = await req.json();
    if (!req.ok || !data?.success) { console.error(`Failed to authenticate with upstream API! Try restarting the App!`, data.error); return false; }

    console.log(`Successfully received valid PAT!`);
    await db.update(auth).set({ pat: data.token, playerId: user?.playerId }).where(eq(auth.id, 1)).run();
    return true;
  } catch (e) {
    console.error(`Something went fatally wrong while requesting a PAT!`, e);
    return false;
  }
}

// Returns defaults if none are set (nulls)
// Only returns whole null if errored
export async function fetchPlayerProfile(playerId: string): Promise<PlayerProfile | null> {
  const res = await fetchAppAPI(`/v1/profile/${playerId}`, 'GET');
  if (!res) return null;

  const data = await res.json() as PlayerProfile;
  return data;
}


/** Fetch for any Global Alerts to display, if any */
export async function fetchGlobalAlerts(): Promise<GlobalAlert[]> {
  const res = await fetchAppAPI(`/v1/alerts`, 'GET');
  if (!res) return [];

  const data = await res.json() as GlobalAlert[];
  return data;
}




// AppAPI Communication Proxy function
// urlStub is everything after the const. e.g. "/v1/pat/request"
// body should be a const object, not stringified JSON
/** Automatically appends and refreshes PAT if needed */
export async function fetchAppAPI(urlStub: string, method: 'GET' | 'POST' | 'PATCH' | 'DELETE', body?: string): Promise<Response | null> {
  try {
    const auth = await getAuthTokens();
    const req = await fetch(`${AiMiAPI}${urlStub}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'x-user-agent': 'aimi-app',
        ...(auth?.pat ? { 'x-pat': auth.pat } : {}),
        ...(auth?.playerId ? { 'x-playerid': auth.playerId } : {}),
      },
      ...(body && { body })
    });

    if (!req.ok) {
      const data = await req.clone().json().catch(() => null); // clone so callers can still read the body; may be empty
      const loopBreaker = sessionStorage.getItem('AppAPI_LoopBreaker');
      if (req.status == 401 && !loopBreaker) { // request new PAT and try again (if loopbreaker hasn't been tripped yet)
        const patStatus = await requestPAT();
        if (!patStatus) { throw new Error(`Request failed due to invalid PAT, and helper failed to request a new one. Cancelling request.`) };
        const refetch = await fetchAppAPI(urlStub, method, body);
        if (!refetch) { throw new Error(`Refetch request failed, despite having a valid PAT!`) };
        return refetch;
      } else if (req.status == 404) {
        return req;
      } else {
        throw new Error(`Received an incorrect response from AppAPI! ${JSON.stringify(data?.error, null, 1)}`);
      }
    }

    sessionStorage.setItem('AppAPI_LoopBreaker', 'false'); // set back to false on successful request
    return req;
  } catch (e) {
    console.error(`Something went fatally wrong while fetching AppAPI!`, e);
    sessionStorage.setItem('AppAPI_LoopBreaker', 'true');
    return null;
  }
}