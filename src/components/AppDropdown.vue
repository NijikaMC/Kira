<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch, type HTMLAttributes } from 'vue';

defineProps<{
  triggerAttrs?: Pick<HTMLAttributes, 'id' | 'class' | 'aria-label' | 'aria-labelledby'>;
  panelAttrs?: Pick<HTMLAttributes, 'id' | 'class' | 'role' | 'aria-label' | 'aria-labelledby'>;
}>();
const open = defineModel<boolean>('open', { default: false });
const emit = defineEmits<{ opened: [] }>();
defineSlots<{
  trigger(): unknown;
  default(props: { close: () => void }): unknown;
}>();
const details = ref<HTMLDetailsElement | null>(null);
const trigger = ref<HTMLElement | null>(null);

function close() {
  open.value = false;
  trigger.value?.focus({ preventScroll: true });
}

function onEscape(event: KeyboardEvent) {
  if (!open.value || event.isComposing) return;
  event.preventDefault();
  close();
}

function closeOutside(target: EventTarget | null) {
  if (open.value && target instanceof Node && !details.value?.contains(target)) open.value = false;
}

const onFocusOut = (event: FocusEvent) => closeOutside(event.relatedTarget);
const onPointerDown = (event: PointerEvent) => closeOutside(event.target);
onMounted(() => document.addEventListener('pointerdown', onPointerDown));
onUnmounted(() => document.removeEventListener('pointerdown', onPointerDown));
watch(open, (visible) => { if (visible) emit('opened'); }, { flush: 'post' });
</script>

<template>
  <details ref="details" class="dropdown" :open="open" @keydown.esc="onEscape" @focusout="onFocusOut">
    <summary ref="trigger" class="dropdown-trigger" v-bind="triggerAttrs" @click.prevent="open = !open">
      <slot name="trigger" />
    </summary>
    <div class="dropdown-panel" tabindex="-1" v-bind="panelAttrs">
      <slot :close="close" />
    </div>
  </details>
</template>

<style scoped>
.dropdown { position: relative; min-width: 0; }
.dropdown-trigger { list-style: none; cursor: pointer; }
.dropdown-trigger::-webkit-details-marker { display: none; }
.field-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: .5rem;
  min-width: 0;
  padding: .45rem .65rem;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--surface);
  overflow-wrap: anywhere;
}
.field-trigger :slotted(svg) { flex: none; }
.dropdown[open] .field-trigger :slotted(svg) { rotate: 180deg; }
.dropdown-panel {
  position: absolute;
  z-index: 2;
  top: calc(100% + .25rem);
  inset-inline-end: 0;
  display: grid;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--panel);
  box-shadow: 0 4px 12px #0002;
}
:slotted(.dropdown-option) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: .6rem;
  width: 100%;
  padding: .35rem .55rem;
  border: 0;
  border-radius: var(--radius);
  background: transparent;
  text-align: start;
  white-space: nowrap;
}
:slotted(.dropdown-option:hover), :slotted(.dropdown-option:is([aria-pressed='true'], [aria-selected='true'])) { background: var(--surface); }
:slotted(.dropdown-check) { flex: none; }

@media (width < 40rem) {
  .field-trigger { min-height: 2.75rem; height: 100%; gap: .25rem; padding: .35rem .5rem; font-size: .875rem; }
  :slotted(.dropdown-option) { min-height: 2.75rem; white-space: normal; }
}
</style>
