// This file is the bridge between the Rust backend and the TS frontend

import { listen, type UnlistenFn } from '@tauri-apps/api/event';
import { invoke } from '@tauri-apps/api/core';
import { formatLiveMatchInfo, formatQueueInfo, obfuscateHiddenPlayers } from './overlay';

export interface FileChangePayload {
  file: string;
  kind: 'created' | 'modified' | 'removed';
  content: string | null;
}

// new stuff to replace old stuff later
export async function onGameStateChange(
  handler: (payload: FileChangePayload) => void
): Promise<UnlistenFn> {
  return listen<FileChangePayload>('onStateChange', (event) => {
    handler(event.payload);
  });
}

export async function onQueueChange(
  handler: (payload: FileChangePayload) => void
): Promise<UnlistenFn> {
  return listen<FileChangePayload>('onQueueChange', (event) => {
    handler(event.payload);
  });
}

export async function onMatchUpdate(
  handler: (payload: FileChangePayload) => void
): Promise<UnlistenFn> {
  return listen<FileChangePayload>('onMatchUpdate', (event) => {
    handler(event.payload);
  });
}

export async function onPlayersUpdate(
  handler: (payload: FileChangePayload) => void
): Promise<UnlistenFn> {
  return listen<FileChangePayload>('onPlayersUpdate', (event) => {
    handler(event.payload);
  });
}

export async function onMatchFinalize(
  handler: (payload: FileChangePayload) => void
): Promise<UnlistenFn> {
  return listen<FileChangePayload>('onPostGameUpdate', (event) => {
    handler(event.payload);
  });
}

export async function onCustomLobbyHeartbeat(
  handler: (payload: FileChangePayload) => void
): Promise<UnlistenFn> {
  return listen<FileChangePayload>('onCustomLobbyHeartbeat', (event) => {
    handler(event.payload);
  });
}

export async function onModHeartbeat(
  handler: (payload: FileChangePayload) => void
): Promise<UnlistenFn> {
  return listen<FileChangePayload>('onModHeartbeat', (event) => {
    handler(event.payload);
  });
}

export async function onGameStartup(
  handler: (payload: FileChangePayload) => void
): Promise<UnlistenFn> {
  return listen<FileChangePayload>('onStartupUpdate', (event) => {
    handler(event.payload);
  });
}

export async function isProcessRunning(name: string): Promise<boolean> {
  return invoke<boolean>('is_process_running', { name });
}

export async function getLatestRegion(): Promise<string | null> {
  return invoke<string | null>('get_latest_region');
}

export async function getHeartbeat(): Promise<number | null> {
  return invoke<number | null>('get_heartbeat');
}

// Pushes the current live match snapshot into the local overlay HTTP server (Rust-side),
// so it can be served to OBS's Browser Source over localhost, rather than going through CC/AppAPI.
export async function pushOverlayState() {
  try {
    const data = await formatLiveMatchInfo();
    // No valid match (e.g. the players table was just cleared) -> push null so the overlay hides, instead of leaving the previous match on screen.
    await invoke('update_overlay_state', { payload: data ? obfuscateHiddenPlayers(data) : null });
  } catch (err) {
    console.warn('[Overlay] Failed to push local overlay state:', err);
  }
}

// Separate, simpler widget for pre-match queue status - see QueueApp.tsx / formatQueueInfo().
export async function pushQueueState() {
  try {
    const data = await formatQueueInfo();
    await invoke('update_queue_state', { payload: data });
  } catch (err) {
    console.warn('[Overlay] Failed to push local queue state:', err);
  }
}
