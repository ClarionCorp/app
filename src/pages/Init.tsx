import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { AppContextType } from "../App";
import { startRpc, stopRpc, tryUpdateDiscordRPC } from "../core/utilities/discord";
import { invoke } from "@tauri-apps/api/core";
import { dirname, homeDir, join } from "@tauri-apps/api/path";
import { exists } from "@tauri-apps/plugin-fs";
import { open } from "@tauri-apps/plugin-dialog";
import { refreshCurrentUser } from "../core/utilities/odyssey";
import { getAppSettings, upsertAppSettings, ensureCurrentMatch, resetPlayerTable, softResetMatchTable } from "../core/database/queries";
import { checkUE4SS } from "../core/utilities/ue4ss";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { version } from "../core/constants";
import { checkForUpdates, requestPAT } from "../core/utilities/appAPI";
import { useDialogue } from "../components/UI/DialogueToast";
import { openUrl } from "@tauri-apps/plugin-opener";
import { platform } from "@tauri-apps/plugin-os";
import { linux_launch_options, windows_default_gamedir, linux_default_gamedir } from "../core/constants";
import { checkStartNewSession } from "../core/utilities/sessions";
import { AiMiImage } from "../components/AprilFools";

type StepId = "ue4ss" | "startup" | "account" | "auth" | "updates" | "discord";

const steps: { id: StepId; label: string; pct: number }[] = [
  { id: "ue4ss", label: "Checking UE4SS...", pct: 5 },
  { id: "startup", label: "Starting background services...", pct: 30 },
  { id: "account", label: "Fetching account info...", pct: 35 },
  { id: "auth", label: "Logging in to AppAPI...", pct: 65 },
  { id: "updates", label: "Checking for updates...", pct: 80 },
  { id: "discord", label: "Connecting to Discord...", pct: 90 },
];

