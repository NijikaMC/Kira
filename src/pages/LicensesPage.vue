<script setup lang="ts">
import { shallowReactive } from 'vue';
import IconChevronDown from '~icons/fluent/chevron-down-16-regular';
import IconGitHub from '~icons/octicon/mark-github-24';
import { messages } from '../locales/i18n';
import { sitePath } from '../navigation';

const licenseGroups = [
  {
    title: 'siteLicense',
    licenses: [{ name: 'Kira', path: 'licenses/kira.txt', repository: null }],
  },
  {
    title: 'thirdPartyLicenses',
    licenses: [
      { name: 'Nijika [WASM]', path: 'licenses/nijika-wasm.txt', repository: 'https://github.com/NijikaMC/Nijika' },
      { name: 'Fluent UI System Icons', path: 'licenses/fluent-ui-system-icons.txt', repository: 'https://github.com/microsoft/fluentui-system-icons' },
    ],
  },
] as const;
const paragraphs = shallowReactive<Partial<Record<string, string[] | null>>>({});

async function loadLicense(path: string, event: Event) {
  if (!(event.currentTarget as HTMLDetailsElement).open || Object.hasOwn(paragraphs, path)) return;
  paragraphs[path] = undefined;
  try {
    const response = await fetch(sitePath(path), { headers: { Accept: 'text/plain' } });
    paragraphs[path] = response.ok ? (await response.text()).trim().split(/\r?\n\r?\n/) : null;
  } catch {
    paragraphs[path] = null;
  }
}
</script>

<template>
  <main id="licenses" class="page-layout" aria-labelledby="licenses-title" tabindex="-1">
    <div class="license-layout">
      <h1 id="licenses-title">{{ messages.licenses }}</h1>
      <section
        v-for="group in licenseGroups" :key="group.title"
        class="panel license-group" :aria-labelledby="`license-${group.title}`"
      >
        <h2 :id="`license-${group.title}`">{{ messages[group.title] }}</h2>
        <details v-for="license in group.licenses" :key="license.path" class="license-notice" @toggle="loadLicense(license.path, $event)">
          <summary class="license-summary" :aria-labelledby="`license-name-${license.path}`">
            <span class="license-summary-label">
              <span :id="`license-name-${license.path}`">{{ license.name }} (MIT)</span>
              <a
                v-if="license.repository" class="license-repository" :href="license.repository"
                target="_blank" rel="noopener" :aria-label="messages.sourceRepository(license.name)"
              >
                <IconGitHub width="20" height="20" aria-hidden="true" />
              </a>
            </span>
            <IconChevronDown class="license-chevron" width="16" height="16" aria-hidden="true" />
          </summary>
          <p v-if="paragraphs[license.path] === undefined" class="status">{{ messages.licenseLoading }}</p>
          <p v-else-if="paragraphs[license.path] === null" class="status license-error">{{ messages.licenseLoadFailed }}</p>
          <div v-else class="license-text" lang="en">
            <p v-for="(paragraph, index) in paragraphs[license.path]" :key="index">{{ paragraph }}</p>
          </div>
        </details>
      </section>
    </div>
  </main>
</template>

<style scoped>
.license-layout { max-width: 52rem; margin-inline: auto; display: grid; gap: 1rem; }
.license-layout h1 { margin: 0; }
.license-group h2 { font-size: 1.25rem; }
.license-notice { --license-control-size: 2.75rem; margin-top: .5rem; }
.license-notice + .license-notice { padding-top: .5rem; border-top: 1px solid var(--line); }
.license-repository {
  flex: none;
  display: grid;
  place-items: center;
  inline-size: var(--license-control-size);
  block-size: var(--license-control-size);
  border-radius: var(--radius);
}
.license-repository:hover { background: var(--surface); }
.license-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: .5rem;
  min-block-size: var(--license-control-size);
  list-style: none;
  cursor: pointer;
  font-size: 1.125rem;
  font-weight: 700;
}
.license-summary::-webkit-details-marker { display: none; }
.license-summary-label { display: flex; align-items: center; min-inline-size: 0; gap: .25rem; }
.license-chevron { flex: none; }
.license-notice[open] .license-chevron { transform: rotate(180deg); }
.license-text { display: grid; gap: .75rem; margin-top: .5rem; font-size: .875rem; overflow-wrap: anywhere; }
.license-error { color: var(--error); }
</style>
