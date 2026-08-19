export type SeedEnvironment = string;

export type SeedArgs = Record<string, string | boolean>;

export type SeedContext = {
  /** Drizzle client for this seed run */
  db: any;
  /** Target seed environment (development, production, test, …) */
  env: SeedEnvironment;
  /** CLI flags (`--password=…`, `--only=…`, etc.) */
  args: SeedArgs;
};

export type SeedDefinition = {
  /** Stable unique id used by `--only` and logs */
  id: string;
  description?: string;
  /**
   * Where this seed is allowed to run.
   * - omit / `*` → all environments (typical for `shared/`)
   * - string[] → only those environments
   * Seeds under `development|production|test|…` are scoped to that folder automatically.
   */
  environments?: SeedEnvironment[] | "*";
  /** Optional labels for `--tags=auth,demo` */
  tags?: string[];
  /** Lower runs first. Default: 100 */
  order?: number;
  run: (ctx: SeedContext) => Promise<void>;
};

export function defineSeed(seed: SeedDefinition): SeedDefinition {
  return {
    order: 100,
    tags: [],
    environments: "*",
    ...seed,
  };
}

export function seedMatchesEnvironment(
  seed: SeedDefinition,
  env: SeedEnvironment
): boolean {
  const targets = seed.environments ?? "*";
  if (targets === "*") return true;
  return targets.includes(env);
}

export function seedMatchesTags(
  seed: SeedDefinition,
  required: string[]
): boolean {
  if (required.length === 0) return true;
  const tags = seed.tags ?? [];
  return required.every((tag) => tags.includes(tag));
}
