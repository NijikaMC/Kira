<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue';
import IconCheckmark from '~icons/fluent/checkmark-16-regular';
import IconChevronDown from '~icons/fluent/chevron-down-16-regular';
import AppDropdown from '../AppDropdown.vue';
import { messages, type TextKey } from '../../locales/i18n';
import type { LoaderId } from '../../features/dependencies/loader-groups';
import { loadLoaderCatalog, type GameVersion } from '../../features/dependencies/loader-versions';

const props = defineProps<{ loader: LoaderId; initialVersion: string }>();
const stableOnly = defineModel<boolean>('stableOnly', { required: true });
const emit = defineEmits<{ select: [version: string, message?: TextKey] }>();
const open = ref(false);
const versions = shallowRef<readonly GameVersion[]>([]);
const status = ref<TextKey>();
const manual = ref(false);
const manualValue = ref('');
const releaseOnly = ref(false);
const selected = ref(props.initialVersion);
const search = ref('');
const active = ref('');
const searchInput = ref<HTMLInputElement | null>(null);
const list = ref<HTMLElement | null>(null);
let manualTimer: number | undefined;

watch(open, (visible) => {
  if (visible) search.value = '';
}, { flush: 'sync' });

const groups = [
  { key: 'releases', id: 'minecraft-releases', label: 'releases' },
  { key: 'others', id: 'minecraft-others', label: 'otherVersions' },
] as const;
const emptyOptions = { releases: [], others: [], ordered: [] };
const filtered = computed(() => {
  if (!open.value) return emptyOptions;
  const term = search.value.trim().toLowerCase();
  const releases: string[] = [];
  const others: string[] = [];
  for (const { version, stable } of versions.value) {
    if ((releaseOnly.value && !stable) || (term && !version.toLowerCase().includes(term))) continue;
    (stable ? releases : others).push(version);
  }
  return { releases, others, ordered: releases.concat(others) };
});
watch(filtered, ({ ordered }) => {
  active.value = ordered.includes(selected.value) ? selected.value : ordered[0] ?? '';
}, { flush: 'sync' });

watch(() => props.loader, async (loader, _, onCleanup) => {
  let current = true;
  onCleanup(() => {
    current = false;
    window.clearTimeout(manualTimer);
  });
  open.value = false;
  versions.value = [];
  manual.value = false;
  status.value = 'catalogLoading';
  const catalog = await loadLoaderCatalog(loader).catch(() => null);
  if (!current) return;
  if (!catalog) {
    status.value = 'catalogFailed';
    manualValue.value = selected.value;
    manual.value = true;
    if (selected.value) emit('select', selected.value);
    else emit('select', '', 'enterMinecraft');
    return;
  }
  const { versions: supported, incomplete } = catalog;
  if (supported.length === 0) {
    status.value = incomplete ? 'catalogIncompleteEmpty' : 'catalogEmpty';
    emit('select', '', 'noVersionToSelect');
    return;
  }
  status.value = incomplete ? 'catalogIncomplete' : undefined;
  versions.value = supported;
  const requested = selected.value || '1.21.1';
  const selection = supported.find(({ version }) => version === requested)
    ?? supported.find(({ stable }) => stable) ?? supported[0];
  choose(selection.version);
}, { immediate: true });

function choose(version: string) {
  selected.value = version;
  emit('select', version);
}

function selectOption(version: string, close: () => void) {
  choose(version);
  close();
}

function findOption(version: string) {
  return list.value?.querySelector<HTMLButtonElement>(`button[value="${CSS.escape(version)}"]`);
}

function onOpened() {
  const container = list.value;
  const option = findOption(selected.value);
  if (container && option) {
    const bounds = container.getBoundingClientRect();
    const row = option.getBoundingClientRect();
    if (row.top < bounds.top) container.scrollTop += row.top - bounds.top;
    else if (row.bottom > bounds.bottom) container.scrollTop += row.bottom - bounds.bottom;
  } else if (container) {
    container.scrollTop = 0;
  }
  // On touchscreens, keep the keyboard out of the way until the user taps search.
  if (!window.matchMedia('(pointer: coarse)').matches) searchInput.value?.focus({ preventScroll: true });
}

function onSearchKey(event: KeyboardEvent, close: () => void) {
  if (event.isComposing || !active.value) return;
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    findOption(active.value)?.focus();
  } else if (event.key === 'Enter') {
    event.preventDefault();
    const term = search.value.trim().toLowerCase();
    const exact = filtered.value.ordered.find((version) => version.toLowerCase() === term);
    selectOption(exact ?? active.value, close);
  }
}

function onOptionKey(event: KeyboardEvent, version: string) {
  if (event.isComposing) return;
  const options = filtered.value.ordered;
  const index = options.indexOf(version);
  const last = options.length - 1;
  let next: number;
  switch (event.key) {
    case 'ArrowDown': next = Math.min(index + 1, last); break;
    case 'ArrowUp': next = Math.max(index - 1, 0); break;
    case 'Home': next = 0; break;
    case 'End': next = last; break;
    default: return;
  }
  event.preventDefault();
  active.value = options[next];
  findOption(active.value)?.focus();
}

function onManualInput(event: Event) {
  window.clearTimeout(manualTimer);
  manualValue.value = (event.target as HTMLInputElement).value;
  const version = manualValue.value.trim();
  if (version) {
    emit('select', '', 'waitingForMinecraft');
    manualTimer = window.setTimeout(() => choose(version), 250);
  } else {
    selected.value = '';
    emit('select', '', 'enterMinecraft');
  }
}
</script>

