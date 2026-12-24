<script setup lang="ts">
import { computed } from 'vue';
import CopyIcon from '../CopyIcon.vue';
import SegmentedControl from '../SegmentedControl.vue';
import { messages } from '../../locales/i18n';
import type { CardView, CopyKind } from '../../features/dependencies/dependency-view';
import type { ParchmentImport } from '../../features/dependencies/gradle';
import { dependencies, describeError, repositoryName } from '../../features/dependencies/nijika';

const props = defineProps<{ card: CardView; copied?: CopyKind }>();
const parchmentImport = defineModel<ParchmentImport>('parchmentImport', { required: true });
const emit = defineEmits<{ copy: [kind: CopyKind, text: string] }>();
const name = computed(() => dependencies[props.card.id].name);
const isGradlePlugin = computed(() => dependencies[props.card.id].strategy === 'gradleplugin');
const status = computed(() => {
  const { card } = props;
  const text = messages.value;
  if (card.state === 'loading') return text.queryingMaven;
  if (card.state !== 'failed') return '';
  const details = card.errors
    ? card.errors.map(({ repository, error }) => text.repositoryIssue(repositoryName(repository), describeError(error))).join(text.issueSeparator) || text.repositoryEmpty
    : text.nijikaFailed;
  return text.retry(details);
});
</script>

<template>
  <article class="dependency-card" :data-dependency="card.id">
    <header class="dependency-heading">
      <h2 class="dependency-title">
        {{ name }}
        <span v-if="isGradlePlugin" class="dependency-badge dependency-badge--gradle">{{ messages.gradlePluginBadge }}</span>
        <span v-else-if="card.id === 'parchment'" class="dependency-badge">{{ messages.layerMappingsBadge }}</span>
      </h2>
      <button
        v-if="card.state === 'ready'" type="button" class="version-number"
        :aria-label="messages.copyVersionLabel(name, card.version)"
        @click="emit('copy', 'version', card.version)"
      >
        <code>{{ card.version }}</code>
        <CopyIcon :copied="copied === 'version'" />
      </button>
    </header>
    <div v-if="card.state === 'ready'" class="dependency-result">
      <SegmentedControl v-if="card.snippet.parchment" :label="messages.parchmentImportMethod" wrap>
        <label v-for="option in card.snippet.parchment.options" :key="option.method">
          <input
            type="radio" name="parchment-import" :value="option.method"
            :checked="option.method === card.snippet.parchment.method"
            @change="parchmentImport = { ...parchmentImport, method: option.method }"
          >
          <span>{{ messages[option.label] }}</span>
        </label>
      </SegmentedControl>
      <SegmentedControl v-if="card.snippet.parchment?.configuration" :label="messages.parchmentConfigFile">
        <label>
          <input
            type="radio" name="parchment-file" value="script"
            :checked="card.snippet.parchment.configuration.file === 'script'"
            @change="parchmentImport = { ...parchmentImport, file: 'script' }"
          >
          <span>{{ card.snippet.parchment.configuration.scriptName }}</span>
        </label>
        <label>
          <input
            type="radio" name="parchment-file" value="properties"
            :checked="card.snippet.parchment.configuration.file === 'properties'"
            @change="parchmentImport = { ...parchmentImport, file: 'properties' }"
          >
          <span>{{ messages.parchmentPropertiesFile }}</span>
        </label>
      </SegmentedControl>
      <p v-if="card.snippet.note" class="format-note help">{{ messages[card.snippet.note] }}</p>
      <div class="version-snippet">
        <pre :key="card.snippet.text" class="code-block"><code>{{ card.snippet.text }}</code></pre>
        <button
          type="button" class="copy-code" :title="messages.copyCode"
          :aria-label="messages.copyCodeLabel(name, card.version)"
          @click="emit('copy', 'code', card.snippet.text)"
        ><CopyIcon :copied="copied === 'code'" /></button>
      </div>
    </div>
    <p v-else class="dependency-status status" role="status" :data-error="card.state === 'failed' ? '' : undefined">{{ status }}</p>
  </article>
</template>

<style scoped>
.dependency-card { min-width: 0; }
.dependency-card + .dependency-card { border-top: 1px solid var(--line); padding-top: .85rem; }
.dependency-heading { display: flex; align-items: center; flex-wrap: wrap; gap: .25rem .75rem; }
.dependency-title { font-size: 1.125rem; }
.dependency-badge {
  display: inline-block;
  margin-inline-start: .15rem;
  padding: .1rem .4rem;
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--muted);
  font-size: .75rem;
  font-weight: 600;
  line-height: 1.4;
  vertical-align: middle;
  white-space: nowrap;
}
.dependency-badge--gradle {
  background: #b8e9e6;
  color: #02303a;
}
.dependency-status[data-error] { color: var(--error); }
.version-number { display: inline-flex; align-items: center; gap: .35rem; min-width: 0; margin-inline-start: auto; padding: .25rem; border: 0; border-radius: var(--radius); background: transparent; font-weight: 700; text-align: left; overflow-wrap: anywhere; }
.version-number svg { flex: none; }
.version-number:hover { text-decoration: underline; text-underline-offset: .17em; }
.version-snippet {
  --copy-size: 2rem;
  --copy-inset: .375rem;
  position: relative;
  isolation: isolate;
  margin-top: .375rem;
}
.code-block {
  min-block-size: calc(var(--copy-size) + 2 * var(--copy-inset));
  padding: .7rem 1rem;
  border-radius: var(--radius);
  background: var(--surface);
  font-size: .875rem;
  overflow-x: auto;
  white-space: pre;
}
.code-block code {
  display: block;
  inline-size: max-content;
  padding-inline-end: calc(var(--copy-size) + var(--copy-inset));
}
.copy-code {
  position: absolute;
  z-index: 1;
  inset-block-start: var(--copy-inset);
  inset-inline-end: var(--copy-inset);
  display: grid;
  place-items: center;
  inline-size: var(--copy-size);
  block-size: var(--copy-size);
  padding: 0;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--panel);
  box-shadow: 0 1px 2px #0002;
  color: var(--muted);
}
.copy-code:hover { background: var(--bg); color: var(--fg); }
</style>
