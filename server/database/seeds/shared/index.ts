import type { SeedDefinition } from "../lib/types";

/**
 * Shared seeds — run across environments when `environments` matches.
 *
 * Example:
 *   export const seeds = [
 *     defineSeed({
 *       id: "roles",
 *       environments: ["local", "production"],
 *       async run() { ... },
 *     }),
 *   ];
 */
export const seeds: SeedDefinition[] = [];
