<script setup lang="ts">
import { onUnmounted, ref, shallowRef, useTemplateRef, watch } from 'vue';
import DependencyCard from './DependencyCard.vue';
import type { CardView, CopyKind } from '../../features/dependencies/dependency-view';
import type { DependencyFormat, ParchmentConfigFile } from '../../features/dependencies/gradle';
import { messages, type TextKey } from '../../locales/i18n';

const props = defineProps<{
  title: string;
  cards: readonly CardView[];
  format: DependencyFormat;
  version: string;
  emptyMessage: TextKey;
  stableOnly: boolean;
}>();
const parchmentFile = defineModel<ParchmentConfigFile>('parchmentFile', { required: true });
const flowEdge = useTemplateRef<HTMLSpanElement>('flowEdge');
const stickyEdge = useTemplateRef<HTMLSpanElement>('stickyEdge');
const pinned = ref(false);
const copyMessages = { code: 'copiedCode', repository: 'copiedRepository', version: 'copiedVersion' } as const;
const copied = shallowRef<{ id: string; kind: CopyKind; text: string; format: DependencyFormat }>();
const feedback = ref<TextKey>();
let copyTimer: number | undefined;

function clearCopyFeedback() {
  copied.value = undefined;
  feedback.value = undefined;
}

async function copy(id: string, kind: CopyKind, text: string) {
  const selectedFormat = props.format;
  try {
    await navigator.clipboard.writeText(text);
    copied.value = { id, kind, text, format: selectedFormat };
    feedback.value = kind === 'repository' && selectedFormat === 'coordinate' ? 'copiedRepositoryUrl' : copyMessages[kind];
  } catch {
    copied.value = undefined;
    feedback.value = 'clipboardFailed';
  }
  window.clearTimeout(copyTimer);
  copyTimer = window.setTimeout(clearCopyFeedback, 3000);
}

watch([flowEdge, stickyEdge], ([flow, sticky], _, onCleanup) => {
  if (!flow || !sticky) return;
  const observer = new IntersectionObserver(() => {
    pinned.value = flow.getBoundingClientRect().bottom < 0 && sticky.getBoundingClientRect().bottom >= 0;
  }, { root: document });
  observer.observe(flow);
  observer.observe(sticky);
  onCleanup(() => {
    observer.disconnect();
    pinned.value = false;
  });
}, { flush: 'post' });

watch([() => props.cards, copied], ([views, success]) => {
  if (!success) return;
  const card = views.find(({ id }) => id === success.id);
  const unchanged = success.kind === 'repository'
    ? card && success.format === props.format
    : card?.state === 'ready' && (success.kind === 'code' ? card.snippet.text : card.version) === success.text;
  if (!unchanged) {
    window.clearTimeout(copyTimer);
    clearCopyFeedback();
  }
});
onUnmounted(() => window.clearTimeout(copyTimer));
</script>

<template>
  <section id="results" class="results" aria-labelledby="artifact-title" tabindex="-1">
    <div :id="version ? 'version-results' : undefined" class="panel results-panel">
      <span v-if="cards.length" ref="flowEdge" class="sticky-edge" aria-hidden="true"></span>
      <header class="results-header" :class="{ 'results-header--sticky': cards.length, 'results-header--pinned': pinned }">
        <span v-if="cards.length" ref="stickyEdge" class="sticky-edge" aria-hidden="true"></span>
        <h1 id="artifact-title">{{ title }}</h1>
      </header>
      <div class="results-body">
        <p v-if="!version" id="empty-selection" class="status">{{ messages[emptyMessage] }}</p>
        <p v-else-if="!cards.length" id="empty-results" class="status" role="status">{{ stableOnly ? messages.noStableDependencies : messages.noDependencies }}</p>
        <div v-else id="dependency-cards" class="dependency-cards">
          <DependencyCard
            v-for="card in cards" :key="card.id" :card="card" :format="format"
            v-model:parchment-file="parchmentFile"
            :copied="copied?.id === card.id ? copied.kind : undefined" @copy="(kind, text) => copy(card.id, kind, text)"
          />
        </div>
      </div>
    </div>
  </section>
  <p id="copy-status" class="copy-status" role="status" aria-atomic="true">{{ feedback ? messages[feedback] : '' }}</p>
</template>

<style scoped>
.results { min-width: 0; isolation: isolate; }
.results-panel { position: relative; padding: 0; }
/* Offset both markers so crossing the viewport edge means crossing the sticky inset. */
.sticky-edge {
  position: absolute;
  inset-block-start: calc(-1px - var(--site-header-height));
  inset-inline-start: 0;
  inline-size: 1px;
  block-size: 1px;
  pointer-events: none;
}
.results-header { position: relative; padding: 1.125rem 1.25rem 1rem; }
.results-header h1 { margin: 0; }
@media (min-width: 40rem) {
  .results-header--sticky { position: sticky; inset-block-start: var(--site-header-height); z-index: 1; }
}
.results-header--sticky::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: var(--radius) var(--radius) 0 0;
  background: var(--panel);
  pointer-events: none;
}
/* Keep the scrolling panel from filling in the rounded corners. */
.results-header--pinned { background: var(--bg); }
.results-header--pinned::before {
  box-shadow: 0 2px 4px -2px rgb(0 0 0 / 7%), 0 6px 12px -6px rgb(0 0 0 / 10%);
}
.results-body { padding: 0 1.25rem 1.25rem; }
.dependency-cards { min-width: 0; display: grid; gap: 1rem; }
.copy-status {
  position: fixed;
  z-index: 2;
  right: 1rem;
  bottom: 1rem;
  max-width: calc(100% - 2rem);
  padding: .6rem .85rem;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--panel);
  box-shadow: 0 2px 8px #0002;
  pointer-events: none;
}
.copy-status:empty { opacity: 0; }

@media (width < 40rem) {
  .results-header { padding: .75rem .75rem .375rem; }
  .results-header h1 { font-size: 1.25rem; }
  .results-body { padding: 0 .75rem .75rem; }
  .copy-status { inset-inline: .75rem; bottom: calc(.75rem + env(safe-area-inset-bottom)); max-width: none; text-align: center; }
}
</style>
