<script setup lang="ts">
import CopyIcon from '../CopyIcon.vue';

defineProps<{ text: string; copyLabel: string; copied: boolean }>();
const emit = defineEmits<{ copy: [text: string] }>();
</script>

<template>
  <div class="version-snippet">
    <pre :key="text" class="code-block"><code>{{ text }}</code></pre>
    <button
      type="button" class="copy-code" :title="copyLabel" :aria-label="copyLabel"
      @click="emit('copy', text)"
    ><CopyIcon :copied="copied" /></button>
  </div>
</template>

<style scoped>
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

@media (width < 40rem) {
  .version-snippet {
    --copy-size: 2.75rem;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: start;
    border-radius: var(--radius);
    background: var(--surface);
  }
  .code-block {
    min-block-size: var(--copy-size);
    padding: .75rem 0 .75rem .75rem;
    font-size: .8125rem;
    white-space: pre-wrap;
    /* Allow a long coordinate to start on the same line as its indentation. */
    line-break: anywhere;
  }
  .code-block code { inline-size: auto; padding: 0; }
  .copy-code { position: static; border: 0; box-shadow: none; background: transparent; }
}
</style>
