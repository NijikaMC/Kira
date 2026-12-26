import { computed, shallowReactive, watch } from 'vue';
import { formatDependencySnippet, selectImport, supportsModDevVersion, type DependencyFormat, type DependencySnippet, type ImportSettings } from './gradle';
import { dependencyQueryKey, loadDependencyVersions, matchDependencyVersions, type LoadedDependency } from './nijika';

type Failure = { state: 'failed'; errors?: LoadedDependency['result']['errors'] };
type Loading = { state: 'loading' };
type Query = Loading | Failure | {
  state: 'ready';
  data: LoadedDependency;
  matchCache?: { target: string; matches: ReturnType<typeof matchDependencyVersions> };
};
type Card<T> = { id: string } & (Loading | Failure | ({ state: 'ready'; version: string } & T));
type MatchedCard = Card<{ dependency: LoadedDependency['dependency'] }>;
export type CardView = Card<{ snippet: DependencySnippet }>;
export type CopyKind = 'version' | 'repository' | 'code';

export function useDependencyViews(
  ids: () => readonly string[],
  target: () => string,
  stableOnly: () => boolean,
  format: () => DependencyFormat,
  settings: Readonly<ImportSettings>,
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

  const matches = computed(() => {
    const views: MatchedCard[] = [];
    const version = target();
    if (!version) return views;
    const stable = stableOnly();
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
      let selected: string | undefined;
      for (let i = versions.length - 1; i >= 0; i--) {
        const candidate = versions[i];
        const { compatibility } = matches[i];
        if (releasesOnly && !candidate.stable) continue;
        if (compatibility !== 'compatible' && compatibility !== 'skip') continue;
        // Prefer a version usable by both plugins, but keep a Loom-only match under the stable filter.
        if (!supportsModDevVersion(data.dependency.strategy, candidate.version, version)) {
          selected ??= candidate.version;
          continue;
        }
        selected = candidate.version;
        break;
      }
      if (!selected) continue;
      views.push({ id, state: 'ready', version: selected, dependency: data.dependency });
    }
    return views;
  });

  const selector = computed(() => {
    if (format() === 'coordinate') return;
    let applicable = false;
    for (const card of matches.value) {
      if (card.state !== 'ready') continue;
      if (!supportsModDevVersion(card.dependency.strategy, card.version, target())) return;
      if (card.id === 'neoforge' || card.id === 'legacyneoforge' || card.id === 'forge' || card.id === 'parchment') applicable = true;
    }
    if (applicable) return selectImport(ids(), settings.method);
  });

  const cards = computed(() => {
    const selectedFormat = format();
    const method = selector.value?.selected.method ?? 'loom';
    return matches.value.map((card): CardView => {
      if (card.state !== 'ready') return card;
      const { id, dependency, version } = card;
      return {
        id, state: 'ready', version,
        snippet: formatDependencySnippet(dependency, version, selectedFormat, target(), ids(), method, settings.file),
      };
    });
  });
  return { cards, selector };
}
