import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AiMiAPI } from '../../../core/constants';
import { getMapObjectFromCCID } from '../../../core/objects/maps';
import { getClampedPopoverPosition } from '../../../core/utilities/popover';
import { CombinedMaps, DetailedMap } from '../../../types/appAPI';
import { getCharacterFromId } from '../../../core/objects/characters';

function MapTile({ map }: { map: DetailedMap }) {
  const mapInfo = getMapObjectFromCCID(map.id);
  const [hovered, setHovered] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (hovered && triggerRef.current && popoverRef.current) {
      setPosition(getClampedPopoverPosition(
        triggerRef.current.getBoundingClientRect(),
        popoverRef.current.getBoundingClientRect(),
      ));
    }
  }, [hovered]);

  return (
    <motion.div
      ref={triggerRef}
      variants={{ hidden: { opacity: 0, scale: 0.92 }, show: { opacity: 1, scale: 1, transition: { duration: 0.2 } } }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="flex flex-col gap-1.5 rounded-lg p-2 hover:bg-surface-overlay transition-colors duration-200"
    >
      <div className="w-full aspect-video overflow-hidden rounded-md bg-surface-border border-surface-border border shadow-md">
        <img
          src={map.imageUrl}
          alt={map.name}
          className="w-full h-full object-cover"
        />
      </div>

      <AnimatePresence>
        {hovered && (
          <motion.div
            ref={popoverRef}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="fixed z-60 w-100 pointer-events-none"
            style={{ top: position.top, left: position.left }}
          >
            <div className="rounded-lg border border-surface-border bg-surface shadow-xl p-3">
              <p className="text-2xl font-bold text-char mb-1">{mapInfo.mapName}</p>
              <div className="text-sm text-char-secondary leading-relaxed whitespace-pre-line p-2">
                {mapInfo.description || 'No additional info for this map yet.'}
              </div>
              <div className="p-2">
                <div className="flex items-baseline gap-2 mb-3">
                  <p className="text-sm font-bold text-match-enemy">Top Bans:</p>
                  <p className="text-xs text-char-subtle">(from the latest 500 matches)</p>
                </div>
                {map.topBans.length === 0 ? (
                  <p className="text-sm text-char-secondary">No data</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {map.topBans.map((ban) => {
                      const character = getCharacterFromId(ban.characterId);
                      return (
                        <div key={ban.characterId} className="flex items-center gap-2 rounded-md bg-surface-subtle border border-surface-border pr-2">
                          {character && (
                            <img src={character.images.portrait} alt={character.name} className="w-8 h-8 rounded-l-md object-cover" />
                          )}
                          <span className="text-sm text-char">{character?.name ?? ban.characterId}</span>
                          <span className="text-xs text-char-subtle">{ban.count}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export function MapRotation() {
  const [maps, setMaps] = useState<DetailedMap[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${AiMiAPI}/v1/maps`)
      .then((r) => r.ok ? r.json() as Promise<CombinedMaps> : Promise.reject())
      .then((data) => setMaps(data.active))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="bg-surface-subtle border border-surface-border rounded-xl p-4">
      <p className="text-xs uppercase font-semibold tracking-widest text-char-subtle mb-3">
        Current Maps in Rotation
      </p>

      {loading ? (
        <div className="flex items-center justify-center py-8">
          <div className="w-6 h-6 rounded-full border-2 border-surface-overlay border-t-primary animate-spin" />
        </div>
      ) : maps.length === 0 ? (
        <p className="text-center py-8 text-zinc-500 text-sm">No maps in rotation.</p>
      ) : (
        <motion.div
          initial="hidden"
          animate="show"
          variants={{ show: { transition: { staggerChildren: 0.04, delayChildren: 0.05 } } }}
          className="grid grid-cols-3 xl:grid-cols-5 gap-1"
        >
          {maps.map((map) => (
            <MapTile key={map.id} map={map} />
          ))}
        </motion.div>
      )}
    </div>
  );
}
