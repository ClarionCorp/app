import { useState } from "react";
import { PlaystyleEnum, playstyleToEnum } from "../../../core/overlay";
import { fetchAppAPI } from "../../../core/utilities/appAPI";
import { MAPS } from "../../../core/objects/maps";
import { characters } from "../../../core/objects/characters";
import { PlaystyleType } from "../../../types/clarion";
import { useToast } from "../../UI/Toast";
import { SettingGroup, SettingRow } from "../SettingRow";
import { SettingSelect } from "../SettingSelect";

type ProfileUpdate = {
  favoriteMapId?: string | null;
  favoritePlaystyle?: PlaystyleEnum | null;
  commonBansById?: string[];
};

async function updateProfile(patch: ProfileUpdate): Promise<boolean> {
  const res = await fetchAppAPI('/v1/profile', 'PATCH', JSON.stringify(patch));
  return !!res?.ok;
}

const NONE = 'None';
const MAX_BANS = 2;
const MAP_OPTIONS = [NONE, ...MAPS.filter(m => m.category === 'Normal').map(m => m.mapId)];
const MAP_LABELS = Object.fromEntries(MAPS.map(m => [m.mapId, m.mapName]));
const PLAYSTYLE_OPTIONS = [NONE, ...Object.keys(playstyleToEnum)] as (PlaystyleType | typeof NONE)[];

export function AccountSettings() {
  const { toast } = useToast();
  const [favoriteMap, setFavoriteMap] = useState<string>(NONE);
  const [favoritePlaystyle, setFavoritePlaystyle] = useState<PlaystyleType | typeof NONE>(NONE);
  const [bans, setBans] = useState<string[]>([]);

  // UI updates immediately, reverts if the PATCH fails
  async function save(patch: ProfileUpdate, revert: () => void) {
    const ok = await updateProfile(patch);
    if (!ok) {
      revert();
      toast('Failed to update your profile.', 'error');
    }
  }

  function changeMap(mapId: string) {
    const prev = favoriteMap;
    setFavoriteMap(mapId);
    save({ favoriteMapId: mapId === NONE ? null : mapId }, () => setFavoriteMap(prev));
  }

  function changePlaystyle(playstyle: PlaystyleType | typeof NONE) {
    const prev = favoritePlaystyle;
    setFavoritePlaystyle(playstyle);
    save({ favoritePlaystyle: playstyle === NONE ? null : playstyleToEnum[playstyle] }, () => setFavoritePlaystyle(prev));
  }

  function toggleBan(characterId: string) {
    const prev = bans;
    if (!prev.includes(characterId) && prev.length >= MAX_BANS) return;
    const next = prev.includes(characterId) ? prev.filter(id => id !== characterId) : [...prev, characterId];
    setBans(next);
    save({ commonBansById: next }, () => setBans(prev));
  }

  return (
    <>
      <div className="rounded-xl bg-surface/40 border border-surface-border px-4 pt-3 mb-6 *:mb-0">
        <SettingGroup label="Player Profile Options">
          <SettingRow
            title="Favorite Map"
            subtitle="Shown on your public profile."
          >
            <SettingSelect value={favoriteMap} options={MAP_OPTIONS} labels={MAP_LABELS} onChange={changeMap} />
          </SettingRow>

          <SettingRow
            title="Favorite Playstyle"
            subtitle="The playstyle badge shown on your public profile."
          >
            <SettingSelect value={favoritePlaystyle} options={PLAYSTYLE_OPTIONS} onChange={changePlaystyle} />
          </SettingRow>

          <SettingRow
            title="Common Bans"
            subtitle={`Strikers you usually ban. Pick up to ${MAX_BANS}. (${bans.length}/${MAX_BANS})`}
            vertical
          >
            <div className="flex flex-wrap gap-2">
              {characters.map(c => {
                const selected = bans.includes(c.id);
                const locked = !selected && bans.length >= MAX_BANS;
                return (
                  <button
                    key={c.id}
                    title={c.name}
                    disabled={locked}
                    onClick={() => toggleBan(c.id)}
                    className={`size-12 rounded-lg overflow-hidden border-2 transition-all duration-100 ${locked ? 'border-surface-border opacity-20 cursor-not-allowed' : selected ? 'border-match-loss cursor-pointer' : 'border-surface-border opacity-50 hover:opacity-80 cursor-pointer'}`}
                  >
                    <img src={c.images.portrait} alt={c.name} className="size-full object-cover" />
                  </button>
                );
              })}
            </div>
          </SettingRow>
        </SettingGroup>
      </div>
    </>
  );
}