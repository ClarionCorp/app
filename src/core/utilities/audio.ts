import { appDataDir, join } from "@tauri-apps/api/path";
import { exists, mkdir, readDir, readFile } from "@tauri-apps/plugin-fs";
import { openPath } from "@tauri-apps/plugin-opener";
import { QueuePopType } from "../../pages/Settings";
import { AiMiQueuePops, ESQueuePops } from "../objects/sounds";

const customSoundExts: Record<string, string> = {
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  m4a: 'audio/mp4',
  flac: 'audio/flac',
};

let audioCtx: AudioContext | null = null;

/** Lazily creates a single shared AudioContext (browsers cap how many can exist). */
function getAudioContext(): AudioContext {
  if (!audioCtx) audioCtx = new AudioContext();
  return audioCtx;
}

/**
 * Plays an audio file at a given volume.
 * Routed through a Web Audio GainNode so volume can exceed 100% (HTMLAudioElement caps at 1.0).
 * @param filePath - Path to the audio asset (e.g. /sounds/foo.mp3).
 * @param volume   - Playback volume from 0 (silent) to 200 (double). Defaults to 50.
 * @returns The HTMLAudioElement so the caller can pause/stop it later.
 */
export async function playAudio(filePath: string, volume: number = 50): Promise<HTMLAudioElement> {
  const audio = new Audio(filePath);
  audio.crossOrigin = 'anonymous';

  const ctx = getAudioContext();
  if (ctx.state === 'suspended') await ctx.resume();

  const source = ctx.createMediaElementSource(audio);
  const gain = ctx.createGain();
  gain.gain.value = Math.max(0, Math.min(200, volume)) / 100;
  source.connect(gain).connect(ctx.destination);

  audio.addEventListener('ended', () => {
    source.disconnect();
    gain.disconnect();
    if (filePath.startsWith('blob:')) URL.revokeObjectURL(filePath);
  }, { once: true });

  try {
    console.log(`[Audio] Playing: ${filePath} at gain ${gain.gain.value.toFixed(3)}`);
    await audio.play();
  } catch (err) {
    console.error(`[Audio] Failed to play audio:`, err);
    throw err;
  }
  return audio;
}

/** Returns the custom sounds folder path, creating it if it doesn't exist yet. */
export async function getCustomSoundsDir(): Promise<string> {
  const dir = await join(await appDataDir(), 'queue_pops', 'custom');
  if (!(await exists(dir))) {
    await mkdir(dir, { recursive: true });
  }
  return dir;
}

export async function openCustomSoundsFolder() {
  try {
    const dir = await getCustomSoundsDir();
    console.debug(`Opening custom sounds folder at ${dir}`);
    await openPath(dir);
  } catch (e) {
    console.error(`Failed to open custom sounds folder!`, e);
  }
}

/** Picks a random audio file from the custom sounds folder and returns a blob URL for it. */
async function selectRandomCustomSound(): Promise<string | null> {
  const dir = await getCustomSoundsDir();
  const entries = await readDir(dir);
  const files = entries.filter(e => e.isFile && customSoundExts[e.name.split('.').pop()?.toLowerCase() ?? '']);
  if (files.length === 0) {
    console.warn(`[Audio] No custom sounds found in ${dir}`);
    return null;
  }

  const file = files[Math.floor(Math.random() * files.length)];
  const ext = file.name.split('.').pop()!.toLowerCase();
  const bytes = await readFile(await join(dir, file.name));
  return URL.createObjectURL(new Blob([bytes], { type: customSoundExts[ext] }));
}

export function stopAudio(audio: HTMLAudioElement): void {
  audio.pause();
  audio.currentTime = 0;
}


export async function selectRandomQueuePop(type: QueuePopType): Promise<string> {
  let array: string[] = AiMiQueuePops;
  switch (type) {
    case 'Ai.Mi':
      array = AiMiQueuePops;
      break;
    case 'Generic':
      array = ESQueuePops;
      break;
    case 'Custom': {
      const custom = await selectRandomCustomSound().catch(e => {
        console.error(`[Audio] Failed to load custom sound, falling back to Ai.Mi pack`, e);
        return null;
      });
      if (custom) return custom;
      break;
    }
  };

  return array[Math.floor(Math.random() * array.length)];
}