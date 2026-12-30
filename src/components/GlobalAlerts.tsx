import { useEffect } from 'react';
import { fetchGlobalAlerts } from '../core/utilities/appAPI';
import { GlobalAlert } from '../types/appAPI';
import { DialogueVariant, useDialogue } from './UI/DialogueToast';

const severityVariant: Record<GlobalAlert['severity'], DialogueVariant> = {
  INFO: 'info',
  NOTICE: 'info',
  SUCCESS: 'success',
  WARNING: 'warning',
  DANGER: 'error',
  CRITICAL: 'error',
};

/** Fetches global alerts once on mount and displays each one. Renders nothing itself. */
export function GlobalAlerts() {
  const { show: showDialogue } = useDialogue();

  useEffect(() => {
    let cancelled = false;

    fetchGlobalAlerts().then(alerts => {
      if (cancelled) return;

      for (const alert of alerts) {
        switch (alert.type) {
          case 'DIALOGUE':
            showDialogue({
              title: alert.title || undefined,
              variant: severityVariant[alert.severity] ?? 'info',
              message: alert.content,
              image: alert.icon || undefined,
            });
            break;
          default:
            console.warn(`Unknown global alert type: ${(alert as GlobalAlert).type}`);
        }
      }
    }).catch(e => console.error('Failed to fetch global alerts', e));

    return () => { cancelled = true; };
  }, [showDialogue]);

  return null;
}
