import { ForbiddenError } from "@shared/_core/errors";
import { parse as parseCookieHeader } from "cookie";
import type { Request } from "express";
import { SignJWT, jwtVerify } from "jose";
import { toPublicUser, type UserPublic } from "../../drizzle/schema";
import { userRepo } from "../database/repositories";
import { ENV } from "./env";
import { COOKIE_NAME } from "@shared/const";

export type SessionPayload = {
  sub: string;
  name: string;
};

class SDKServer {
  private readonly jwtSecret: Uint8Array;

  constructor() {
    this.jwtSecret = new TextEncoder().encode(ENV.cookieSecret);
  }

  private parseCookies(cookieHeader?: string): Map<string, string> {
    const cookies = new Map<string, string>();
    if (!cookieHeader) return cookies;

    const parsed = parseCookieHeader(cookieHeader);
    for (const [key, value] of Object.entries(parsed)) {
      cookies.set(key, value);
    }
    return cookies;
  }

  async createSessionToken(
    userId: string,
    options: { name: string; expiresInMs: number }
  ): Promise<string> {
    const now = Math.floor(Date.now() / 1000);
    const expiresIn = Math.floor(options.expiresInMs / 1000);

    return new SignJWT({
      sub: userId,
      name: options.name,
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt(now)
      .setExpirationTime(now + expiresIn)
      .sign(this.jwtSecret);
  }

  async verifySession(token: string): Promise<SessionPayload | null> {
    try {
      const verified = await jwtVerify(token, this.jwtSecret);
      return verified.payload as SessionPayload;
    } catch {
      return null;
    }
  }

  async authenticateRequest(req: Request): Promise<UserPublic> {
    const cookies = this.parseCookies(req.headers.cookie);
    const sessionCookie = cookies.get(COOKIE_NAME);

    if (!sessionCookie) {
      throw ForbiddenError("No session cookie");
    }

    const session = await this.verifySession(sessionCookie);
    if (!session) {
      throw ForbiddenError("Invalid session cookie");
    }

    const user = await userRepo.getById(parseInt(session.sub, 10));
    if (!user) {
      throw ForbiddenError("User not found");
    }

    return toPublicUser(user);
  }
}

export const sdk = new SDKServer();
