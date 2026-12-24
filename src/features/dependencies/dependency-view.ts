import { computed, shallowReactive, watch } from 'vue';
import { formatDependencySnippet, type DependencyFormat, type DependencySnippet, type ParchmentImport } from './gradle';
import { dependencyQueryKey, loadDependencyVersions, matchDependencyVersions, type LoadedDependency } from './nijika';

type Failure = { state: 'failed'; errors?: LoadedDependency['result']['errors'] };
type Loading = { state: 'loading' };
type Query = Loading | Failure | {
  state: 'ready';
  data: LoadedDependency;
  matchCache?: { target: string; matches: ReturnType<typeof matchDependencyVersions> };
};
export type CardView = { id: string } & (Loading | Failure | {
  state: 'ready';
  version: string;
  snippet: DependencySnippet;
});
export type CopyKind = 'version' | 'code';

export function useDependencyViews(
  ids: () => readonly string[],
  target: () => string,
  stableOnly: () => boolean,
  format: () => DependencyFormat,
  parchmentImport: () => ParchmentImport,
) {
  const queries = shallowReactive<Partial<Record<string, Query>>>({});
  watch([ids, target], ([dependencyIds, version]) => {
    if (!version) return;
    for (const id of dependencyIds) {
      const key = dependencyQueryKey(id, version);
      const query = queries[key];
      if (query && query.state !== 'failed') continue;
      queries[key] = { state: 'loading' };
      void loadDependencyVersions(id, version).then((data) => {
        queries[key] = data.result.successfulRepositories.length || data.missing
          ? { state: 'ready', data }
          : { state: 'failed', errors: data.result.errors };
      }, () => {
        queries[key] = { state: 'failed' };
      });
    }
  }, { immediate: true });

  return computed(() => {
    const views: CardView[] = [];
    const version = target();
    if (!version) return views;
    const stable = stableOnly();
    const selectedFormat = format();
    const dependencyIds = ids();
    const forge = dependencyIds.includes('forge');
    for (const id of dependencyIds) {
      const query = queries[dependencyQueryKey(id, version)];
      if (!query || query.state === 'loading') {
        views.push({ id, state: 'loading' });
        continue;
      }
      if (query.state === 'failed') {
        views.push({ id, ...query });
        continue;
      }
      const { data } = query;
      const { versions } = data.result;
      if (!versions.length) continue;
      if (query.matchCache?.target !== version) {
        query.matchCache = { target: version, matches: matchDependencyVersions(data, version) };
      }
      const { matches } = query.matchCache;
      // ForgeGradle 7 rejects Parchment snapshots.
      const releasesOnly = stable || (id === 'parchment' && forge);
      for (let i = versions.length - 1; i >= 0; i--) {
        const candidate = versions[i];
        const { compatibility } = matches[i];
        if (releasesOnly && !candidate.stable) continue;
        if (compatibility !== 'compatible' && compatibility !== 'skip') continue;
        const importConfig = id === 'parchment' && selectedFormat !== 'coordinate' ? parchmentImport() : undefined;
        views.push({
          id, state: 'ready', version: candidate.version,
          snippet: formatDependencySnippet(data.dependency, candidate.version, selectedFormat, version, dependencyIds, importConfig),
        });
        break;
      }
    }
    return views;
  });
}
