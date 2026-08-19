import "dotenv/config";
import { closeDb, openDb } from "../db";
import { asStringList, parseSeedArgs } from "./lib/args";
import { listSeedEnvironments, loadSeedsForEnvironment } from "./lib/load";
import { seedMatchesTags, type SeedDefinition } from "./lib/types";

function printUsage(environments: string[]) {
  console.log(`Usage:
  pnpm db:seed --env=<environment> [options]

Environments:
  ${environments.map((env) => `- ${env}`).join("\n  ") || "(none yet)"}

Options:
  --env=<name>       Seed environment (default: local)
  --only=<id>        Run a single seed by id
  --tags=<a,b>       Run seeds that include all listed tags
  --list             List seeds for the environment and exit
  --password=<value> Optional admin password (local default: admin)

Examples:
  pnpm db:seed
  pnpm db:seed:local --password=secret
  pnpm db:seed --env=test --tags=fixtures --list
`);
}

const ENV_ALIASES: Record<string, string> = {
  development: "local",
  dev: "local",
};

function resolveEnv(args: ReturnType<typeof parseSeedArgs>): string {
  const raw =
    (typeof args.env === "string" && args.env.length > 0 && args.env) ||
    process.env.SEED_ENV ||
    process.env.NODE_ENV ||
    "local";

  return ENV_ALIASES[raw] ?? raw;
}

function filterSeeds(
  seeds: SeedDefinition[],
  args: ReturnType<typeof parseSeedArgs>
): SeedDefinition[] {
  let selected = seeds;

  if (typeof args.only === "string" && args.only.length > 0) {
    selected = selected.filter((seed) => seed.id === args.only);
  }

  const tags = asStringList(args.tags);
  if (tags.length > 0) {
    selected = selected.filter((seed) => seedMatchesTags(seed, tags));
  }

  return selected;
}

async function main() {
  try {
    const args = parseSeedArgs(process.argv.slice(2));
    const environments = await listSeedEnvironments();

    if (args.help === true) {
      printUsage(environments);
      return;
    }

    const env = resolveEnv(args);
    const seeds = filterSeeds(await loadSeedsForEnvironment(env), args);

    if (args.list === true) {
      if (seeds.length === 0) {
        console.log(`No seeds matched for environment "${env}".`);
        return;
      }

      console.log(`Seeds for "${env}":`);
      for (const seed of seeds) {
        const tags = seed.tags?.length ? ` [${seed.tags.join(", ")}]` : "";
        const description = seed.description ? ` — ${seed.description}` : "";
        console.log(
          `  - ${seed.id} (order=${seed.order ?? 100})${tags}${description}`
        );
      }
      return;
    }

    if (seeds.length === 0) {
      console.error(
        `No seeds to run for environment "${env}". Use --list or --help.`
      );
      process.exitCode = 1;
      return;
    }

    const { db, close } = await openDb();

    try {
      console.log(`Running ${seeds.length} seed(s) for "${env}"…`);
      for (const seed of seeds) {
        console.log(`→ ${seed.id}`);
        await seed.run({ db, env, args });
        console.log(`✓ ${seed.id}`);
      }
      console.log("Seeding finished.");
    } finally {
      await close();
      await closeDb();
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const cause =
      error instanceof Error && error.cause instanceof Error
        ? error.cause.message
        : undefined;

    console.error("Seeding failed:", message);
    if (cause) console.error("Cause:", cause);
    console.error("Hint: ensure MySQL is up and migrations are applied (`npm run db:push`).");
    process.exitCode = 1;
  }
}

main();
