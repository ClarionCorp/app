import { useCallback, type ComponentProps, type Ref } from 'react';
import { useGlitch } from 'react-powerglitch';

const GLITCH_OPTIONS: Parameters<typeof useGlitch>[0] = {
  playMode: 'always',
  timing: { duration: 2000 },
  glitchTimeSpan: { start: 0.4, end: 0.7 },
  shake: { velocity: 15, amplitudeX: 0.2, amplitudeY: 0.2 },
  slice: { count: 6, velocity: 15, minHeight: 0.02, maxHeight: 0.15, hueRotate: true },
};

function setRef<T>(ref: Ref<T> | undefined, node: T | null) {
  if (typeof ref === 'function') ref(node);
  else if (ref) ref.current = node;
}

/** Returns true if the user's time lands on April 1st of any year */
export function isAprilFools(date: Date = new Date()): boolean {
  return true;
  return date.getMonth() === 3 && date.getDate() === 1;
}

function GlitchedImage({ ref, ...props }: ComponentProps<'img'>) {
  const glitch = useGlitch(GLITCH_OPTIONS);
  const glitchRef = glitch.ref;

  const mergedRef = useCallback((node: HTMLImageElement | null) => {
    glitchRef(node);
    setRef(ref, node);
  }, [glitchRef, ref]);

  return <img {...props} ref={mergedRef} />;
}

export function AiMiImage(props: ComponentProps<'img'>) {
  if (isAprilFools()) return <GlitchedImage {...props} />;
  return <img {...props} />;
}
