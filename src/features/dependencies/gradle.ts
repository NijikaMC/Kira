import type { MinecraftVersionStrategy, ResolvedDependencyConfig } from 'nijika-wasm';
import type { TextKey } from '../../locales/i18n';

export type DependencyFormat = 'groovy' | 'kotlin' | 'coordinate';
type GradleFormat = Exclude<DependencyFormat, 'coordinate'>;
type ImportMethod = 'forgegradle' | 'loom' | 'neogradle' | 'moddevgradle';
export type ParchmentConfigFile = 'script' | 'properties';
export type ImportSettings = { method: ImportMethod; file: ParchmentConfigFile };
type ImportOption = { method: ImportMethod; label: TextKey };
export type DependencySnippet = {
  text: string;
  note?: TextKey;
  parchmentScript?: string;
};

const importOptions = {
  forgeGradle: { method: 'forgegradle', label: 'forgeGradle' },
  neoGradle: { method: 'neogradle', label: 'neoGradle' },
  modDevGradle: { method: 'moddevgradle', label: 'modDevGradle' },
  loom: { method: 'loom', label: 'architecturyLoom' },
} as const satisfies Record<string, ImportOption>;

export function selectImport(ids: readonly string[], preferred: ImportMethod) {
  const options: ImportOption[] = [importOptions.loom];
  if (ids.includes('forgegradle')) options.push(importOptions.forgeGradle);
  if (ids.includes('neogradle')) options.push(importOptions.neoGradle);
  if (ids.includes('moddevgradle') || ids.includes('legacy-moddevgradle')) options.push(importOptions.modDevGradle);
  if (options.length === 1) return;
  const selected = options.find((option) => option.method === preferred) ?? options[0];
  return { selected, options };
}

const configurations: Partial<Record<MinecraftVersionStrategy, string>> = {
  forge: 'forge',
  legacyneoforge: 'forge',
  neoforge: 'neoForge',
  fabricloader: 'modImplementation',
  fabricapi: 'modImplementation',
  yarn: 'mappings',
  quiltmappings: 'mappings',
};

// Both Gradle languages interpolate dollars in double-quoted strings.
const quoteGradle = (value: string) => JSON.stringify(value).replaceAll('$', '\\$');

// Legacy ModDevGradle infers the Minecraft version from the artifact version prefix.
export function supportsModDevVersion(strategy: MinecraftVersionStrategy, version: string, minecraftVersion: string) {
  return strategy !== 'legacyneoforge' || version.startsWith(`${minecraftVersion}-`);
}

function formatModDevLoader(version: string, strategy: MinecraftVersionStrategy, format: GradleFormat) {
  const value = quoteGradle(version);
  if (strategy === 'legacyneoforge') {
    // legacyForge.version selects Minecraft Forge, not the NeoForge 1.20.1 fork.
    const line = format === 'groovy' ? `neoForgeVersion = ${value}` : `setNeoForgeVersion(${value})`;
    return `legacyForge {\n    enable {\n        ${line}\n    }\n}`;
  }
  const extension = strategy === 'forge' ? 'legacyForge' : 'neoForge';
  const line = format === 'groovy' ? `version = ${value}` : `setVersion(${value})`;
  return `${extension} {\n    ${line}\n}`;
}

function formatForgeParchment(version: string, target: string, format: GradleFormat) {
  const mappingsVersion = quoteGradle(`${version}-${target}`);
  const mappings = format === 'groovy'
    ? `mappings channel: "parchment", version: ${mappingsVersion}`
    : `mappings("parchment", ${mappingsVersion})`;
  return `minecraft {\n    ${mappings}\n}`;
}

function formatParchmentProperties(prefix: string, version: string, target: string) {
  return `${prefix}.minecraftVersion=${target}\n${prefix}.mappingsVersion=${version}`;
}

