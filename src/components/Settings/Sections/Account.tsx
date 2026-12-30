import { useEffect, useState } from "react";
import { WarningIcon } from "@phosphor-icons/react";
import { PlaystyleEnum, playstyleToEnum } from "../../../core/overlay";
import { fetchAppAPI } from "../../../core/utilities/appAPI";
import { MAPS } from "../../../core/objects/maps";
import { characters } from "../../../core/objects/characters";
import { PlaystyleType } from "../../../types/clarion";
import { useToast } from "../../UI/Toast";
import { SettingGroup, SettingRow } from "../SettingRow";
import { SettingSelect } from "../SettingSelect";
import { PATCHPlayerProfile } from "../../../types/appAPI";
import { getPlaystyleClass, getPlaystyleIcon } from "../../../core/utilities/players";
import clsx from "clsx";

type ProfileUpdate = Partial<PATCHPlayerProfile>;

const EMPTY_PROFILE: PATCHPlayerProfile = { favoriteMapId: null, favoritePlaystyle: [], commonBansById: [] };

// In-memory cache so re-opening settings doesn't refetch. Lives until the app reloads.
let cachedProfile: PATCHPlayerProfile | null = null;

async function fetchProfile(): Promise<PATCHPlayerProfile> {
  const res = await fetchAppAPI('/v1/profile/', 'GET');
  if (!res?.ok) return EMPTY_PROFILE; // 404 = no profile set yet
  const data = await res.json() as Partial<PATCHPlayerProfile>;
  return { ...EMPTY_PROFILE, ...data };
}

async function updateProfile(patch: ProfileUpdate): Promise<boolean> {
  const res = await fetchAppAPI('/v1/profile', 'PATCH', JSON.stringify(patch));
  if (res?.ok && cachedProfile) cachedProfile = { ...cachedProfile, ...patch };
  return !!res?.ok;
}

const NONE = 'None';
const MAX_BANS = 2;
const MAP_OPTIONS = [NONE, ...MAPS.filter(m => m.category === 'Normal').map(m => m.mapId)];
const MAP_LABELS = Object.fromEntries(MAPS.map(m => [m.mapId, m.mapName]));
const PLAYSTYLE_OPTIONS = Object.keys(playstyleToEnum).filter(p => !p.startsWith('Generic')) as PlaystyleType[];

export function AccountSettings() {
  const { toast } = useToast();
  const [loaded, setLoaded] = useState(cachedProfile !== null);
  const [favoriteMap, setFavoriteMap] = useState<string>(cachedProfile?.favoriteMapId ?? NONE);
  const [playstyles, setPlaystyles] = useState<PlaystyleEnum[]>(cachedProfile?.favoritePlaystyle ?? []);
  const [bans, setBans] = useState<string[]>(cachedProfile?.commonBansById ?? []);

  const patInvalid = sessionStorage.getItem('isPATValid') === 'false';
  const disabled = !loaded || patInvalid;

  useEffect(() => {
    // Without a valid PAT the fetch would fail and cache an empty profile
    if (cachedProfile || patInvalid) return;
    let cancelled = false;
    fetchProfile().then(profile => {
      cachedProfile = profile;
      if (cancelled) return;
      setFavoriteMap(profile.favoriteMapId ?? NONE);
      setPlaystyles(profile.favoritePlaystyle);
      setBans(profile.commonBansById);
      setLoaded(true);
    });
    return () => { cancelled = true; };
  }, []);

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

  function togglePlaystyle(ps: PlaystyleEnum) {
    const prev = playstyles;
    const next = prev.includes(ps) ? prev.filter(p => p !== ps) : [...prev, ps];
    setPlaystyles(next);
    save({ favoritePlaystyle: next }, () => setPlaystyles(prev));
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
      {patInvalid && (
        <div className="flex items-center gap-2 mb-4 px-4 py-1.5 rounded-xl border border-surface-border bg-surface-subtle text-char-subtle text-xs font-medium">
          <WarningIcon size={14} weight="fill" className="shrink-0 text-tertiary" />
          Your account could not be validated, so profile options can't be changed right now. Please open the game to make changes.
        </div>
      )}

      <SettingGroup label="Player Profile Options">
        <SettingRow
          title="Favorite Map"
          subtitle="Shown on your public profile."
          disabled={disabled}
        >
          <SettingSelect value={favoriteMap} options={MAP_OPTIONS} labels={MAP_LABELS} onChange={changeMap} />
        </SettingRow>

        <SettingRow
          title="Preferred Playstyles"
          subtitle="The playstyle badges shown on your public profile."
          vertical
          disabled={disabled}
        >
          <div className="flex flex-wrap gap-2">
            {PLAYSTYLE_OPTIONS.map(label => {
              const ps = playstyleToEnum[label];
              const selected = playstyles.includes(ps);
              const PsIcon = getPlaystyleIcon(label);
              return (
                <button
                  key={ps}
                  onClick={() => togglePlaystyle(ps)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-2 text-sm font-medium transition-all duration-100 cursor-pointer ${selected ? 'border-primary text-char' : 'border-surface-border text-char-secondary opacity-75 hover:opacity-100'}`}
                >
                  <PsIcon size={16} weight="duotone" className={clsx('shrink-0', getPlaystyleClass(label))} />
                  {label}
                </button>
              );
            })}
          </div>
        </SettingRow>

        <SettingRow
          title="Common Bans"
          subtitle={`Strikers you don't like playing against. Only your teammates can see this. (${bans.length}/${MAX_BANS})`}
          vertical
          disabled={disabled}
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
                  className={`size-16 rounded-lg overflow-hidden border-2 transition-all duration-100 ${locked ? 'border-surface-border opacity-20 cursor-not-allowed' : selected ? 'border-match-loss p-0.5 cursor-pointer' : 'border-surface-border opacity-50 hover:opacity-80 cursor-pointer'}`}
                >
                  <img src={c.images.portrait} alt={c.name} className="size-full object-cover" />
                </button>
              );
            })}
          </div>
        </SettingRow>
      </SettingGroup>
    </>
  );
}
