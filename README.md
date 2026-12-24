# Kira

[简体中文](./README.zh-CN.md) | English

Kira helps Minecraft mod developers find dependency versions that match their loader and Minecraft version. Copy a Gradle snippet, a Maven coordinate, or just the version number into your project.

## Look up dependencies

For example, suppose you're building a Fabric mod for Minecraft `1.21.1` with Gradle's Kotlin DSL:

1. Open **Look up dependencies** on the home page. Choose Fabric, then search for and select Minecraft `1.21.1`. Kira automatically looks up Fabric Loader, Fabric API, and Yarn mappings.
2. Select **Kotlin** and copy the snippets you need into `build.gradle.kts`. If you've already declared a dependency, you can copy just its version number.
3. To share the lookup, copy the URL from your browser's address bar. For this example, the path is `/dependencies?loader=fabric&version=1.21.1&format=kotlin`.

The link saves the loader, Minecraft version, and output format. It doesn't pin dependency versions, so the same link may show newer results as repositories publish updates.

### Supported toolchains

| Loader | Dependencies |
| --- | --- |
| NeoForge | NeoForge, NeoGradle, ModDevGradle, Parchment |
| Minecraft Forge | Forge, ForgeGradle, ModDevGradle for legacy Forge, Parchment |
| Fabric | Fabric Loader, Fabric API, Yarn |
| Quilt | Quilt Loader, Quilt Mappings |

Available dependencies vary by Minecraft version. In Groovy or Kotlin mode, the Parchment card lists the import methods available for your toolchain. Select **Maven coordinates** if you only need the coordinates.

**Show only releases** filters the list of Minecraft versions. **Stable dependency versions only** filters the results. If a dependency is missing, clear the second option to check for prereleases. Kira reports repository connection errors and timeouts separately.

The Sample Project Generator is still in development and can't generate projects yet.

## Run locally

We recommend Node.js 24 and pnpm 12.16.1. See [package.json](./package.json) for the supported Node.js versions and the pinned pnpm version. From the repository root, run:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed in the terminal. Kira uses Vue 3, TypeScript, and Vite. The browser runs `nijika-wasm` to query Maven repositories and match versions. You don't need a backend server or a Rust toolchain, but your browser must be able to reach the repositories and the loaders' version APIs.

## Build and deploy

```sh
pnpm run build
pnpm preview
```

`pnpm run build` checks types and writes the static site to `dist/`. Use `pnpm preview` to serve that build locally. To check types without building the site, run `pnpm run check`.

Publish `dist/` to your static host. The repository includes a [Netlify build configuration](./netlify.toml) and [rewrite rules](./public/_redirects). On other hosts, serve existing assets directly and internally rewrite `/dependencies`, `/generator`, and `/licenses` to `/index.html`. Preserve the original URL and query string so shared links and page reloads work without a 404.

## License

Kira is available under the [MIT License](./LICENSE). See the **Licenses** page on the site for third-party licenses.
