import type { SeedArgs } from "./types";

/**
 * Parses CLI args:
 *   --env=development  --only=admin  --tags=auth,demo  --list  --password=secret
 */
export function parseSeedArgs(argv: string[]): SeedArgs {
  const args: SeedArgs = {};

  for (const raw of argv) {
    if (!raw.startsWith("--")) continue;

    const body = raw.slice(2);
    const eq = body.indexOf("=");

    if (eq === -1) {
      args[body] = true;
      continue;
    }

    const key = body.slice(0, eq);
    const value = body.slice(eq + 1);
    args[key] = value;
  }

  return args;
}

export function asStringList(value: string | boolean | undefined): string[] {
  if (typeof value !== "string" || value.trim() === "") return [];
  return value
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}