export default function InitializationPage() {
  const {
    navigate,
    setConnectedStatus,
  } = useOutletContext<AppContextType>();

  const [step, setStep] = useState(steps[0]);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [needsGameDir, setNeedsGameDir] = useState(false);
  const [needsRestart, setNeedsRestart] = useState(false);
  const [needsLaunchOptionsConfirm, setNeedsLaunchOptionsConfirm] = useState(false);
  const [ue4ssMessage, setUe4ssMessage] = useState<string | null>(null);
  const [ue4ssPercent, setUe4ssPercent] = useState<number | null>(null);
  const [copiedLaunchOptions, setCopiedLaunchOptions] = useState(false);
  const gameDirResolveRef = useRef<((dir: string) => void) | null>(null);
  const launchOptionsResolveRef = useRef<(() => void) | null>(null);
  const { show: showDialogue } = useDialogue();

  const handleCopyLaunchOptions = () => {
    navigator.clipboard.writeText(linux_launch_options);
    setCopiedLaunchOptions(true);
    setTimeout(() => setCopiedLaunchOptions(false), 1500);
  };

  const handleConfirmLaunchOptions = () => {
    setNeedsLaunchOptionsConfirm(false);
    launchOptionsResolveRef.current?.();
  };

  const goToStep = (id: StepId) => {
    const next = steps.find(s => s.id === id)!;
    setStep(next);
    setProgress(next.pct);
  };

  const handlePickExe = async () => {
    const selected = await open({
      filters: [{ name: 'Executable', extensions: ['exe'] }],
      title: 'Select OmegaStrikers.exe',
    });
    if (!selected) return;
    const dir = await dirname(selected);
    await upsertAppSettings({ gameDirectory: dir });
    gameDirResolveRef.current?.(dir);
    setNeedsGameDir(false);
  };

  useEffect(() => {
    let cancelled = false;

    async function run() {
      try {
        // Make sure a currentMatch row exists before anything else reads from it
        await ensureCurrentMatch();

        // Update app title with version
        await getCurrentWindow().setTitle(`Ai.Mi App v${version}`);

        // Get or prompt for game directory
        const settings = await getAppSettings();
        let gameDir = settings?.gameDirectory ?? null;

        if (!gameDir) {
          const defaultDir = platform() === 'windows'
            ? windows_default_gamedir
            : await join(await homeDir(), linux_default_gamedir);
          if (await exists(`${defaultDir}/OmegaStrikers.exe`)) {
            gameDir = defaultDir;
            await upsertAppSettings({ gameDirectory: gameDir });
          } else {
            setNeedsGameDir(true);
            gameDir = await new Promise<string>(resolve => {
              gameDirResolveRef.current = resolve;
            });
          }
        }

        // 1) Check & install/update UE4SS and companion mods
        goToStep("ue4ss");
        const wasInstalled = await checkUE4SS(gameDir, (_stage, percent, message) => {
          setUe4ssMessage(message);
          setUe4ssPercent(percent);
        });
        if (cancelled) return;
        if (wasInstalled) {
          const gameRunning = await invoke<boolean>('is_process_running', { name: 'OmegaStrikers.exe' });
          if (gameRunning) {
            setNeedsRestart(true);
            while (true) {
              await new Promise(res => setTimeout(res, 2000));
              if (cancelled) return;
              const stillRunning = await invoke<boolean>('is_process_running', { name: 'OmegaStrikers.exe' });
              if (!stillRunning) break;
            }
            setNeedsRestart(false);
          } else if (platform() === 'linux') {
            // Game isn't running, make sure to let linux users know about the launch options
            setNeedsLaunchOptionsConfirm(true);
            await new Promise<void>(resolve => {
              launchOptionsResolveRef.current = resolve;
            });
            if (cancelled) return;
          }
        }

        // 2) Setup any pre-requisite tasks (misc)
        goToStep("startup");

        // Purge players table as we'll just fetch a new one anyway
        await resetPlayerTable('App Start');
        await softResetMatchTable();
        
        // Open Game if told to, only if game isn't running already
        if (settings?.openGameWithApp === true) {
          const gameRunning = await invoke<boolean>('is_process_running', { name: 'OmegaStrikers.exe' });
          if (!gameRunning) {
            await openUrl(`steam://rungameid/1869590`);
          }
        }

        // 3) Fetch account info from Odyssey
        goToStep("account");
        try {
          await refreshCurrentUser(false);
          setConnectedStatus(true);
        } catch (e) {
          console.warn('Failed to fetch account data, some features disabled.', e);
          setConnectedStatus(false);
        }

        await checkStartNewSession(); // moved to AFTER fetching info from Odyssey

        // 4) Login to AppAPI
        goToStep("auth");
        const patStatus = await requestPAT();
        if (!patStatus) {
          console.error(`Failed to request a valid PAT. Please make sure you have the game open.\nIf it's already open, check the console for details and let blals know.`);
          sessionStorage.setItem('isPATValid', 'false');
        } else {
          sessionStorage.setItem('isPATValid', 'true');
        }

        // 5) Check for updates
        goToStep("updates");
        const updateCheck = await checkForUpdates();
        if (updateCheck.updateAvailable) {
          showDialogue({
            variant: 'info' as const,
            title: `Update Available! (${updateCheck.release?.tag_name})`,
            message: `The latest version is ${updateCheck.latest} and this app is on ${version}. Grab the new version for new features and the latest fixes!`,
            image: '/aimi/Whisper.webp',
            buttons: [
              {
                label: 'View Release',
                variant: 'primary' as const,
                onClick: () => {
                  openUrl(updateCheck.release?.html_url ?? 'https://github.com/ClarionCorp/app/releases')
                },
                dismisses: true
              },
              { label: 'Dismiss', dismisses: true },
            ],
            dismissible: false,
          });
        }

        // 6) Connect to Discord RPC
        goToStep("discord");
        await stopRpc();
        await startRpc();
        await tryUpdateDiscordRPC(true);
        if (cancelled) return;

        setProgress(100);
        await upsertAppSettings({ lastLoadedVersion: version });
        await new Promise(res => setTimeout(res, 100));
        navigate('/home');
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      }
    }

    const timeout = setTimeout(run, 1000);
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background gap-10 px-6">

      {/* Restart required modal */}
      <AnimatePresence>
        {needsRestart && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="flex flex-col gap-4 bg-surface p-6 rounded-xl w-116 shadow-xl"
              initial={{ scale: 0.95, y: 8 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 8 }}
            >
              <p className="text-lg font-semibold text-char">Game Restart Required</p>
              <p className="text-md text-char-secondary">
                UE4SS was just installed or updated. Please <span className="text-primary font-semibold">close Omega Strikers</span>. The setup will continue automatically once the game exits.
              </p>
              <div className="flex items-center gap-2 mt-1">
                <div className="w-3.5 h-3.5 rounded-full border-2 border-surface-overlay border-t-primary animate-spin shrink-0" />
                <span className="text-xs text-char-subtle">Waiting for you to restart the game...</span>
              </div>

              {platform() === 'linux' && (
                <div className="flex flex-col gap-2 bg-surface-overlay/50 p-3 rounded-lg mt-2">
                  <p className="text-xs text-char-secondary">
                    It appears you are on Linux! Make sure this is in Omega Strikers' Steam launch options before you relaunch, so the mods can load:
                  </p>
                  <div className="flex items-center gap-2 bg-surface-overlay rounded-lg pl-3 pr-1.5 py-1.5">
                    <code className="text-xs text-primary font-mono flex-1 text-left break-all">{linux_launch_options}</code>
                    <button
                      onClick={handleCopyLaunchOptions}
                      className="shrink-0 px-2 py-1 rounded-md bg-primary text-white text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      {copiedLaunchOptions ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Linux launch options confirmation modal */}
      <AnimatePresence>
        {needsLaunchOptionsConfirm && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="flex flex-col gap-4 bg-surface p-6 rounded-xl w-116 shadow-xl"
              initial={{ scale: 0.95, y: 8 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 8 }}
            >
              <p className="text-lg font-semibold text-char">Steam Launch Options Required</p>
              <p className="text-sm text-char-secondary">
                UE4SS was just installed or updated. Since you're on Linux, make sure this is set in Omega Strikers' <span className="text-primary font-semibold">Steam launch options</span> before you launch the game, so the mods can load properly:
              </p>
              <div className="flex items-center gap-2 bg-surface-overlay rounded-lg pl-3 pr-1.5 py-1.5">
                <code className="text-xs text-primary font-mono flex-1 text-left break-all">{linux_launch_options}</code>
                <button
                  onClick={handleCopyLaunchOptions}
                  className="shrink-0 px-2 py-1 rounded-md bg-primary text-white text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                >
                  {copiedLaunchOptions ? 'Copied!' : 'Copy'}
                </button>
              </div>
              <button
                onClick={handleConfirmLaunchOptions}
                className="mt-1 py-2 rounded-lg bg-secondary text-white text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
              >
                Okay
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Game directory picker modal */}
      <AnimatePresence>
        {needsGameDir && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="flex flex-col gap-4 bg-surface p-6 rounded-xl w-80 shadow-xl"
              initial={{ scale: 0.95, y: 8 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 8 }}
            >
              <p className="text-sm font-semibold text-char">Game Location Required</p>
              <p className="text-xs text-char-secondary">
                Select your <span className="text-primary font-mono">OmegaStrikers.exe</span> to continue.
              </p>
              <button
                onClick={handlePickExe}
                className="mt-1 py-2 rounded-lg bg-primary text-white text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
              >
                Browse...
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        className="flex flex-col relative items-center gap-2"
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      >
        <div className="absolute -top-56">
          <AiMiImage
            src={'/aimi/Noted.gif'}
            className="w-40 aspect-square rounded-xl object-cover"
          />
        </div>
        <span className="text-3xl font-extrabold tracking-tight text-char">
          Loading Ai.Mi App...
        </span>
        <span className="text-xs uppercase tracking-widest text-char-subtle">
          The Omega Strikers Companion App
        </span>
      </motion.div>

      {error ? (
        <motion.div
          className="flex flex-col items-center gap-3 w-120 text-center"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <p className="text-sm font-semibold text-error">Initialization Failed</p>
          <p className="text-xs text-char-secondary whitespace-pre-wrap">{error}</p>
        </motion.div>
      ) : (
        <motion.div
          className="flex flex-col items-center gap-5 w-64"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.4 }}
        >
          <div className="w-10 h-10 rounded-full border-[3px] border-surface-overlay border-t-primary animate-spin" />

          <AnimatePresence mode="wait">
            <motion.p
              key={step.id}
              className="text-sm text-char-secondary text-center"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
            >
              {step.label}
            </motion.p>
          </AnimatePresence>

          {/* Main progress bar */}
          <div className="w-full h-1 rounded-full bg-surface-overlay overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-primary"
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.4, ease: "easeOut" }}
            />
          </div>

          {/* UE4SS sub-progress — only visible during the UE4SS step */}
          <AnimatePresence>
            {step.id === "ue4ss" && ue4ssMessage && (
              <motion.div
                className="flex flex-col gap-1.5 w-full"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <p className="text-xs text-char-subtle text-center">{ue4ssMessage}</p>
                <div className="w-full h-0.5 rounded-full bg-surface-overlay overflow-hidden">
                  <motion.div
                    className="h-full rounded-full bg-primary/50"
                    animate={{ width: `${ue4ssPercent ?? 0}%` }}
                    transition={{ duration: 0.3, ease: "easeOut" }}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <span className="text-xs text-char-subtle">{progress}%</span>
        </motion.div>
      )}
    </div>
  );
}
