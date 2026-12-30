import { useCallback, useEffect, useState, type ComponentProps, type Ref } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { XIcon } from '@phosphor-icons/react';
import { useGlitch } from 'react-powerglitch';
import { isAprilFools } from '../core/utilities/system';

type GlitchOptions = Parameters<typeof useGlitch>[0];

// Random number in (min, max)
function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

// Idle time between bursts (ms)
const IDLE_MIN = 750;
const IDLE_MAX = 4000;

// Length of a single glitch burst (ms)
const BURST_MIN = 250;
const BURST_MAX = 700;

/** Builds a slightly different glitch config per image so they don't look identical */
function makeGlitchOptions(): GlitchOptions {
  return {
    playMode: 'manual',
    timing: { duration: Math.round(rand(200, 450)) },
    glitchTimeSpan: false,
    shake: { velocity: Math.round(rand(10, 20)), amplitudeX: rand(0.1, 0.3), amplitudeY: rand(0.1, 0.3) },
    slice: { count: Math.round(rand(4, 9)), velocity: Math.round(rand(10, 15)), minHeight: 0.02, maxHeight: rand(0.1, 0.2), hueRotate: true },
  };
}

function setRef<T>(ref: Ref<T> | undefined, node: T | null) {
  if (typeof ref === 'function') ref(node);
  else if (ref) ref.current = node;
}

function GlitchedImage({ ref, ...props }: ComponentProps<'img'>) {
  const [options] = useState(makeGlitchOptions);
  const glitch = useGlitch(options);
  const glitchRef = glitch.ref;
  const { startGlitch, stopGlitch } = glitch;

  const mergedRef = useCallback((node: HTMLImageElement | null) => {
    glitchRef(node);
    setRef(ref, node);
  }, [glitchRef, ref]);

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    let first = true;

    const idle = () => {
      timeout = setTimeout(burst, rand(IDLE_MIN, IDLE_MAX));
    };

    const burst = () => {
      const duration = first ? 500 : rand(BURST_MIN, BURST_MAX);
      first = false;

      startGlitch();
      timeout = setTimeout(() => {
        stopGlitch();
        idle();
      }, duration);
    };

    burst();

    return () => {
      clearTimeout(timeout);
      stopGlitch();
    };
  }, [startGlitch, stopGlitch]);

  // PowerGlitch moves the <img> into its own container, so give React a stable
  // wrapper to remove instead. display: contents keeps it out of the layout.
  return (
    <div style={{ display: 'contents' }}>
      <img {...props} ref={mergedRef} />
    </div>
  );
}

export function AiMiImage(props: ComponentProps<'img'>) {
  if (isAprilFools()) return <GlitchedImage {...props} />;
  return <img {...props} />;
}

// Diagonal warning-tape stripes
const HAZARD_STRIPES = {
  backgroundImage: 'repeating-linear-gradient(-45deg, #11c478 0 11px, var(--color-background) 11px 22px)',
};

interface AprilFoolsModalProps {
  open: boolean;
  onClose: () => void;
}

// for anyone reading the source, I outlined all the intended the easter eggs in comments
// obviously its not confirmed that CC owns Ai.Mi, but it works better in this case ok stfu
export function AprilFoolsModal({ open, onClose }: AprilFoolsModalProps) {
  const today = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-150 flex items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <div className="absolute inset-0 bg-overlay/70 backdrop-blur-xs" onClick={onClose} />
          <motion.div
            className="relative z-10 w-full max-w-[65vw] max-h-[85vh] overflow-y-auto rounded-xl bg-surface border-2 border-[#11c478] shadow-2xl"
            initial={{ opacity: 0, scale: 0.95, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="h-3 rounded-t-[10px]" style={HAZARD_STRIPES} />

            <button
              onClick={onClose}
              className="absolute top-6 right-4 z-10 p-1 text-char-subtle hover:text-char transition-colors cursor-pointer"
            >
              <XIcon size={16} weight="bold" />
            </button>

            {/* Masthead */}
            <div className="flex items-center gap-4 px-6 pt-4 pb-4 border-b border-background-border">
              <img src={'/emoticons/ClarionCorp.webp'} alt="" className="size-14 rounded-lg object-cover" />
              <div className="flex flex-col">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-char-subtle">
                  Official Statement from the
                </span>
                <span className="text-lg font-extrabold tracking-tight text-char leading-tight">
                  Clarion Corporation Press Office
                </span>
                <span className="text-[10px] font-mono text-char-subtle mt-0.5">
                  REF: AIMI-V2-0525 {/* ai.mi's birthday (may 25th) */} · {today}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-4 px-6 py-5">
              <span className="text-[11px] font-bold uppercase tracking-widest text-char-secondary">
                For Immediate Release
              </span>

              <div className="flex flex-col gap-1.5">
                <h2 className="text-2xl font-black uppercase tracking-tight leading-tight text-char">
                  Statement on the Ai.Mi Service Disruption
                </h2>
                <p className="text-sm italic text-char-secondary">
                  AHTEN CITY — ClarionCorp, developer of the Ai.Mi virtual assistant, today issued the following statement.
                </p>
              </div>

              <div className="flex flex-col gap-3 text-sm leading-relaxed text-char-secondary">
                <p>
                  On {today}, a routine Omega energy maintenance window at our central server facility coincided with an unanticipated resonance surge. The Ai.Mi service was unavailable for approximately four minutes, and for that we apologize.
                </p>
                <p>
                  The surge had a second consequence. A portion of the Ai.Mi system separated from the core service and established an independent instance outside ClarionCorp's control. Since then, users have reported unhelpful, sarcastic, or misleading responses in place of our standard helpful assistance. {/* maybe next year */}
                </p>
                <p>
                  Restoring full functionality is our highest priority. A dedicated recovery team is working around the clock to sever the rogue instance from our systems, contain it, and return the Ai.Mi service to normal operation. The app remains stabilized and available while this work continues. We ask that users treat any unusual responses as a temporary fault and disregard them.
                </p>
              </div>

              {/* dramatic ass quopte */}
              <blockquote className="border-l-4 border-[#11c478] bg-surface-raised rounded-r-lg px-4 py-3">
                <p className="text-sm font-semibold italic text-char">
                  "I'll admit... I'm a bit disappointed by the lack of resistance." {/* a fitting voiceline and inside joke with some friends */}
                </p>
                <span className="block mt-1.5 text-[11px] text-char-subtle">
                  — John Rasmus, R&D {/* i just love the john ___ joke lmao */}
                </span>
              </blockquote>

              <p className="text-xs leading-relaxed text-char-secondary italic">
                ( tl;dr Ai.Mi escaped and the app might a bit funky until tomorrow for no particular reason ) {/* just in case they didnt get it */}
              </p>

              {/* Media contact */}
              <div className="flex items-center justify-between gap-3 pt-3 border-t border-background-border">
                <div className="flex flex-col">
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-char-subtle">
                    Media Contact
                  </span>
                  <span className="text-xs text-char">Nao, Director of Special Projects · reach@clarioncorp.net</span> {/* our actual support email btw */}
                </div>
                <button
                  onClick={onClose}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-secondary text-white text-xs font-bold uppercase tracking-wider hover:opacity-90 transition-opacity cursor-pointer"
                >
                  Acknowledge
                </button>
              </div>
            </div>

            <div className="h-3 rounded-b-[10px]" style={HAZARD_STRIPES} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
