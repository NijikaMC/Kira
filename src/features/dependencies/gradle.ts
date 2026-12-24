import type { MinecraftVersionStrategy, ResolvedDependencyConfig } from 'nijika-wasm';
import type { TextKey } from '../../locales/i18n';

export type DependencyFormat = 'groovy' | 'kotlin' | 'coordinate';
type ParchmentImportMethod = 'forgegradle' | 'loom' | 'neogradle' | 'moddevgradle';
type ParchmentConfigFile = 'script' | 'properties';
export type ParchmentImport = { method?: ParchmentImportMethod; file: ParchmentConfigFile };
type GradleFormat = Exclude<DependencyFormat, 'coordinate'>;
type ParchmentImportOption = { method: ParchmentImportMethod; label: TextKey };
export type DependencySnippet = {
  text: string;
  note?: TextKey;
  parchment?: {
    method: ParchmentImportMethod;
    options: readonly ParchmentImportOption[];
    configuration?: { file: ParchmentConfigFile; scriptName: string };
  };
};

const parchmentOptions = {
  forge: { method: 'forgegradle', label: 'parchmentForgeImport' },
  neoGradle: { method: 'neogradle', label: 'parchmentNeoGradleImport' },
  modDevGradle: { method: 'moddevgradle', label: 'parchmentModDevGradleImport' },
  legacyModDevGradle: { method: 'moddevgradle', label: 'parchmentModDevGradleImport' },
  loom: { method: 'loom', label: 'loom' },
} as const satisfies Record<string, ParchmentImportOption>;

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

function formatLoomParchment(coordinate: string, format: GradleFormat) {
  const repository = '"https://maven.parchmentmc.org/"';
  const layers = `{\n        officialMojangMappings()\n        parchment(${quoteGradle(coordinate)})\n    }`;
  const maven = format === 'groovy' ? `maven { url = uri(${repository}) }` : `maven(${repository})`;
  const mappings = format === 'groovy' ? `mappings loom.layered() ${layers}` : `add("mappings", loom.layered ${layers})`;
  return `repositories {\n    ${maven}\n}\n\ndependencies {\n    ${mappings}\n}`;
}

export function formatDependencySnippet(
  { id, group, artifact, strategy }: ResolvedDependencyConfig,
  version: string,
  format: DependencyFormat,
  minecraftVersion: string,
  ids: readonly string[],
  parchmentImport: ParchmentImport | undefined,
): DependencySnippet {
  const coordinate = `${group}:${artifact}:${version}${id === 'parchment' ? '@zip' : ''}`;
  if (format === 'coordinate') return { text: coordinate };
  if (id === 'parchment') {
    const options: ParchmentImportOption[] = [];
    if (ids.includes('forge')) options.push(parchmentOptions.forge);
    if (ids.includes('neogradle')) options.push(parchmentOptions.neoGradle);
    const legacyModDevGradle = ids.includes('legacy-moddevgradle');
    if (legacyModDevGradle) options.push(parchmentOptions.legacyModDevGradle);
    else if (ids.includes('moddevgradle')) options.push(parchmentOptions.modDevGradle);
    options.push(parchmentOptions.loom);

    const method = options.find((option) => option.method === parchmentImport?.method)?.method ?? options[0].method;
    const parchment: NonNullable<DependencySnippet['parchment']> = { method, options };
    if (method === 'loom') {
      return { text: formatLoomParchment(coordinate, format), note: 'parchmentLoomNote', parchment };
    }
    if (method === 'forgegradle') {
      return { text: formatForgeParchment(version, minecraftVersion, format), note: 'parchmentForgeNote', parchment };
    }

    const file = parchmentImport?.file ?? 'script';
    parchment.configuration = { file, scriptName: format === 'groovy' ? 'build.gradle' : 'build.gradle.kts' };
    if (file === 'properties') {
      const prefix = method === 'neogradle' ? 'neogradle.subsystems.parchment' : 'neoForge.parchment';
      return { text: formatParchmentProperties(prefix, version, minecraftVersion), note: 'parchmentPropertiesNote', parchment };
    }
    const extension = method === 'neogradle' ? 'subsystems' : legacyModDevGradle ? 'legacyForge' : 'neoForge';
    return { text: formatParchmentBlock(extension, version, minecraftVersion, format), note: 'parchmentBuildScriptNote', parchment };
  }
  if (strategy === 'gradleplugin') {
    const id = quoteGradle(group);
    const plugin = format === 'groovy' ? `id ${id}` : `id(${id})`;
    return { text: `plugins {\n    ${plugin} version ${quoteGradle(version)}\n}`, note: 'gradlePluginNote' };
  }
  const classifier = strategy === 'yarn' ? ':v2' : strategy === 'quiltmappings' ? ':intermediary-v2' : '';
  const notation = quoteGradle(coordinate + classifier);

  const configuration = configurations[strategy] ?? 'implementation';
  const line = format === 'groovy' ? `${configuration} ${notation}` : `add("${configuration}", ${notation})`;
  const note = strategy === 'forge' || strategy === 'legacyneoforge' || strategy === 'neoforge' ? 'architecturyNote' : undefined;
  return { text: `dependencies {\n    ${line}\n}`, note };
}
