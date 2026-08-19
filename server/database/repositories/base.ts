import {
  eq,
  type Column,
  type InferInsertModel,
  type InferSelectModel,
  type Table,
} from "drizzle-orm";
import { asc } from "drizzle-orm";
import {
  DEFAULT_LIST_LIMIT,
  MAX_LIST_LIMIT,
  type ListQuery,
} from "../../../drizzle/schema";
import { getDb } from "../db";

type TableWithId = Table & { id: Column; createdAt?: Column };

function clampLimit(limit?: number) {
  const value = limit ?? DEFAULT_LIST_LIMIT;
  return Math.min(Math.max(value, 1), MAX_LIST_LIMIT);
}

/**
 * Dialect-agnostic CRUD helpers.
 * The concrete driver is wired only in `server/database/db.ts`.
 *
 * Drizzle's MySQL query builder is typed to MySqlTable; we cast at the
 * boundary so BaseRepo stays portable across dialects.
 */
export default abstract class BaseRepo<TTable extends TableWithId> {
  constructor(protected readonly table: TTable) {}

  protected get db() {
    const db = getDb();
    if (!db) throw new Error("Database not available");
    return db;
  }

  /** Opaque table handle for the active dialect's query API. */
  protected get t(): any {
    return this.table;
  }

  async create(data: InferInsertModel<TTable>): Promise<InferSelectModel<TTable>> {
    const inserted = await this.db.insert(this.t).values(data as never).$returningId();
    const id = (inserted[0] as { id?: number } | undefined)?.id;
    if (!id) throw new Error("Failed to create record");

    const created = await this.getById(id);
    if (!created) throw new Error("Failed to load created record");
    return created;
  }

  async getById(id: number): Promise<InferSelectModel<TTable> | undefined> {
    const result = await this.db
      .select()
      .from(this.t)
      .where(eq(this.table.id, id))
      .limit(1);
    return result[0] as InferSelectModel<TTable> | undefined;
  }

  async list(query: ListQuery = {}): Promise<InferSelectModel<TTable>[]> {
    const limit = clampLimit(query.limit);
    const offset = Math.max(query.offset ?? 0, 0);

    const orderColumn = this.table.createdAt ?? this.table.id;
    const rows = await this.db
      .select()
      .from(this.t)
      .orderBy(asc(orderColumn))
      .limit(limit)
      .offset(offset);

    return rows as InferSelectModel<TTable>[];
  }

  async update(
    id: number,
    data: Partial<InferInsertModel<TTable>>
  ): Promise<InferSelectModel<TTable> | undefined> {
    await this.db
      .update(this.t)
      .set(data as never)
      .where(eq(this.table.id, id));
    return this.getById(id);
  }

  async delete(id: number): Promise<void> {
    await this.db.delete(this.t).where(eq(this.table.id, id));
  }
}
