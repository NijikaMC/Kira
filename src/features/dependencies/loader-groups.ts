import { dependencies } from './nijika';

const neoForgeIds = {
  base: ['neoforge', 'legacyneoforge'],
  neoGradle: ['neoforge', 'neogradle', 'parchment'],
  modern: ['neoforge', 'moddevgradle', 'neogradle', 'parchment'],
  legacy: ['legacyneoforge', 'legacy-moddevgradle', 'parchment'],
};

export const loaderGroups = {
  neoforge: { name: dependencies.neoforge.name, ids: neoForgeIds.base },
  forge: { name: dependencies.forge.name, ids: ['forge', 'forgegradle', 'parchment'] },
  fabric: { name: 'Fabric', ids: ['fabric-loader', 'fabric-api', 'yarn'] },
  quilt: { name: 'Quilt', ids: ['quilt-loader', 'quilt-mappings'] },
};
export type LoaderId = keyof typeof loaderGroups;

const forgeLegacyIds = [...loaderGroups.forge.ids, 'legacy-moddevgradle'];

function supportsLegacyForge(target: string) {
  const release = /^1\.(\d+)(?:\.(\d+))?$/.exec(target);
  if (!release) return false;
  const minor = Number(release[1]);
  const patch = Number(release[2] ?? 0);
  return (minor === 17 && patch >= 1) || minor === 18 || minor === 19 || (minor === 20 && patch <= 1);
}

export function dependencyIdsFor(loader: LoaderId, target: string): readonly string[] {
  if (loader === 'forge' && supportsLegacyForge(target)) return forgeLegacyIds;
  if (loader !== 'neoforge') return loaderGroups[loader].ids;
  if (target === '1.20.1') return neoForgeIds.legacy;
  const release = /^(\d+)\.(\d+)(?:[.+-]|$)/.exec(target);
  if (target === '1.20.4' || target === '1.20.6'
    || (release && (Number(release[1]) > 1 || (release[1] === '1' && Number(release[2]) >= 21)))) {
    return neoForgeIds.modern;
  }
  if (target === '1.20.2' || target === '1.20.3' || target === '1.20.5') return neoForgeIds.neoGradle;
  return neoForgeIds.base;
}
