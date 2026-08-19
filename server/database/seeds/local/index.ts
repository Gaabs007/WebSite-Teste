import type { SeedDefinition } from "../lib/types";
import { adminSeed } from "./admin";
import { mocksSeed } from "./mocks";

/** Register every local seed here. */
export const seeds: SeedDefinition[] = [adminSeed, mocksSeed];
