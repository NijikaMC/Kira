<script setup lang="ts">
import IconArrowRight from '~icons/fluent/arrow-right-20-regular';
import avatarUrl from '../../public/favicon.svg';
import { messages } from '../locales/i18n';
import { pagePath } from '../navigation';
</script>

<template>
  <main id="home" class="page-layout home" aria-labelledby="home-title" tabindex="-1">
    <div class="panel home-panel">
      <div class="home-panel-copy">
        <h1 id="home-title">{{ messages.homeTitle }}</h1>
        <p class="home-description">{{ messages.homeDescription }}</p>
      </div>
      <img class="home-avatar" :src="avatarUrl" alt="" width="512" height="512">
    </div>
    <div class="home-tools">
      <a
        :href="pagePath('dependency')" class="panel home-tool home-action"
        aria-labelledby="home-dependency-title" aria-describedby="home-dependency-description"
      >
        <div>
          <h2 id="home-dependency-title">{{ messages.homeDependenciesTitle }}</h2>
          <p id="home-dependency-description" class="home-description">{{ messages.homeDependenciesDescription }}</p>
        </div>
        <IconArrowRight width="20" height="20" aria-hidden="true" />
      </a>
      <a
        :href="pagePath('generator')" class="panel home-tool home-action"
        aria-labelledby="home-generator-title" aria-describedby="home-generator-description"
      >
        <div>
          <h2 id="home-generator-title">
            {{ messages.homeGeneratorTitle }}
            <span class="home-wip">{{ messages.homeGeneratorBadge }}</span>
          </h2>
          <p id="home-generator-description" class="home-description">{{ messages.homeGeneratorDescription }}</p>
        </div>
        <IconArrowRight width="20" height="20" aria-hidden="true" />
      </a>
    </div>
  </main>
</template>

<style scoped>
.home {
  --home-card-bg: light-dark(var(--panel), color-mix(in srgb, var(--surface), var(--fg) 4%));
  padding-block-start: clamp(1rem, 4vw, 3rem);
}
.home-panel, .home-tool { background: var(--home-card-bg); }
.home-panel {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: clamp(.75rem, 3vw, 2rem);
  min-block-size: clamp(10rem, 18vw, 14rem);
  padding: clamp(1.25rem, 4vw, 3rem);
}
.home-panel-copy { display: grid; gap: .75rem; }
.home-avatar { inline-size: clamp(4rem, 14vw, 8rem); block-size: auto; }
.home-panel h1 { margin: 0; font-size: clamp(2rem, 5vw, 3.5rem); line-height: 1.15; text-wrap: balance; }
.home-description { font-size: 1rem; line-height: 1.5; color: var(--muted); }
.home-panel .home-description { max-inline-size: 60ch; }
.home-tools {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr));
  gap: 1.25rem;
  margin-block-start: 1.25rem;
}
.home-tool {
  display: flex;
  align-items: center;
  padding-block: 1.875rem;
}
.home-tool h2 { font-size: 1.125rem; }
.home-tool .home-description { margin-block-start: .35rem; }
.home-wip {
  display: inline-block;
  margin-inline-start: .25rem;
  padding: .1rem .4rem;
  border-radius: var(--radius);
  background: #f8e5b5;
  color: #694a0b;
  font-size: .75rem;
  line-height: 1.4;
  vertical-align: middle;
}
.home-action { justify-content: space-between; gap: 1rem; text-decoration: none; }
.home-action svg { flex: none; }
.home-action:hover { box-shadow: 0 0 0 1px var(--line), 0 2px 4px #0002; }
</style>
