import { readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  seedMatchesEnvironment,
  type SeedDefinition,
  type SeedEnvironment,
} from "./types";

const SEEDS_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RESERVED_DIRS = new Set(["lib", "shared"]);

async function importSeedsModule(
  relativeDir: string
): Promise<SeedDefinition[]> {
  const modulePath = path.join(SEEDS_ROOT, relativeDir, "index.ts");
  const href = pathToFileURL(modulePath).href;

  try {
    const mod = await import(href);
    const seeds = (mod.seeds ?? []) as SeedDefinition[];
    if (!Array.isArray(seeds)) {
      throw new Error(`${relativeDir}/index.ts must export a \`seeds\` array`);
    }
    return seeds;
  } catch (error) {
    const err = error as NodeJS.ErrnoException & { code?: string };
    if (
      err.code === "ERR_MODULE_NOT_FOUND" ||
      err.code === "MODULE_NOT_FOUND" ||
      /Cannot find module|Cannot find package/.test(String(err.message))
    ) {
      return [];
    }
    throw error;
  }
}

/** Discovers seed environment folders (anything except lib/shared). */
export async function listSeedEnvironments(): Promise<string[]> {
  const entries = await readdir(SEEDS_ROOT, { withFileTypes: true });
  return entries
    .filter(
      (entry) =>
        entry.isDirectory() &&
        !entry.name.startsWith(".") &&
        !RESERVED_DIRS.has(entry.name)
    )
    .map((entry) => entry.name)
    .sort();
}

function scopeToEnvironment(
  seeds: SeedDefinition[],
  env: SeedEnvironment
): SeedDefinition[] {
  return seeds.map((seed) => ({
    ...seed,
    environments: [env],
  }));
}

/**
 * Loads shared seeds (filtered by env) + environment-specific seeds.
 * Env-specific seeds win on id collision.
 */
export async function loadSeedsForEnvironment(
  env: SeedEnvironment
): Promise<SeedDefinition[]> {
  const available = await listSeedEnvironments();
  if (!available.includes(env)) {
    throw new Error(
      `Unknown seed environment "${env}". Available: ${available.join(", ") || "(none)"}`
    );
  }

  const shared = (await importSeedsModule("shared")).filter((seed) =>
    seedMatchesEnvironment(seed, env)
  );
  const specific = scopeToEnvironment(await importSeedsModule(env), env);

  const byId = new Map<string, SeedDefinition>();
  for (const seed of shared) byId.set(seed.id, seed);
  for (const seed of specific) byId.set(seed.id, seed);

  return Array.from(byId.values()).sort(
    (a, b) => (a.order ?? 100) - (b.order ?? 100)
  );
}
