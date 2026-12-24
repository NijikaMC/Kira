<script setup lang="ts">
import IconArrowLeft from '~icons/fluent/arrow-left-20-regular';
import IconWarning from '~icons/fluent/warning-48-regular';
import { messages } from '../locales/i18n';
import { pagePath } from '../navigation';
</script>

<template>
  <main id="generator" class="page-layout" aria-labelledby="generator-title" tabindex="-1">
    <div class="panel generator-status">
      <IconWarning class="generator-warning" width="48" height="48" aria-hidden="true" />
      <h1 id="generator-title">{{ messages.generatorStatusTitle }}</h1>
      <a class="generator-back" :href="pagePath('home')">
        <IconArrowLeft width="20" height="20" aria-hidden="true" />
        {{ messages.backToHome }}
      </a>
    </div>
  </main>
</template>

<style scoped>
.generator-status {
  display: grid;
  justify-items: center;
  gap: 1rem;
  padding-block: clamp(2rem, 7vw, 4rem);
  text-align: center;
}
.generator-status h1 { margin: 0; }
.generator-warning {
  box-sizing: content-box;
  padding: .75rem;
  border-radius: 50%;
  background: #f8e5b5;
  color: #694a0b;
}
.generator-back {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: .5rem;
  min-block-size: 2.75rem;
  padding: .4rem .875rem;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--bg);
  color: var(--fg);
  font-weight: 600;
  text-decoration: none;
}
.generator-back svg { flex: none; }
.generator-back:hover { background: var(--surface); }
.generator-back:active { background: var(--primary); color: var(--primary-fg); }
</style>
