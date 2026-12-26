<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import IconCheckmark from '~icons/fluent/checkmark-16-regular';
import IconChevronDown from '~icons/fluent/chevron-down-16-regular';
import AppDropdown from '../components/AppDropdown.vue';
import DependencyOptions from '../components/dependencies/DependencyOptions.vue';
import DependencyResults from '../components/dependencies/DependencyResults.vue';
import { useDependencyViews } from '../features/dependencies/dependency-view';
import type { DependencyFormat, ImportSettings } from '../features/dependencies/gradle';
import { dependencyIdsFor, loaderGroups, type LoaderId } from '../features/dependencies/loader-groups';
import MinecraftPicker from '../components/dependencies/MinecraftPicker.vue';
import { messages, type TextKey } from '../locales/i18n';
import { replaceDependencySearch } from '../navigation';

const params = new URLSearchParams(location.search);
const requestedLoader = params.get('loader');
const initialVersion = params.get('version')?.trim() ?? '';
const requestedFormat = params.get('format');
const format = ref<DependencyFormat>(requestedFormat === 'kotlin' || requestedFormat === 'coordinate' ? requestedFormat : 'groovy');
const loader = ref<LoaderId>(requestedLoader && Object.hasOwn(loaderGroups, requestedLoader) ? requestedLoader as LoaderId : 'neoforge');
const group = computed(() => loaderGroups[loader.value]);
const version = ref('');
const dependencyIds = computed(() => dependencyIdsFor(loader.value, version.value));
const emptyMessage = ref<TextKey>('checkingSupport');
const stableOnly = ref(false);
const importSettings = reactive<ImportSettings>({ method: 'loom', file: 'script' });
const { cards, selector } = useDependencyViews(
  () => dependencyIds.value, () => version.value, () => stableOnly.value, () => format.value, importSettings,
);

function selectVersion(value: string, message: TextKey = 'initialSelection') {
  version.value = value;
  emptyMessage.value = message;
  if (value || message === 'enterMinecraft') {
    replaceDependencySearch({ loader: loader.value, version: value || null });
  }
}

watch(loader, (value) => {
  replaceDependencySearch({ loader: value });
  selectVersion('', 'checkingSupport');
}, { flush: 'sync' });
watch(format, (value) => replaceDependencySearch({ format: value }), { immediate: true });
</script>

<template>
  <main id="dependency-page" class="page-layout workspace" tabindex="-1">
    <aside class="sidebar" :aria-label="messages.sidebar">
      <section id="loader-picker" class="panel" aria-labelledby="loader-title" tabindex="-1">
        <fieldset id="dependency" class="dependency-options">
          <legend id="loader-title">{{ messages.dependencies }}</legend>
          <label v-for="(loaderGroup, id) in loaderGroups" :key="id">
            <input v-model="loader" type="radio" name="dependency" :value="id">
            <span>{{ loaderGroup.name }} Toolchain</span>
          </label>
        </fieldset>
      </section>

      <MinecraftPicker v-model:stable-only="stableOnly" :loader="loader" :initial-version="initialVersion" @select="selectVersion">
        <template #loader>
          <div class="mobile-loader">
            <h2 id="mobile-loader-label">{{ messages.modLoader }}</h2>
            <AppDropdown
              class="loader-catalog"
              :trigger-attrs="{ id: 'loader-trigger', class: 'field-trigger', 'aria-labelledby': 'mobile-loader-label selected-loader' }"
              :panel-attrs="{ class: 'loader-menu', role: 'group', 'aria-labelledby': 'mobile-loader-label' }"
            >
              <template #trigger>
                <span id="selected-loader">{{ group.name }}</span>
                <IconChevronDown width="16" height="16" aria-hidden="true" />
              </template>
              <template #default="{ close }">
                <button
                  v-for="(loaderGroup, id) in loaderGroups" :key="id" type="button" class="dropdown-option"
                  :value="id" :aria-pressed="loader === id" @click="close(); loader = id"
                >
                  {{ loaderGroup.name }}
                  <IconCheckmark v-if="loader === id" class="dropdown-check" width="16" height="16" aria-hidden="true" />
                </button>
              </template>
            </AppDropdown>
          </div>
        </template>
      </MinecraftPicker>
      <DependencyOptions
        :hidden="!cards.length" v-model:format="format" v-model:method="importSettings.method" :selector="selector"
      />
    </aside>

    <DependencyResults
      :title="`${group.name} Toolchain`" :cards="cards" :format="format" v-model:parchment-file="importSettings.file"
      :version="version" :empty-message="emptyMessage" :stable-only="stableOnly"
    />
  </main>
</template>

<style scoped>
.workspace { display: grid; gap: 1.25rem; align-content: start; isolation: isolate; }
.sidebar { display: contents; }
.mobile-loader { display: none; }
.dependency-options { display: grid; gap: .25rem; }
.dependency-options legend { margin-bottom: .5rem; }
.dependency-options label { position: relative; display: block; }
.dependency-options input { position: absolute; width: 1px; height: 1px; opacity: 0; }
.dependency-options span {
  display: block;
  margin-inline: -.5rem;
  padding: .25rem .5rem;
  border-radius: var(--radius);
  color: var(--muted);
  cursor: pointer;
}
.dependency-options input:not(:disabled) + span:hover, .dependency-options input:checked + span { background: var(--surface); }
.dependency-options input:checked + span { font-weight: 600; color: var(--fg); }
.dependency-options input:focus-visible + span { outline: 2px solid var(--focus); }

@media (min-width: 40rem) {
  .workspace { grid-template-columns: 18rem minmax(0, 1fr); }
  .sidebar { min-width: 0; display: grid; gap: 1.25rem; align-content: start; }
}

/* Pin only the code options when the full sidebar would extend below the viewport. */
@media (min-width: 40rem) and (min-height: 49rem) {
  .sidebar { position: sticky; inset-block-start: var(--site-header-height); align-self: start; }
}
@media (min-height: 32rem) and ((width < 40rem) or (height < 49rem)) {
  .code-options { position: sticky; inset-block-start: var(--site-header-height); z-index: 1; align-self: start; }
}
@media (width < 40rem) {
  .workspace { gap: .75rem; }
  #loader-picker { display: none; }
  .mobile-loader { display: grid; grid-row: 1 / span 2; grid-template-rows: subgrid; }
  .mobile-loader h2 { font-size: .875rem; }
  .loader-catalog :deep(.loader-menu) { inset-inline: 0 auto; width: min(100cqi, 16rem); padding: .25rem; }
}
@media (min-width: 40rem) and (32rem <= height < 44rem) {
  .sidebar :deep(.version-catalog .version-menu) {
    inset-block-start: auto;
    inset-block-end: calc(100% + .25rem);
  }
  .sidebar :deep(.version-catalog .version-list) { max-height: 9.5rem; }
}
</style>
