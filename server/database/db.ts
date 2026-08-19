import { drizzle, type MySql2Database } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { ENV } from "../_core/env";

/**
 * Single place for DB driver + credentials.
 * Swap dialect/driver here (and schema) when migrating to Postgres or another engine.
 */
export const DB_DIALECT = "mysql" as const;

export type Database = MySql2Database;

export type DbCredentials = {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
};

export function getDbCredentials(): DbCredentials | null {
  const { host, port, user, password, name } = ENV.db;
  if (!host || !user || !name) return null;

  return {
    host,
    port,
    user,
    password,
    database: name,
  };
}

export function requireDbCredentials(): DbCredentials {
  const credentials = getDbCredentials();
  if (!credentials) {
    throw new Error("DB_HOST, DB_USER and DB_NAME are required");
  }
  return credentials;
}

let _db: Database | undefined;
let _pool: mysql.Pool | undefined;

/** Lazily create the drizzle instance so local tooling can run without a DB. */
export function getDb(): Database | undefined {
  if (_db) return _db;

  const credentials = getDbCredentials();
  if (!credentials) return undefined;

  try {
    _pool = mysql.createPool(credentials);
    _db = drizzle(_pool);
    return _db;
  } catch (error) {
    console.warn("[Database] Failed to connect:", error);
    throw new Error("Database connection failed");
  }
}

/** Close the shared pool (scripts / tests). */
export async function closeDb(): Promise<void> {
  if (_pool) {
    await _pool.end();
    _pool = undefined;
    _db = undefined;
  }
}

/** One-off client for scripts (seed, etc.). Caller must `close()`. */
export async function openDb() {
  const credentials = requireDbCredentials();
  const connection = await mysql.createConnection(credentials);
  const db = drizzle(connection);

  return {
    db,
    close: () => connection.end(),
  };
}
