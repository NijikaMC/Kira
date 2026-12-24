<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import DependencyResults from '../components/dependencies/DependencyResults.vue';
import type { DependencyFormat } from '../features/dependencies/gradle';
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

      <MinecraftPicker v-model:stable-only="stableOnly" :loader="loader" :initial-version="initialVersion" @select="selectVersion" />
    </aside>

    <DependencyResults
      v-model:format="format" :title="`${group.name} Toolchain`" :ids="dependencyIds"
      :version="version" :empty-message="emptyMessage" :stable-only="stableOnly"
    />
  </main>
</template>

<style scoped>
.workspace { display: grid; gap: 1.25rem; align-content: start; }
.sidebar { min-width: 0; display: grid; gap: 1.25rem; align-content: start; }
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
}

@media (min-width: 40rem) and (min-height: 32rem) {
  .sidebar {
    position: sticky;
    inset-block-start: var(--site-header-height);
    align-self: start;
  }

  @media (height < 44rem) {
    .sidebar :deep(.version-catalog .version-menu) {
      inset-block-start: auto;
      inset-block-end: calc(100% + .25rem);
    }
    .sidebar :deep(.version-catalog .version-list) { max-height: 9.5rem; }
  }
}
</style>
