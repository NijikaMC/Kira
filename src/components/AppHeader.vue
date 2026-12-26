<script setup lang="ts">
import { ref, watchEffect } from 'vue';
import IconCheckmark from '~icons/fluent/checkmark-16-regular';
import IconGlobe from '~icons/fluent/local-language-globe-20-regular';
import IconMoon from '~icons/fluent/weather-moon-24-regular';
import IconSunny from '~icons/fluent/weather-sunny-24-regular';
import AppDropdown from './AppDropdown.vue';
import { locale, messages, setLocale } from '../locales/i18n';
import { pagePath } from '../navigation';
import { readPreference, writePreference } from '../preferences';

defineProps<{ page: 'home' | 'dependency' | 'generator' | 'licenses' }>();

const languages = [
  { id: 'zh-CN', name: '简体中文' },
  { id: 'en', name: 'English' },
] as const;
const dark = ref(readPreference('kira-theme') === 'dark');
const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');

watchEffect(() => {
  document.documentElement.toggleAttribute('data-dark', dark.value);
  if (themeColor) themeColor.content = dark.value ? '#222222' : '#f4f4f4';
});

function toggleTheme() {
  dark.value = !dark.value;
  writePreference('kira-theme', dark.value ? 'dark' : 'light');
}
</script>

<template>
  <header class="site-header">
    <nav class="masthead" :aria-label="messages.mainNavigation">
      <div class="nav-links">
        <a class="brand" :href="pagePath('home')" :aria-label="messages.homeNavigation" :aria-current="page === 'home' ? 'page' : undefined">Kira</a>
        <a :href="pagePath('dependency')" :aria-current="page === 'dependency' ? 'page' : undefined">{{ messages.dependencies }}</a>
      </div>
      <div class="header-actions">
        <AppDropdown
          id="language-picker" class="language-picker"
          :trigger-attrs="{ id: 'language-trigger', class: 'language-trigger', 'aria-label': messages.language }"
          :panel-attrs="{ class: 'language-menu', role: 'group', 'aria-label': messages.language }"
        >
          <template #trigger>
            <IconGlobe width="24" height="24" aria-hidden="true" />
          </template>
          <template #default="{ close }">
            <button
              v-for="language in languages" :key="language.id" type="button" class="dropdown-option" :value="language.id"
              :lang="language.id" :aria-pressed="locale === language.id"
              @click="close(); setLocale(language.id)"
            >
              {{ language.name }}
              <IconCheckmark v-if="locale === language.id" class="dropdown-check" width="16" height="16" aria-hidden="true" />
            </button>
          </template>
        </AppDropdown>
        <button id="theme-toggle" class="theme-toggle" type="button" :aria-label="messages.darkMode" :aria-pressed="dark" @click="toggleTheme">
          <component :is="dark ? IconSunny : IconMoon" width="24" height="24" aria-hidden="true" />
        </button>
      </div>
    </nav>
  </header>
</template>

<style scoped>
.site-header {
  position: sticky;
  top: 0;
  z-index: 1;
  background: color-mix(in srgb, var(--bg) 88%, transparent);
  backdrop-filter: blur(12px);
  padding-inline: .5rem;
}
.masthead { max-width: 78rem; margin-inline: auto; min-height: var(--site-header-height); display: flex; align-items: center; justify-content: space-between; }
.nav-links { display: flex; align-items: center; }
.header-actions { display: flex; align-items: center; gap: .25rem; }
.nav-links a, .theme-toggle, .language-picker :deep(.language-trigger) {
  display: grid;
  place-items: center;
  min-height: 2.75rem;
  border: 0;
  border-radius: var(--radius);
  background: none;
}
.nav-links a { padding-inline: 1rem; text-decoration: none; }
.theme-toggle, .language-picker :deep(.language-trigger) { inline-size: 2.75rem; padding: 0; }
.nav-links a:hover, .theme-toggle:hover,
.language-picker :deep(.language-trigger:hover), .language-picker[open] :deep(.language-trigger) { background: var(--panel); }
.language-picker :deep(.language-menu) { min-inline-size: 8rem; gap: .2rem; padding: .35rem; }
@media (width < 40rem) {
  .nav-links a { padding-inline: .5rem; }
}
.brand { font-size: 1.25rem; font-weight: 700; }
</style>
