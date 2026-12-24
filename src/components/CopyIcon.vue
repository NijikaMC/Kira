<script setup lang="ts">
import IconCheckmark from '~icons/fluent/checkmark-16-regular';
import IconCopy from '~icons/fluent/copy-16-regular';

defineProps<{ copied: boolean }>();
</script>

<template>
  <component :is="copied ? IconCheckmark : IconCopy" width="16" height="16" aria-hidden="true" />
</template>
