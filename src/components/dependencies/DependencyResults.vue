<script setup lang="ts">
import { computed, onUnmounted, ref, shallowRef, useTemplateRef, watch } from 'vue';
import SegmentedControl from '../SegmentedControl.vue';
import DependencyCard from './DependencyCard.vue';
import { useDependencyViews, type CopyKind } from '../../features/dependencies/dependency-view';
import type { DependencyFormat, ParchmentImport } from '../../features/dependencies/gradle';
import { messages, type TextKey } from '../../locales/i18n';

const props = defineProps<{
  title: string;
  ids: readonly string[];
  version: string;
  emptyMessage: TextKey;
  stableOnly: boolean;
}>();
const format = defineModel<DependencyFormat>('format', { required: true });
const parchmentImport = ref<ParchmentImport>({ file: 'script' });
const cards = useDependencyViews(() => props.ids, () => props.version, () => props.stableOnly, () => format.value, () => parchmentImport.value);
const showFormats = computed(() => !!props.version && cards.value.length > 0);
const flowEdge = useTemplateRef<HTMLSpanElement>('flowEdge');
const stickyEdge = useTemplateRef<HTMLSpanElement>('stickyEdge');
const pinned = ref(false);
const copied = shallowRef<{ id: string; kind: CopyKind; text: string }>();
const feedback = ref<TextKey>();
let copyTimer: number | undefined;

async function copy(id: string, kind: CopyKind, text: string) {
  try {
    await navigator.clipboard.writeText(text);
    copied.value = { id, kind, text };
    feedback.value = kind === 'code' ? 'copiedCode' : 'copiedVersion';
  } catch {
    copied.value = undefined;
    feedback.value = 'clipboardFailed';
  }
  window.clearTimeout(copyTimer);
  copyTimer = window.setTimeout(() => {
    copied.value = undefined;
    feedback.value = undefined;
  }, 3000);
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

watch([cards, copied], ([views, success]) => {
  if (!success) return;
  const card = views.find(({ id }) => id === success.id);
  if (card?.state !== 'ready' || (success.kind === 'code' ? card.snippet.text : card.version) !== success.text) {
    copied.value = undefined;
  }
});
onUnmounted(() => window.clearTimeout(copyTimer));
</script>

<template>
  <section id="results" class="results" aria-labelledby="artifact-title" tabindex="-1">
    <div :id="version ? 'version-results' : undefined" class="panel results-panel">
      <span v-if="showFormats" ref="flowEdge" class="sticky-edge" aria-hidden="true"></span>
      <header class="results-header" :class="{ 'results-header--sticky': showFormats, 'results-header--pinned': pinned }">
        <span v-if="showFormats" ref="stickyEdge" class="sticky-edge" aria-hidden="true"></span>
        <h1 id="artifact-title">{{ title }}</h1>
        <SegmentedControl v-if="showFormats" id="dependency-formats" :label="messages.codeFormat">
          <label><input v-model="format" type="radio" name="code-format" value="groovy"><span>Groovy</span></label>
          <label><input v-model="format" type="radio" name="code-format" value="kotlin"><span>Kotlin</span></label>
          <label><input v-model="format" type="radio" name="code-format" value="coordinate"><span>{{ messages.mavenCoordinates }}</span></label>
        </SegmentedControl>
      </header>
      <div class="results-body">
        <p v-if="!version" id="empty-selection" class="status">{{ messages[emptyMessage] }}</p>
        <p v-else-if="!cards.length" id="empty-results" class="status" role="status">{{ stableOnly ? messages.noStableDependencies : messages.noDependencies }}</p>
        <div v-else id="dependency-cards" class="dependency-cards">
          <DependencyCard
            v-for="card in cards" :key="card.id" :card="card"
            v-model:parchment-import="parchmentImport"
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
.results-header { padding: 1.25rem 1.25rem 0; }
.results-header--sticky {
  position: sticky;
  inset-block-start: var(--site-header-height);
  z-index: 1;
  padding-block-end: .85rem;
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
.results-header--pinned::after {
  content: '';
  position: absolute;
  inset-block-start: 100%;
  inset-inline: 0;
  block-size: .5rem;
  background: linear-gradient(#0002, transparent);
  pointer-events: none;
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
</style>
