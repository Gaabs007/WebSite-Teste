import { eq } from "drizzle-orm";
import { users, type User } from "../../../drizzle/schema";
import BaseRepo from "./base";

export default class UserRepo extends BaseRepo<typeof users> {
  constructor() {
    super(users);
  }

  async getByUsername(username: string): Promise<User | undefined> {
    const result = await this.db
      .select()
      .from(users)
      .where(eq(users.username, username))
      .limit(1);
    return result[0];
  }

  async updateLastSignIn(userId: number): Promise<void> {
    await this.db
      .update(users)
      .set({ lastSignedIn: new Date() })
      .where(eq(users.id, userId));
  }
}
