<script setup lang="ts">
import { computed } from 'vue';
import CopyIcon from '../CopyIcon.vue';
import SegmentedControl from '../SegmentedControl.vue';
import CodeSnippet from './CodeSnippet.vue';
import { messages } from '../../locales/i18n';
import type { CardView, CopyKind } from '../../features/dependencies/dependency-view';
import { formatRepositorySnippet, type DependencyFormat, type ParchmentConfigFile } from '../../features/dependencies/gradle';
import { dependencies, describeError, findRepository } from '../../features/dependencies/nijika';

const props = defineProps<{ card: CardView; format: DependencyFormat; copied?: CopyKind }>();
const parchmentFile = defineModel<ParchmentConfigFile>('parchmentFile', { required: true });
const emit = defineEmits<{ copy: [kind: CopyKind, text: string] }>();
const dependency = computed(() => dependencies[props.card.id]);
const repositorySnippet = computed(() =>
  formatRepositorySnippet(props.card.id, findRepository(dependency.value.repository)?.url, props.format),
);
const status = computed(() => {
  const { card } = props;
  const text = messages.value;
  if (card.state === 'loading') return text.queryingMaven;
  if (card.state !== 'failed') return '';
  const details = card.errors
    ? card.errors.map(({ repository, error }) =>
      text.repositoryIssue(findRepository(repository)?.name ?? repository, describeError(error)),
    ).join(text.issueSeparator) || text.repositoryEmpty
    : text.nijikaFailed;
  return text.retry(details);
});
</script>

<template>
  <article class="dependency-card" :data-dependency="card.id">
    <header class="dependency-heading">
      <h2 class="dependency-title">
        {{ dependency.name }}
        <span v-if="dependency.strategy === 'gradleplugin'" class="dependency-badge dependency-badge--gradle">{{ messages.gradlePluginBadge }}</span>
        <span v-else-if="card.id === 'parchment'" class="dependency-badge">{{ messages.layerMappingsBadge }}</span>
      </h2>
      <button
        v-if="card.state === 'ready'" type="button" class="version-number"
        :aria-label="messages.copyVersionLabel(dependency.name, card.version)"
        @click="emit('copy', 'version', card.version)"
      >
        <code>{{ card.version }}</code>
        <CopyIcon :copied="copied === 'version'" />
      </button>
    </header>
    <CodeSnippet
      v-if="repositorySnippet" :text="repositorySnippet" :copied="copied === 'repository'"
      :copy-label="format === 'coordinate' ? messages.copyRepositoryUrlLabel(dependency.name) : messages.copyRepositoryLabel(dependency.name)"
      @copy="emit('copy', 'repository', $event)"
    />
    <div v-if="card.state === 'ready'" class="dependency-result">
      <SegmentedControl v-if="card.snippet.parchmentScript" :label="messages.parchmentConfigFile">
        <label>
          <input v-model="parchmentFile" type="radio" name="parchment-file" value="script">
          <span>{{ card.snippet.parchmentScript }}</span>
        </label>
        <label>
          <input v-model="parchmentFile" type="radio" name="parchment-file" value="properties">
          <span>{{ messages.parchmentPropertiesFile }}</span>
        </label>
      </SegmentedControl>
      <p v-if="card.snippet.note" class="format-note help">{{ messages[card.snippet.note] }}</p>
      <CodeSnippet
        :text="card.snippet.text" :copied="copied === 'code'"
        :copy-label="messages.copyCodeLabel(dependency.name, card.version)" @copy="emit('copy', 'code', $event)"
      />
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

@media (width < 40rem) {
  .dependency-heading { gap: 0 .5rem; }
  .dependency-title { font-size: 1rem; }
  .version-number { min-height: 2.75rem; font-size: .875rem; }
}
</style>
