import { filterMinecraftVersions, sortMavenVersions } from 'nijika-wasm';
import type { LoaderId } from './loader-groups';
import { loadDependencyVersions, type LoadedDependency } from './nijika';

type MavenLoader = Extract<LoaderId, 'neoforge' | 'forge'>;
type MavenStrategy = MavenLoader | 'legacyneoforge';

export interface GameVersion {
  version: string;
  stable: boolean;
}

interface LoaderCatalog {
  versions: GameVersion[];
  incomplete: boolean;
}

const gameEndpoints = {
  fabric: 'https://meta.fabricmc.net/v2/versions/game',
  quilt: 'https://meta.quiltmc.org/v3/versions/game',
};
const mavenLoaders: Record<MavenLoader, readonly MavenStrategy[]> = {
  forge: ['forge'],
  neoforge: ['neoforge', 'legacyneoforge'],
};
const catalogs = new Map<LoaderId, Promise<LoaderCatalog>>();

function isGameVersion(value: unknown): value is GameVersion {
  return typeof value === 'object' && value !== null
    && 'version' in value && typeof value.version === 'string' && value.version.length > 0
    && 'stable' in value && typeof value.stable === 'boolean';
}

async function loadOfficialCatalog(loader: keyof typeof gameEndpoints): Promise<LoaderCatalog> {
  const response = await fetch(gameEndpoints[loader], { signal: AbortSignal.timeout(8_000) });
  if (!response.ok) throw new Error(`版本目录返回 HTTP ${response.status}`);
  const entries: unknown = await response.json();
  if (!Array.isArray(entries) || !entries.every(isGameVersion)) {
    throw new Error('加载器版本目录格式无效');
  }
  return { versions: entries, incomplete: false };
}

// Extract candidates to avoid checking the entire Maven repository for each target.
// Nijika still decides whether a package version actually supports the candidate.
function encodedTarget(strategy: MavenStrategy, version: string): string | undefined {
  if (strategy === 'legacyneoforge') return '1.20.1';
  if (strategy === 'forge') {
    const dash = version.indexOf('-');
    return dash > 0 ? version.slice(0, dash) : undefined;
  }

  const [loader, prerelease] = version.split('+', 2);
  const [major, minor, patch, build] = loader.split('-', 1)[0].split('.');
  if (minor === undefined) return;
  if (major === '20' || major === '21') {
    return minor === '0' ? `1.${major}` : `1.${major}.${minor}`;
  }
  if (build === undefined) return;
  const release = patch === '0' ? `${major}.${minor}` : `${major}.${minor}.${patch}`;
  return prerelease ? `${release}-${prerelease}` : release;
}

function confirmTargets(data: LoadedDependency, strategy: MavenStrategy, targets: Set<string>) {
  const candidates = new Map<string, string[]>();
  for (const version of data.versionIds) {
    const target = encodedTarget(strategy, version);
    if (!target || targets.has(target)) continue;
    const bucket = candidates.get(target);
    if (bucket) bucket.push(version);
    else candidates.set(target, [version]);
  }
  for (const [target, versions] of candidates) {
    if (filterMinecraftVersions(versions, target, strategy).some(({ compatibility }) => compatibility === 'compatible')) {
      targets.add(target);
    }
  }
}

async function loadMavenCatalog(loader: MavenLoader): Promise<LoaderCatalog> {
  const strategies = mavenLoaders[loader];
  const results = await Promise.allSettled(strategies.map((id) => loadDependencyVersions(id)));
  const targets = new Set<string>();
  let loadedCount = 0;
  for (const [index, entry] of results.entries()) {
    if (entry.status !== 'fulfilled' || !entry.value.result.successfulRepositories.length) continue;
    loadedCount++;
    confirmTargets(entry.value, strategies[index], targets);
  }
  if (loadedCount === 0) throw new Error('无法从 Maven 仓库确认支持的版本');

  const versions = sortMavenVersions([...targets]).reverse().map((version) => ({ version, stable: !version.includes('-') }));
  return { versions, incomplete: loadedCount !== results.length };
}

export function loadLoaderCatalog(loader: LoaderId): Promise<LoaderCatalog> {
  const cached = catalogs.get(loader);
  if (cached) return cached;

  const fetchCatalog = loader === 'forge' || loader === 'neoforge' ? loadMavenCatalog(loader) : loadOfficialCatalog(loader);
  const pending = fetchCatalog.then((catalog) => {
    if (catalog.incomplete) catalogs.delete(loader);
    return catalog;
  }, (error: unknown) => {
    catalogs.delete(loader);
    throw error;
  });
  catalogs.set(loader, pending);
  return pending;
}
