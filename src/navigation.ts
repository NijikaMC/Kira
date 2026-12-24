import { ref } from 'vue';

const pagePaths = {
  home: '',
  dependency: 'dependencies',
  generator: 'generator',
  licenses: 'licenses',
} as const;

type Page = keyof typeof pagePaths;

// Resolve a relative build base against the document load, not the current route.
const entryUrl = performance.getEntriesByType('navigation')[0]?.name ?? location.href;
const siteRoot = new URL(import.meta.env.BASE_URL, entryUrl).pathname;

export const initialPage = pageFromPath(location.pathname) ?? 'home';
const dependencySearch = ref(initialPage === 'dependency' ? location.search : '');

export function sitePath(path: string) {
  return `${siteRoot}${path}`;
}

export function pagePath(target: Page) {
  const path = sitePath(pagePaths[target]);
  return target === 'dependency' ? path + dependencySearch.value : path;
}

export function pageFromPath(path: string): Page | undefined {
  const suffix = path.endsWith('/index.html') ? 'index.html' : '.html';
  const route = path.endsWith(suffix) ? path.slice(0, -suffix.length) : path;
  for (const key in pagePaths) {
    const page = key as Page;
    if (sitePath(pagePaths[page]) === route) return page;
  }
}

export function rememberDependencySearch() {
  const search = location.search;
  if (search === dependencySearch.value) return false;
  dependencySearch.value = search;
  return true;
}

export function replaceDependencySearch(values: Record<string, string | null>) {
  const url = new URL(location.href);
  if (pageFromPath(url.pathname) !== 'dependency') return;
  for (const key in values) {
    const value = values[key];
    if (value === null) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  }
  if (url.href !== location.href) history.replaceState(history.state, '', url);
  rememberDependencySearch();
}
