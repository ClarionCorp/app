import { useCallback, useEffect, useState, type ComponentProps, type Ref } from 'react';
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
