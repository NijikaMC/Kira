# Kira

Kira is a Minecraft dependency lookup tool built with Vue 3, TypeScript, and Vite. `nijika-wasm` handles Maven queries, version sorting, and compatibility matching. Keep those rules out of Vue components.

## Run and verify

Run commands from the repository root. Use the Node.js range in `package.json` (`engines.node`) and the pnpm version in `packageManager`. Update `pnpm-lock.yaml` when dependencies change. Never generate `package-lock.json`.

| Task | Command |
| --- | --- |
| Install locked dependencies | `pnpm install --frozen-lockfile` |
| Start Vite | `pnpm dev` |
| Check types without emitting files | `pnpm run check` |
| Check types and build `dist/` | `pnpm run build` |
| Serve the last build locally | `pnpm preview` |

Verify the behavior you changed:

- UI: exercise the affected controls in a browser and check the layout on a narrow screen.
- Queries, compatibility, or generated code: check a match and a nonmatch on either side of the relevant version boundary. Inspect the generated output for the matching case.
- `nijika-wasm` upgrades: run real Maven queries in development and again in a fresh production build served by `pnpm preview`.
- Navigation: open a shared link directly, reload it, then change a selection. Check that unrelated query parameters survive and Back skips intermediate selections.

## Dependency lookup

`src/pages/DependencyPage.vue` owns the selections. Put controls in `src/components/dependencies/`. Selecting a Minecraft version starts the query automatically. Do not add a submit button.

Choose the file in `src/features/dependencies/` by what needs to change:

| File | Responsibility |
| --- | --- |
| `loader-groups.ts` | Which dependencies to query for a loader and Minecraft version |
| `loader-versions.ts` | Which Minecraft versions the loader supports |
| `nijika.ts` | Maven repositories, coordinates, matching strategies, and query caching |
| `dependency-view.ts` | Selecting a version from Nijika's matches, applying the stable filter, and preparing cards |
| `gradle.ts` | Groovy and Kotlin snippets, Parchment imports, and Maven coordinates |

Hide a card if no version matches. Keep repository failures visible. For per-Minecraft artifacts such as Parchment, a 404 from every repository means the artifact is absent. Do not treat a timeout as an empty result.

Register Gradle plugins with the `gradleplugin` strategy and plugin marker coordinates. Emit a `plugins` block for plugins and a `dependencies` block for ordinary dependencies.

### Nijika integration

Import APIs and types directly from the `nijika-wasm` npm package. Vite loads the WASM module. Keep the package in `optimizeDeps.exclude` in `vite.config.js`. Do not call `pkg-web`'s `init()`, require a sibling checkout or Rust tooling (`wasm-pack`), or edit the installed binary, bindings, or type declarations.

## Navigation and deployment

`src/App.vue` keeps the header, navigation, and footer mounted. Switch only the main content. Put pages in `src/pages/` and build links and resolve paths in `src/navigation.ts`.

Restore `loader`, `version`, and `format` from the URL on direct visits and reloads. Use `replaceDependencySearch` for selection changes. It updates the current history entry without dropping unrelated parameters.

Keep `index.html` as the sole entry point and Vite's `base` set to `./`. Keep `public/_redirects` in sync with `/dependencies`, `/generator`, and `/licenses` (no trailing slashes). Serve existing assets directly. Rewrite page requests internally to `index.html` with status 200, preserving the URL and query string.

## UI conventions

Update `src/locales/en.ts` and `src/locales/zh-CN.ts` together, including errors and accessible labels. `src/locales/i18n.ts` registers locales and saves the language preference. Keep translations in the locale files.

Reuse the controls in `src/components/`:

- `AppDropdown.vue` handles the version and language menus. Escape closes the menu and returns focus to the trigger. Tabbing out or clicking outside closes it without stealing focus. Clicking blank space inside leaves it open. Style shared options with `:slotted()` and scope parent `:deep()` overrides to the specific menu.
- `SegmentedControl.vue` handles styling and wrapping for code format and Parchment selectors. Supply native radio buttons and accessible labels.
- `CopyIcon.vue` shows copy status. Keep both the checkmark and the success message after a successful copy.

Keep local styles in the component's `<style scoped>` block. `src/style.css` imports only `src/styles/theme.css` (variables) and `src/styles/base.css` (resets, focus styles, `.panel`, and `.page-layout`). Use native checkbox indicators in forced-colors mode.

### Icons and licenses

Import icons at build time through `unplugin-icons`. Prefer regular Fluent UI System Icons, such as `~icons/fluent/chevron-down-16-regular`. Use `~icons/octicon/mark-github-24` for GitHub repository links and open them in a new tab. Do not fetch icons at runtime or draw substitutes.

Size icons to fit the control and use `currentColor`. Mark decorative icons `aria-hidden="true"`. Put a localized `aria-label` on the icon-only button or link itself.

Keep `vite.config.js` reading the root `LICENSE` and the installed `nijika-wasm/LICENSE` for development and production. Ship the Fluent and Octicons notices from `public/licenses/`. On the licenses page, separate the site license from third-party licenses and omit a standalone Octicons entry.
