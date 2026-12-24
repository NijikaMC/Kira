import {
  MavenClient,
  filterMinecraftVersions,
  type DependencyConfig,
  type MavenQueryResult,
  type NijikaConfig,
  type NijikaErrorDetails,
  type ResolvedDependencyConfig,
} from 'nijika-wasm';
import { messages } from '../../locales/i18n';

const repositories = [
  { id: 'neoforge', name: 'NeoForged Maven', url: 'https://maven.neoforged.net/releases/' },
  { id: 'forge', name: 'MinecraftForge Maven', url: 'https://maven.minecraftforge.net/' },
  { id: 'fabric', name: 'Fabric Maven', url: 'https://maven.fabricmc.net/' },
  { id: 'quilt', name: 'Quilt Releases', url: 'https://maven.quiltmc.org/repository/release/' },
];

export const dependencies: Record<string, Omit<DependencyConfig, 'id' | 'name' | 'strategy'> & {
  name: string;
  strategy: NonNullable<DependencyConfig['strategy']>;
  artifactPerMinecraft?: true;
}> = {
  neoforge: { name: 'NeoForge', group: 'net.neoforged', artifact: 'neoforge', repository: 'neoforge', strategy: 'neoforge' },
  forge: { name: 'Minecraft Forge', group: 'net.minecraftforge', artifact: 'forge', repository: 'forge', strategy: 'forge' },
  forgegradle: { name: 'ForgeGradle', group: 'net.minecraftforge.gradle', artifact: 'net.minecraftforge.gradle.gradle.plugin', repository: 'forge', strategy: 'gradleplugin' },
  legacyneoforge: { name: 'NeoForge 1.20.1', group: 'net.neoforged', artifact: 'forge', repository: 'neoforge', strategy: 'legacyneoforge' },
  neogradle: { name: 'NeoGradle', group: 'net.neoforged.gradle.userdev', artifact: 'net.neoforged.gradle.userdev.gradle.plugin', repository: 'neoforge', strategy: 'gradleplugin' },
  moddevgradle: { name: 'ModDevGradle', group: 'net.neoforged.moddev', artifact: 'net.neoforged.moddev.gradle.plugin', repository: 'neoforge', strategy: 'gradleplugin' },
  'legacy-moddevgradle': { name: 'ModDevGradle', group: 'net.neoforged.moddev.legacyforge', artifact: 'net.neoforged.moddev.legacyforge.gradle.plugin', repository: 'neoforge', strategy: 'gradleplugin' },
  // The NeoForged mirror serves Maven metadata (including 404s) to browsers via CORS.
  parchment: { name: 'Parchment', group: 'org.parchmentmc.data', artifact: 'parchment', repository: 'neoforge', strategy: 'none', artifactPerMinecraft: true },
  'fabric-loader': { name: 'Fabric Loader', group: 'net.fabricmc', artifact: 'fabric-loader', repository: 'fabric', strategy: 'fabricloader' },
  'fabric-api': { name: 'Fabric API', group: 'net.fabricmc.fabric-api', artifact: 'fabric-api', repository: 'fabric', strategy: 'fabricapi' },
  yarn: { name: 'Yarn Mappings', group: 'net.fabricmc', artifact: 'yarn', repository: 'fabric', strategy: 'yarn' },
  'quilt-loader': { name: 'Quilt Loader', group: 'org.quiltmc', artifact: 'quilt-loader', repository: 'quilt', strategy: 'fabricloader' },
  'quilt-mappings': { name: 'Quilt Mappings', group: 'org.quiltmc', artifact: 'quilt-mappings', repository: 'quilt', strategy: 'quiltmappings' },
};

const config: NijikaConfig = { repositories };

export function repositoryName(id: string) {
  return repositories.find((repository) => repository.id === id)?.name ?? id;
}

async function fetchVersions(group: string, artifact: string, repository: string) {
  const client = MavenClient.fromConfig(config);
  try {
    client.setOptions({ timeoutMs: 8_000, retries: 1 });
    return await client.getVersions(group, artifact, repository);
  } finally {
    client.free();
  }
}

const dependencyQueries = new Map<string, Promise<LoadedDependency>>();

export function dependencyQueryKey(id: string, minecraftVersion: string) {
  return dependencies[id].artifactPerMinecraft ? `${id}:${minecraftVersion}` : id;
}

export function loadDependencyVersions(id: string, minecraftVersion = ''): Promise<LoadedDependency> {
  const key = dependencyQueryKey(id, minecraftVersion);
  const cached = dependencyQueries.get(key);
  if (cached) return cached;

  const { artifactPerMinecraft, ...preset } = dependencies[id];
  // Parchment encodes the Minecraft version in the artifact, not the export version.
  const artifact = artifactPerMinecraft ? `${preset.artifact}-${minecraftVersion}` : preset.artifact;
  const dependency = { id, ...preset, artifact, pattern: preset.pattern ?? null };
  const pending = fetchVersions(dependency.group, dependency.artifact, dependency.repository).then((result) => {
    const missing = artifactPerMinecraft === true && result.errors.length > 0
      && result.errors.every(({ error }) => error.code === 'http' && error.status === 404);
    if (result.successfulRepositories.length === 0 && !missing) dependencyQueries.delete(key);
    return { dependency, result, missing, versionIds: result.versions.map(({ version }) => version) };
  }, (error: unknown) => {
    dependencyQueries.delete(key);
    throw error;
  });
  dependencyQueries.set(key, pending);
  return pending;
}

export interface LoadedDependency {
  dependency: ResolvedDependencyConfig;
  result: MavenQueryResult;
  missing: boolean;
  versionIds: string[];
}

export function matchDependencyVersions({ dependency, versionIds }: LoadedDependency, minecraftVersion: string) {
  return filterMinecraftVersions(versionIds, minecraftVersion, dependency.strategy, dependency.pattern);
}

export function describeError(error: NijikaErrorDetails): string {
  const text = messages.value;
  switch (error.code) {
    case 'http': return text.repositoryHttp(error.status);
    case 'network': return text.repositoryNetwork;
    case 'timeout': return text.repositoryTimeout;
    case 'xml': return text.repositoryXml;
    case 'invalidCoordinate': return text.invalidCoordinate;
    case 'invalidConfig': return text.invalidConfig;
    case 'repositoryNotFound': return text.repositoryNotFound;
  }
}
