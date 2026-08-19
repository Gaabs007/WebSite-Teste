import "dotenv/config";
import { defineConfig } from "drizzle-kit";
import { DB_DIALECT, requireDbCredentials } from "./server/database/db";

export default defineConfig({
  schema: "./drizzle/schema.ts",
  out: "./drizzle/migrations",
  dialect: DB_DIALECT,
  dbCredentials: requireDbCredentials(),
});
