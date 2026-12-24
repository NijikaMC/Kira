<script setup lang="ts">
import { defineAsyncComponent, nextTick, onMounted, onUnmounted, ref, useTemplateRef, watchEffect } from 'vue';
import IconGitHub from '~icons/octicon/mark-github-24';
import AppHeader from './components/AppHeader.vue';
import { locale, messages } from './locales/i18n';
import { initialPage, pageFromPath, pagePath, rememberDependencySearch } from './navigation';
import GeneratorPage from './pages/GeneratorPage.vue';
import HomePage from './pages/HomePage.vue';
import LicensesPage from './pages/LicensesPage.vue';

const DependencyPage = defineAsyncComponent(() => import('./pages/DependencyPage.vue'));
const page = ref(initialPage);
const dependencyEntry = ref(0);
const content = useTemplateRef<HTMLDivElement>('content');

const pageTitleKeys = {
  home: 'homeNavigation',
  generator: 'generatorStatusTitle',
  dependency: 'dependencies',
  licenses: 'licenses',
} as const;

watchEffect(() => {
  document.documentElement.lang = locale.value;
  const text = messages.value;
  document.title = `${text.pageTitle} · ${text[pageTitleKeys[page.value]]}`;
});

async function showPage(target: typeof initialPage, scrollToTop = false) {
  if (target === 'dependency' && rememberDependencySearch() && page.value === target) dependencyEntry.value++;
  page.value = target;
  await nextTick();
  const region = content.value;
  (region?.querySelector('main') ?? region)?.focus({ preventScroll: true });
  if (scrollToTop) window.scrollTo(0, 0);
}

function onPageLink(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (!(event.target instanceof Element)) return;
  const link = event.target.closest('a[href]');
  if (!(link instanceof HTMLAnchorElement) || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
  const url = new URL(link.href);
  if (url.origin !== location.origin || url.hash) return;
  const target = pageFromPath(url.pathname);
  if (!target) return;

  event.preventDefault();
  if (url.href !== location.href) history.pushState(null, '', url);
  void showPage(target, true);
}

function onPopState() {
  const target = pageFromPath(location.pathname);
  if (target) void showPage(target);
}

onMounted(() => {
  document.addEventListener('click', onPageLink);
  window.addEventListener('popstate', onPopState);
});
onUnmounted(() => {
  document.removeEventListener('click', onPageLink);
  window.removeEventListener('popstate', onPopState);
});
</script>

<template>
  <AppHeader :page="page" />
  <div ref="content" class="page-content" tabindex="-1">
    <HomePage v-if="page === 'home'" />
    <GeneratorPage v-else-if="page === 'generator'" />
    <LicensesPage v-else-if="page === 'licenses'" />
    <DependencyPage v-else :key="dependencyEntry" />
  </div>
  <footer class="site-footer">
    <div class="footer-inner">
      <div class="footer-info">
        <div class="footer-brand">
          <span>{{ messages.pageTitle }}</span>
          <a :href="pagePath('licenses')" :aria-current="page === 'licenses' ? 'page' : undefined">{{ messages.licenses }}</a>
        </div>
        <p>{{ messages.iconCredit }}</p>
      </div>
      <a
        class="footer-repository" href="https://github.com/NijikaMC/Kira"
        target="_blank" rel="noopener" :aria-label="messages.sourceRepository(messages.pageTitle)"
      >
        <IconGitHub width="24" height="24" aria-hidden="true" />
      </a>
    </div>
  </footer>
</template>

<style scoped>
.page-content { display: flex; flex: 1; flex-direction: column; }
.site-footer { margin-top: 1.5rem; padding: 1rem; color: var(--muted); background: var(--footer); font-size: .875rem; }
.footer-inner { max-width: 78rem; margin-inline: auto; display: flex; align-items: center; justify-content: space-between; gap: .75rem; }
.footer-info { min-inline-size: 0; display: grid; gap: .25rem; }
.footer-brand { display: flex; align-items: baseline; gap: .75rem; }
.footer-repository {
  flex: none;
  display: grid;
  place-items: center;
  inline-size: 2.75rem;
  block-size: 2.75rem;
  border-radius: var(--radius);
  color: var(--fg);
}
.footer-repository:hover { background: var(--surface); }
</style>
