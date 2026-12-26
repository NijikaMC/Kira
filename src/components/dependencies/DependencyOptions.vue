<script setup lang="ts">
import { ref, useTemplateRef } from 'vue';
import IconCheckmark from '~icons/fluent/checkmark-16-regular';
import IconChevronDown from '~icons/fluent/chevron-down-16-regular';
import AppDropdown from '../AppDropdown.vue';
import type { DependencyFormat, ImportSettings, selectImport } from '../../features/dependencies/gradle';
import { messages, type TextKey } from '../../locales/i18n';

defineProps<{ selector: ReturnType<typeof selectImport> }>();
const format = defineModel<DependencyFormat>('format', { required: true });
const method = defineModel<ImportSettings['method']>('method', { required: true });
const formatLabels = { groovy: 'groovy', kotlin: 'kotlin', coordinate: 'mavenCoordinates' } as const satisfies Record<DependencyFormat, TextKey>;
const panel = useTemplateRef<HTMLElement>('panel');
const openAbove = ref(false);

function placeMenu() {
  const dropdown = panel.value!.querySelector('details[open]')!;
  const { top, bottom } = dropdown.getBoundingClientRect();
  const height = dropdown.querySelector('.code-menu')!.getBoundingClientRect().height;
  openAbove.value = bottom + height + 8 > window.innerHeight && top > window.innerHeight - bottom;
}
</script>

<template>
  <section ref="panel" class="panel code-options" :class="{ 'open-above': openAbove }" aria-labelledby="code-options-title">
    <h2 id="code-options-title">{{ messages.codeOptions }}</h2>
    <p id="format-label">{{ messages.codeFormat }}</p>
    <AppDropdown
      id="dependency-formats" class="code-picker" @opened="placeMenu"
      :trigger-attrs="{ class: 'field-trigger', 'aria-labelledby': 'format-label selected-format' }"
      :panel-attrs="{ class: 'code-menu', role: 'group', 'aria-labelledby': 'format-label' }"
    >
      <template #trigger>
        <span id="selected-format">{{ messages[formatLabels[format]] }}</span>
        <IconChevronDown width="16" height="16" aria-hidden="true" />
      </template>
      <template #default="{ close }">
        <button
          v-for="(label, value) in formatLabels" :key="value" type="button" class="dropdown-option"
          :value="value" :aria-pressed="format === value" @click="close(); format = value"
        >
          {{ messages[label] }}
          <IconCheckmark v-if="format === value" class="dropdown-check" width="16" height="16" aria-hidden="true" />
        </button>
      </template>
    </AppDropdown>
    <template v-if="selector">
      <p id="import-label">{{ messages.importMethod }}</p>
      <AppDropdown
        id="dependency-imports" class="code-picker" @opened="placeMenu"
        :trigger-attrs="{ class: 'field-trigger', 'aria-labelledby': 'import-label selected-import' }"
        :panel-attrs="{ class: 'code-menu', role: 'group', 'aria-labelledby': 'import-label' }"
      >
        <template #trigger>
          <span id="selected-import">{{ messages[selector.selected.label] }}</span>
          <IconChevronDown width="16" height="16" aria-hidden="true" />
        </template>
        <template #default="{ close }">
          <button
            v-for="option in selector.options" :key="option.method" type="button" class="dropdown-option"
            :value="option.method" :aria-pressed="option.method === selector.selected.method" @click="close(); method = option.method"
          >
            {{ messages[option.label] }}
            <IconCheckmark v-if="option.method === selector.selected.method" class="dropdown-check" width="16" height="16" aria-hidden="true" />
          </button>
        </template>
      </AppDropdown>
    </template>
  </section>
</template>

<style scoped>
.code-options { min-width: 0; }
h2 { font-size: 1.125rem; }
p { margin: .85rem 0 .25rem; font-size: .875rem; font-weight: 700; }
.code-picker :deep(.code-menu) { inset-inline: 0; padding: .25rem; }
.open-above .code-picker :deep(.code-menu) { top: auto; bottom: calc(100% + .25rem); }
.code-picker .dropdown-option { white-space: normal; overflow-wrap: anywhere; }

@media (width < 40rem) {
  .code-options {
    container-type: inline-size;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: .25rem .5rem;
  }
  .code-options:has(#dependency-imports) { grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); }
  h2 { display: none; }
  p { margin: 0; }
  #import-label { grid-area: 1 / 2; }
  .code-picker :deep(.code-menu) { width: min(100cqi, 16rem); min-width: 100%; }
  #dependency-imports :deep(.code-menu) { inset-inline-start: auto; }
}
</style>
