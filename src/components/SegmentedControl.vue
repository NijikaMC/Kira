<script setup lang="ts">
defineProps<{ label: string; wrap?: boolean }>();
</script>

<template>
  <fieldset class="segmented-control">
    <legend>{{ label }}</legend>
    <div class="segmented-options" :class="{ 'segmented-options--wrap': wrap }">
      <slot />
    </div>
  </fieldset>
</template>

<style scoped>
.segmented-control { margin-top: .85rem; }
.segmented-control legend { margin-bottom: .25rem; font-size: .875rem; }
.segmented-options {
  --segment-inset: .25rem;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: .25rem;
  padding: var(--segment-inset);
  border-radius: calc(var(--radius) + var(--segment-inset));
  background: var(--surface);
}
.segmented-options :slotted(label) { position: relative; display: grid; min-width: 0; }
.segmented-options :slotted(label) input { position: absolute; width: 1px; height: 1px; opacity: 0; }
.segmented-options :slotted(label) span {
  display: grid;
  place-items: center;
  min-height: 2rem;
  padding: .25rem .35rem;
  border-radius: var(--radius);
  color: var(--muted);
  cursor: pointer;
  font-size: .875rem;
  text-align: center;
  overflow-wrap: anywhere;
}
.segmented-options :slotted(label) span:hover { color: var(--fg); }
.segmented-options :slotted(label) input:checked + span { background: var(--segment-selected); color: var(--fg); font-weight: 600; }
.segmented-options :slotted(label) input:focus-visible + span { outline: 2px solid var(--focus); }

@media (width < 55rem) {
  .segmented-options--wrap { grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-flow: row; }
  .segmented-options--wrap > :slotted(label:last-child:nth-child(odd)) { grid-column: 1 / -1; }
}
</style>