<template>
  <section id="version-picker" class="panel" aria-labelledby="versions-title" tabindex="-1">
    <slot name="loader" />
    <h2 id="versions-title">{{ messages.minecraftVersion }}</h2>
    <p id="catalog-status" class="help" role="status" :hidden="!status">{{ status ? messages[status] : '' }}</p>
    <AppDropdown
      v-if="versions.length" v-model:open="open" class="version-catalog"
      :trigger-attrs="{ id: 'minecraft-trigger', class: 'field-trigger', 'aria-labelledby': 'versions-title minecraft-selected' }"
      :panel-attrs="{ class: 'version-menu' }" @opened="onOpened"
    >
      <template #trigger>
        <span id="minecraft-selected">{{ selected }}</span>
        <IconChevronDown width="16" height="16" aria-hidden="true" />
      </template>
      <template #default="{ close }">
        <input
          id="minecraft-search" ref="searchInput" v-model="search" class="minecraft-input" type="search"
          :aria-label="messages.searchVersions" aria-controls="minecraft" :placeholder="messages.searchPlaceholder"
          autocomplete="off" spellcheck="false" @keydown="onSearchKey($event, close)"
        >
        <label class="version-checkbox">
          <input id="minecraft-release-only" v-model="releaseOnly" type="checkbox">
          <IconCheckmark v-if="releaseOnly" class="checkbox-check" aria-hidden="true" />
          <span>{{ messages.releasesOnly }}</span>
        </label>
        <div id="minecraft" ref="list" class="version-list" role="listbox" aria-labelledby="versions-title" aria-describedby="minecraft-count" :hidden="!filtered.ordered.length">
          <template v-for="group in groups" :key="group.key">
            <div v-if="filtered[group.key].length" :id="group.id" role="group" :aria-label="messages[group.label]">
              <div class="version-group-title" aria-hidden="true">{{ messages[group.label] }}</div>
              <button
                v-for="version in filtered[group.key]" :key="version" type="button" class="dropdown-option" role="option"
                :value="version" :aria-selected="version === selected" :tabindex="version === active ? 0 : -1"
                @click="selectOption(version, close)" @keydown="onOptionKey($event, version)"
              >
                {{ version }}
                <IconCheckmark v-if="version === selected" class="dropdown-check" width="16" height="16" aria-hidden="true" />
              </button>
            </div>
          </template>
        </div>
        <p id="minecraft-count" class="version-count" role="status">{{ filtered.ordered.length ? messages.versionCount(filtered.ordered.length) : messages.noVersionMatches }}</p>
      </template>
    </AppDropdown>
    <input
      id="manual-minecraft" class="minecraft-input manual-minecraft" :hidden="!manual" :value="manualValue"
      :aria-label="messages.manualVersion" :placeholder="messages.manualPlaceholder" autocomplete="off" spellcheck="false"
      @input="onManualInput"
    >
    <label class="version-checkbox">
      <input id="stable" v-model="stableOnly" type="checkbox">
      <IconCheckmark v-if="stableOnly" class="checkbox-check" aria-hidden="true" />
      <span>{{ messages.stableOnly }}</span>
    </label>
  </section>
</template>

<style scoped>
h2 { font-weight: 700; font-size: 1.125rem; }
.minecraft-input {
  width: 100%;
  min-width: 0;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--surface);
  padding: .45rem .65rem;
}
.manual-minecraft { margin-top: .75rem; }
.version-catalog { margin-top: .65rem; }
.version-catalog :deep(.version-menu) { inset-inline-start: 0; gap: .4rem; padding: .55rem; }
.version-list { max-height: 11rem; overflow-y: auto; scrollbar-width: thin; scrollbar-color: var(--muted) var(--panel); }
.version-list .dropdown-option { white-space: normal; overflow-wrap: anywhere; }
.version-list .dropdown-option:focus-visible { outline-offset: -2px; }
.version-group-title, .version-count { color: var(--muted); font-size: .8rem; }
.version-group-title { padding: .25rem .4rem; }

#version-picker > .version-checkbox { margin-top: .75rem; }
.version-menu > .version-checkbox { margin-top: .25rem; }
.version-checkbox { position: relative; display: flex; align-items: center; gap: .45rem; width: fit-content; min-height: 1.5rem; font-size: .875rem; cursor: pointer; }
.version-checkbox input {
  appearance: none;
  flex: none;
  width: 1rem;
  height: 1rem;
  margin: 0;
  border: 1px solid var(--muted);
  border-radius: calc(var(--radius) / 2);
  background: var(--surface);
  cursor: inherit;
}
.version-checkbox input:checked {
  border-color: var(--primary);
  background: var(--primary);
}
.checkbox-check {
  position: absolute;
  inset-inline-start: .125rem;
  inset-block-start: 50%;
  inline-size: .75rem;
  block-size: .75rem;
  transform: translateY(-50%);
  color: var(--primary-fg);
  pointer-events: none;
}

@media (width < 40rem) {
  #version-picker {
    container-type: inline-size;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: .25rem .5rem;
    padding-block-end: .375rem;
  }
  #version-picker:has(details[open]) { position: relative; z-index: 2; }
  h2 { grid-area: 1 / 2; font-size: .875rem; }
  #catalog-status { grid-column: 1 / -1; grid-row: 3; }
  .version-catalog, .manual-minecraft { grid-area: 2 / 2; margin: 0; }
  .minecraft-input { min-height: 2.75rem; font-size: 1rem; }
  .version-catalog :deep(.version-menu) { inset-inline: auto 0; width: 100cqi; }
  .version-list { max-height: min(12rem, 34dvh); overscroll-behavior: contain; }
  .version-checkbox { width: 100%; min-height: 2.75rem; }
  #version-picker > .version-checkbox { grid-column: 1 / -1; margin: 0; }
}

@media (forced-colors: active) {
  .version-checkbox input { appearance: auto; }
  .checkbox-check { display: none; }
}
</style>
