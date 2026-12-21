import { useEffect, useState } from 'react';
import { DebugConsole } from './DebugConsole';
import { HelpModal } from './HelpModal';
import { ThemePicker } from './UI/Theme/ThemePicker';
import { useNavigate } from 'react-router-dom';
import { playAudio, selectRandomQueuePop } from '../core/utilities/audio';
import { getAppSettings } from '../core/database/queries';
import { QueuePopType } from '../types/settings';
import { getAiMiImgSrc } from '../core/utilities/system';

// Some of these use 

export function GlobalButtons() {
  const navigate = useNavigate();
  const [debugOpen, setDebugOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [themePickerOpen, setThemePickerOpen] = useState(false);

  useEffect(() => {
    const onKey = async (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === '`') setDebugOpen(v => !v);
      if (e.key === 'F1') setHelpOpen(true);
      if (e.key === 'F2') setThemePickerOpen(true);
      if (e.key === 'F4') navigate('/init');
      if (e.key === 'F8') {
        const setting = await getAppSettings();
        await playAudio(await selectRandomQueuePop(setting.queuePopType as QueuePopType), setting.queuePopVol)
      };
      if (e.key === 'F9') navigate('/debug');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      <DebugConsole open={debugOpen} onOpenChange={setDebugOpen} />
      <ThemePicker open={themePickerOpen} onClose={() => setThemePickerOpen(false)} />

      <div className="fixed bottom-0 right-0 z-100 flex items-center gap-2 m-3 pointer-events-none">
        <button
          onClick={() => setHelpOpen(true)}
          className="pointer-events-auto flex items-center gap-1.5 pl-1 pr-3 py-1 rounded-full bg-tertiary/20 hover:bg-tertiary/60 border border-tertiary/10 text-char-secondary hover:text-char transition-colors cursor-pointer"
        >
          <img src={getAiMiImgSrc('Pat.png')} alt="" className="size-6 rounded-full object-cover" />
          <span className="text-xs font-medium">Help</span>
        </button>
      </div>
    </>
  );
}