function formatParchmentBlock(extension: string, version: string, target: string, format: GradleFormat) {
  const minecraftVersion = quoteGradle(target);
  const mappingsVersion = quoteGradle(version);
  if (format === 'groovy') {
    return `${extension} {\n    parchment {\n        minecraftVersion = ${minecraftVersion}\n        mappingsVersion = ${mappingsVersion}\n    }\n}`;
  }
  // NeoGradle exposes a Parchment getter, not a typed nested Kotlin configuration method.
  const block = extension === 'subsystems' ? 'parchment.apply' : 'parchment';
  return `${extension} {\n    ${block} {\n        minecraftVersion.set(${minecraftVersion})\n        mappingsVersion.set(${mappingsVersion})\n    }\n}`;
}

export function formatRepositorySnippet(id: string, queryUrl: string | undefined, format: DependencyFormat) {
  // Parchment metadata comes from a mirror, but builds should use the upstream repository.
  const url = id === 'parchment' ? 'https://maven.parchmentmc.org/' : queryUrl;
  if (!url || format === 'coordinate') return url;
  const repository = quoteGradle(url);
  const maven = format === 'groovy' ? `maven { url = uri(${repository}) }` : `maven(${repository})`;
  return `repositories {\n    ${maven}\n}`;
}

function formatLoomParchment(coordinate: string, format: GradleFormat) {
  const layers = `{\n        officialMojangMappings()\n        parchment(${quoteGradle(coordinate)})\n    }`;
  const mappings = format === 'groovy' ? `mappings loom.layered() ${layers}` : `add("mappings", loom.layered ${layers})`;
  return `dependencies {\n    ${mappings}\n}`;
}

export function formatDependencySnippet(
  { id, group, artifact, strategy }: ResolvedDependencyConfig,
  version: string,
  format: DependencyFormat,
  minecraftVersion: string,
  ids: readonly string[],
  method: ImportMethod,
  file: ParchmentConfigFile,
): DependencySnippet {
  const coordinate = `${group}:${artifact}:${version}${id === 'parchment' ? '@zip' : ''}`;
  if (format === 'coordinate') return { text: coordinate };
  if (id === 'parchment') {
    if (method === 'loom') {
      return { text: formatLoomParchment(coordinate, format), note: 'parchmentLoomNote' };
    }
    if (method === 'forgegradle') {
      return { text: formatForgeParchment(version, minecraftVersion, format), note: 'parchmentForgeNote' };
    }

    const parchmentScript = format === 'groovy' ? 'build.gradle' : 'build.gradle.kts';
    if (file === 'properties') {
      const prefix = method === 'neogradle' ? 'neogradle.subsystems.parchment' : 'neoForge.parchment';
      return { text: formatParchmentProperties(prefix, version, minecraftVersion), note: 'parchmentPropertiesNote', parchmentScript };
    }
    const extension = method === 'neogradle' ? 'subsystems' : ids.includes('legacy-moddevgradle') ? 'legacyForge' : 'neoForge';
    return { text: formatParchmentBlock(extension, version, minecraftVersion, format), note: 'buildScriptNote', parchmentScript };
  }
  if (strategy === 'gradleplugin') {
    const id = quoteGradle(group);
    const plugin = format === 'groovy' ? `id ${id}` : `id(${id})`;
    return { text: `plugins {\n    ${plugin} version ${quoteGradle(version)}\n}`, note: 'gradlePluginNote' };
  }
  const loader = strategy === 'forge' || strategy === 'neoforge' || strategy === 'legacyneoforge';
  if (loader && method === 'moddevgradle') {
    return { text: formatModDevLoader(version, strategy, format), note: 'buildScriptNote' };
  }
  const classifier = strategy === 'yarn' ? ':v2' : strategy === 'quiltmappings' ? ':intermediary-v2' : '';
  let notation = quoteGradle(coordinate + classifier);
  let configuration = configurations[strategy] ?? 'implementation';
  let note: TextKey | undefined;
  if (loader) {
    if (method === 'loom') {
      note = 'architecturyNote';
    } else {
      configuration = 'implementation';
      if (method === 'forgegradle') notation = `minecraft.dependency(${notation})`;
      note = method === 'forgegradle' ? 'forgeGradleNote' : 'buildScriptNote';
    }
  }
  const line = format === 'groovy' ? `${configuration} ${notation}` : `add("${configuration}", ${notation})`;
  return { text: `dependencies {\n    ${line}\n}`, note };
}
