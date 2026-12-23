import { Toggle } from "../../UI/Toggle";
import { Slider } from "../../UI/Slider";
import { SettingGroup, SettingRow } from "../SettingRow";
import { SettingSelect } from "../SettingSelect";
import { QueuePopType, SettingsSectionProps } from "../../../types/settings";
import { FolderOpenIcon } from "@phosphor-icons/react/dist/ssr";
import { openCustomSoundsFolder } from "../../../core/utilities/audio";

const queuePopTypes: QueuePopType[] = ['Ai.Mi', 'Generic', 'Custom'];

export function QualityOfLifeSettings({ settings, update }: SettingsSectionProps) {
  return (
    <>
      <SettingGroup label="Game">
        <SettingRow
          title="Automatically Open Game"
          subtitle="When the app is started, it will also launch Omega Strikers via Steam."
        >
          <Toggle
            enabled={settings.openGameWithApp}
            onChange={v => update({ openGameWithApp: v })}
          />
        </SettingRow>

        <SettingRow
          title="Close with Game"
          subtitle="Automatically close the app when Omega Strikers is no longer running."
        >
          <Toggle
            enabled={settings.exitOnGameClose}
            onChange={v => update({ exitOnGameClose: v })}
          />
        </SettingRow>
      </SettingGroup>

      <SettingGroup label="Queue Pop">
        <SettingRow
          title="Queue Pop Notification"
          subtitle="Play a sound when your queue pops."
        >
          <Toggle
            enabled={settings.notifyQueuePop}
            onChange={v => update({ notifyQueuePop: v })}
          />
        </SettingRow>

        <SettingRow
          title="Sound Pack"
          subtitle="The sound pack used for when your queue pops. Press F8 to test."
          disabled={!settings.notifyQueuePop}
        >
          <SettingSelect
            value={settings.queuePopType}
            options={queuePopTypes}
            onChange={v => update({ queuePopType: v })}
          />
        </SettingRow>

        {settings.queuePopType === 'Custom' && (
          <SettingRow
            title="Custom Sounds"
            subtitle="Drop .mp3, .wav, .ogg, .m4a or .flac files into this folder. A random one plays each queue pop."
            disabled={!settings.notifyQueuePop}
          >
            <button
              onClick={openCustomSoundsFolder}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface border border-surface-border text-sm text-char hover:bg-surface-raised transition-colors duration-100 cursor-pointer"
            >
              <FolderOpenIcon size={16} weight="duotone" />
              Open Folder
            </button>
          </SettingRow>
        )}

        <SettingRow
          title="SFX Volume"
          subtitle="Volume level for the queue pop sound."
          vertical
          disabled={!settings.notifyQueuePop}
        >
          <Slider
            min={0}
            max={200}
            value={settings.queuePopVol}
            onChange={v => update({ queuePopVol: v })}
            unit="%"
            disabled={!settings.notifyQueuePop}
          />
        </SettingRow>
      </SettingGroup>
    </>
  );
}
