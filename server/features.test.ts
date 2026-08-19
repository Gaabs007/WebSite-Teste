import { describe, expect, it } from "vitest";
import type { UserPublic } from "../drizzle/schema";
import { toPublicUser, type User } from "../drizzle/schema";
import type { TrpcContext } from "./_core/context";
import { appRouter } from "./routers";

function publicUser(overrides: Partial<UserPublic> = {}): UserPublic {
  return {
    id: 1,
    username: "admin",
    email: "test@example.com",
    name: "Test User",
    role: "admin",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
    ...overrides,
  };
}

function createMockContext(user: UserPublic | null = publicUser()): TrpcContext {
  return {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
}

describe("auth.me", () => {
  it("returns the authenticated public user without passwordHash", async () => {
    const caller = appRouter.createCaller(createMockContext());
    const me = await caller.auth.me();
    expect(me).toBeTruthy();
    expect(me).not.toHaveProperty("passwordHash");
    expect(me?.username).toBe("admin");
  });

  it("returns null when unauthenticated", async () => {
    const caller = appRouter.createCaller(createMockContext(null));
    expect(await caller.auth.me()).toBeNull();
  });

  it("rejects login with empty credentials via zod", async () => {
    const caller = appRouter.createCaller(createMockContext(null));
    await expect(
      caller.auth.login({ username: "", password: "" })
    ).rejects.toBeTruthy();
  });
});

describe("toPublicUser", () => {
  it("strips passwordHash", () => {
    const user = {
      id: 1,
      username: "admin",
      passwordHash: "secret",
      email: null,
      name: "Admin",
      role: "admin",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    } as User;

    const publicUserResult = toPublicUser(user);
    expect(publicUserResult).not.toHaveProperty("passwordHash");
    expect(publicUserResult.username).toBe("admin");
  });
});

describe("admin guards", () => {
  it("rejects unauthenticated podcast create with UNAUTHORIZED", async () => {
    const caller = appRouter.createCaller(createMockContext(null));
    await expect(
      caller.podcasts.create({
        title: "Unauthorized",
        mediaType: "audio",
        mediaFileId: 1,
      })
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("rejects unauthenticated album create with UNAUTHORIZED", async () => {
    const caller = appRouter.createCaller(createMockContext(null));
    await expect(
      caller.albumPosts.create({
        title: "Unauthorized",
        imageFileIds: [1],
      })
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("rejects non-admin with FORBIDDEN", async () => {
    const caller = appRouter.createCaller(
      createMockContext(publicUser({ role: "user" }))
    );
    await expect(
      caller.teamMembers.create({
        name: "Nope",
        role: "Intern",
        photoFileId: 1,
      })
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});

describe("public lists", () => {
  it("lists podcasts when database is available", async () => {
    const caller = appRouter.createCaller(createMockContext(null));
    try {
      const result = await caller.podcasts.list();
      expect(Array.isArray(result)).toBe(true);
    } catch (error: any) {
      // CI / offline environments may not have MySQL running.
      expect(String(error.message)).toMatch(/Database not available|ECONNREFUSED/i);
    }
  });
});
