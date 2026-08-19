import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { users } from "../../../../drizzle/schema";
import { defineSeed } from "../lib/types";

const DEFAULT_LOCAL_PASSWORD = "admin";

/**
 * Local admin user.
 * Password: `--password=<value>` or default `admin`.
 */
export const adminSeed = defineSeed({
  id: "admin",
  description: "Creates the default admin user (skipped if username already exists)",
  order: 10,
  tags: ["auth", "users"],
  async run({ db, args }) {
    const hasCustomPassword =
      typeof args.password === "string" && args.password.length > 0;
    const password = hasCustomPassword
      ? (args.password as string)
      : DEFAULT_LOCAL_PASSWORD;

    if (!hasCustomPassword) {
      console.log(
        `  using default password "${DEFAULT_LOCAL_PASSWORD}" (override with --password=…)`
      );
    }

    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.username, "admin"))
      .limit(1);

    if (existing.length > 0) {
      console.log("  admin already exists — skipping");
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await db.insert(users).values({
      username: "admin",
      passwordHash,
      name: "Administrador",
      email: "admin@saberes-indigenas.com",
      role: "admin",
    });
  },
});
